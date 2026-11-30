"""755255: durable, allowlisted migration events; never copy CRM/file/error payloads."""
import hashlib
import json
import logging
import re
import uuid
from functools import wraps

from b24pysdk.bitrix_api.requests import BitrixAPIRequest
from b24pysdk.error import BitrixRequestTimeout
from django.utils import timezone

from importer.models import ImportSession, MigrationEvent, MigrationRun

logger = logging.getLogger(__name__)
EVENTS = {"migration_connect_attempt", "migration_connected", "migration_preview", "migration_started",
          "migration_finished", "migration_failed", "migration_retried"}
ERRORS = {"", "SOURCE_INVALID", "PREVIEW_FAILED", "VALIDATION_FAILED", "AUTH_FAILED", "ACCESS_DENIED",
          "RATE_LIMIT", "TIMEOUT", "CONNECTION_FAILED", "ROW_ERRORS", "IMPORT_FAILED", "CANCELLED", "WORKER_TIMEOUT"}


def quietly(function):
    @wraps(function)
    def safe(*args, **kwargs):
        try:
            return function(*args, **kwargs)
        except Exception as error:
            logger.warning("Migration analytics unavailable: %s", type(error).__name__)
    return safe


def resolve_client_id(account):
    # No verified cross-portal customer mapping yet; see docs/sync/755255-client-id.md.
    # OAuth CLIENT_ID and member_id must never be substituted here.
    return None


def portal_context(account):
    tariff = None
    version = str(getattr(account, "application_version", "unknown"))
    try:
        result = BitrixAPIRequest(bitrix_token=account, api_method="app.info", timeout=2).response.result
        if isinstance(result, dict):
            candidate = result.get("LICENSE")
            if isinstance(candidate, str) and re.fullmatch(r"[A-Za-z0-9_.+-]{1,64}", candidate):
                tariff = candidate
            if isinstance(result.get("VERSION"), int):
                version = str(result["VERSION"])
    except Exception as error:
        logger.warning("Migration tariff unavailable: %s", type(error).__name__)
    client_id = resolve_client_id(account)
    if client_id is not None and not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", str(client_id)):
        client_id = None
    return {"portal_id": str(account.member_id), "client_id": client_id, "app": "bitrix.excel",
            "version": version[:32], "source": "excel", "source_tool": "direct", "tariff": tariff}


def normalized_error(error=None, *, phase="run"):
    code = str(getattr(error, "code", "") or getattr(error, "error", "")).upper()
    known = {"QUERY_LIMIT_EXCEEDED": "RATE_LIMIT", "OPERATION_TIME_LIMIT": "RATE_LIMIT",
             "EXPIRED_TOKEN": "AUTH_FAILED", "INVALID_TOKEN": "AUTH_FAILED", "ACCESS_DENIED": "ACCESS_DENIED"}
    if code in known:
        return known[code]
    if isinstance(error, (TimeoutError, BitrixRequestTimeout)):
        return "TIMEOUT"
    if isinstance(error, ConnectionError):
        return "CONNECTION_FAILED"
    return {"upload": "SOURCE_INVALID", "preview": "PREVIEW_FAILED"}.get(phase, "IMPORT_FAILED")


def write_event(session, name, *, context, run=None, phase="", at=None, error_code="", outcome="", migrated=0, duration=0, declared=None):
    if name not in EVENTS or error_code not in ERRORS:
        raise ValueError("Unknown migration event/code")
    # The event key depends on the logical stage/run, not delivery time or exception text.
    identity = f"{session.portal_member_id}:{session.id}:{run.id if run else phase}:{name}"
    key = hashlib.sha256(identity.encode()).hexdigest()
    return MigrationEvent.objects.get_or_create(idempotency_key=key, defaults={
        **context, "name": name, "occurred_at": at or timezone.now(), "session_id": session.id,
        "run_id": run.id if run else None, "is_retry": run.is_retry if run else False,
        "declared_count": max(0, int(declared if declared is not None else (run.declared_count if run else session.total_rows or 0))),
        "migrated_count": max(0, int(migrated)), "duration": max(0, float(duration)),
        "error_code": error_code, "outcome": outcome,
    })[0]


@quietly
def begin_run(session, account, *, retry=False, declared_count=None):
    if (str(session.portal_member_id) != str(account.member_id)
            or session.portal_domain != account.domain_url):
        return None
    if not session.metrics_run_id:
        session.metrics_run_id = uuid.uuid4()
        session.save(update_fields=["metrics_run_id"])
    existing = MigrationRun.objects.filter(pk=session.metrics_run_id).first()
    if existing:
        # Re-delivery may follow a partially written start; event keys fill any missing rows.
        run = existing
    else:
        repeated = retry or MigrationRun.objects.filter(session_id=session.id).exists()
        declared = declared_count if declared_count is not None else int(session.failed_rows or 0) if retry else int(session.total_rows or 0)
        run, _ = MigrationRun.objects.get_or_create(pk=session.metrics_run_id, defaults={
            "session_id": session.id, "started_at": timezone.now(), "is_retry": repeated,
            "declared_count": declared,
            "context": portal_context(account),
        })
    write_event(session, "migration_started", context=run.context, run=run, at=run.started_at)
    if run.is_retry:
        write_event(session, "migration_retried", context=run.context, run=run, at=run.started_at)
    return run


@quietly
def finish_run(session, account=None, *, result=None, error=None, error_code=""):
    finished_at = timezone.now()
    if account is not None and (str(session.portal_member_id) != str(account.member_id)
                                or session.portal_domain != account.domain_url):
        return
    run = MigrationRun.objects.filter(pk=session.metrics_run_id).first()
    if run is None:
        return
    session.refresh_from_db()
    result = result if isinstance(result, dict) else {}
    report = result.get("retry_result") if isinstance(result.get("retry_result"), dict) else result
    if "created_rows" in report or "updated_rows" in report:
        migrated = int(report.get("created_rows", 0)) + int(report.get("updated_rows", 0))
        failed = int(report.get("failed_rows", 0))
    else:
        # Executors reset progress before processing; interrupted runs retain current-attempt progress.
        migrated = int(session.successful_rows or 0)
        failed = int(session.failed_rows or 0)
    declared = int(result.get("retried_rows", run.declared_count or session.total_rows or 0))
    cancelled = session.status == ImportSession.Status.CANCELLED or result.get("status") == "cancelled"
    terminal_error = session.status == ImportSession.Status.FAILED or bool(report.get("fatal_error") or report.get("auth_error"))
    code = error_code or ("CANCELLED" if cancelled else normalized_error(error) if error else
                          "AUTH_FAILED" if report.get("auth_error") else "ROW_ERRORS" if failed else
                          "IMPORT_FAILED" if terminal_error else "")
    outcome = "error" if code else "success"
    context = portal_context(account) if account is not None else run.context
    duration = (finished_at - run.started_at).total_seconds()
    finished = write_event(session, "migration_finished", context=context, run=run, error_code=code,
                           outcome=outcome, migrated=migrated, duration=duration, declared=declared, at=finished_at)
    # The first terminal event is canonical; a replay cannot turn its success into a failure.
    if finished.error_code and finished.error_code != "CANCELLED":
        original_context = {key: getattr(finished, key) for key in run.context}
        write_event(session, "migration_failed", context=original_context, run=run, at=finished.occurred_at,
                    error_code=finished.error_code, outcome=finished.outcome, migrated=finished.migrated_count,
                    duration=finished.duration, declared=finished.declared_count)


def track_execution(*, retry=False):
    def decorate(function):
        @wraps(function)
        def wrapped(session, account, **kwargs):
            begin_run(session, account, retry=retry)
            try:
                result = function(session=session, account=account, **kwargs)
            except Exception as error:
                finish_run(session, account, error=error)
                raise
            finish_run(session, account, result=result)
            return result
        return wrapped
    return decorate


def track_preview(function):
    @wraps(function)
    def wrapped(session, account, **kwargs):
        try:
            result = function(session=session, account=account, **kwargs)
        except Exception as error:
            stage_event(session, account, "preview", error=error)
            raise
        if isinstance(result, dict) and not result.get("cancelled") and result.get("status") != "cancelled":
            stage_event(session, account, "preview")
        return result
    return wrapped


@quietly
def stage_event(session, account, phase, *, error=None, at=None):
    at = at or timezone.now()
    context = portal_context(account)
    name = {"create": "migration_connect_attempt", "upload": "migration_connected", "preview": "migration_preview"}[phase]
    write_event(session, "migration_failed" if error else name, context=context, phase=phase, at=at,
                error_code=normalized_error(error, phase=phase) if error else "")


def track_source(phase):
    def decorate(function):
        @wraps(function)
        def wrapped(request, *args, **kwargs):
            at = timezone.now()
            try:
                response = function(request, *args, **kwargs)
            except Exception as error:
                record_source(request, phase, timezone.now(), args, kwargs, error=error)
                raise
            if (phase == "create" and request.method != "POST") or response.status_code in (401, 403, 404, 409):
                return response
            record_source(request, phase, at if phase == "create" else timezone.now(), args, kwargs, response=response)
            return response
        return wrapped
    return decorate


@quietly
def record_source(request, phase, at, args, kwargs, *, response=None, error=None):
    data = json.loads(response.content) if response is not None else {}
    item = data.get("item", {})
    session_id = kwargs.get("session_id") or (args[0] if args else None) or item.get("id") or item.get("session_id")
    account = request.bitrix24_account
    session = ImportSession.objects.filter(pk=session_id, portal_member_id=account.member_id,
                                           portal_domain=account.domain_url).first()
    if session:
        failure = error or (ValueError() if response is not None and response.status_code >= 400 else None)
        stage_event(session, account, phase, at=at, error=failure)
