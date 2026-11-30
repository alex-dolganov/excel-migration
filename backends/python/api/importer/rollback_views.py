from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.clickjacking import xframe_options_exempt
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from kombu.exceptions import OperationalError as KombuOperationalError

from main.utils.decorators import auth_required, log_errors
from .models import ImportSession
from .services.background_jobs import is_import_queue_enabled
from .services.import_rollback import execute_rollback, rollback_availability
from .services.permissions import can_run_session
from .views import load_portal_session, permission_denied_response


def run_rollback(session, account):
    if (session.portal_member_id != str(account.member_id)
            or session.created_by_b24_user_id != int(account.b24_user_id)):
        raise ValueError("Rollback account does not own this import")
    if session.rollback_status == "completed":
        return session.rollback_report
    if session.rollback_status != "running":
        raise ValueError("Rollback has not been requested")
    try:
        return execute_rollback(session, account)
    except Exception:
        ImportSession.objects.filter(pk=session.pk).update(rollback_status="failed")
        raise


@xframe_options_exempt
@csrf_exempt
@require_http_methods(["GET", "POST"])
@log_errors("import_session_rollback")
@auth_required
def import_session_rollback(request, session_id):
    account = request.bitrix24_account
    session = load_portal_session(account.member_id, account.domain_url, session_id)
    if session is None:
        return JsonResponse({"error": "Import session not found"}, status=404)
    # Undo is destructive: only the authenticated creator can undo this upload.
    if not can_run_session(account, session) or session.created_by_b24_user_id != int(account.b24_user_id):
        return permission_denied_response()
    if request.method == "GET":
        return JsonResponse({"item": {**rollback_availability(session), "report": session.rollback_report}})

    with transaction.atomic():
        session = ImportSession.objects.select_for_update().filter(pk=session.pk).first()
        if session is None:
            return JsonResponse({"error": "Import session not found"}, status=404)
        if not rollback_availability(session)["available"]:
            return JsonResponse({"error": "Rollback is unavailable", "item": rollback_availability(session)}, status=409)
        session.rollback_status = "running"
        session.rollback_started_at = timezone.now()
        session.save(update_fields=["rollback_status", "rollback_started_at", "updated_at"])

    if is_import_queue_enabled() and getattr(account, "id", None) is not None:
        from .tasks import rollback_import_session_task
        try:
            rollback_import_session_task.delay(str(session.id), str(account.id))
        except KombuOperationalError:
            pass
        else:
            return JsonResponse({"item": {**rollback_availability(session), "report": session.rollback_report}}, status=202)
    run_rollback(session, account)
    session.refresh_from_db()
    return JsonResponse({"item": {**rollback_availability(session), "report": session.rollback_report}})
