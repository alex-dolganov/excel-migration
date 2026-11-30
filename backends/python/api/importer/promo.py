"""Django adapter for MPKernel K-Promo; the UI comes from the pinned kernel layer."""
import json
import logging
import re
import zlib
from datetime import timedelta
from functools import wraps
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import F
from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_GET, require_POST

from main.utils.decorators import auth_required
from .models import ImportSession, PromoState

logger = logging.getLogger(__name__)


def promo_auth(view):
    authenticated = auth_required(view)

    @wraps(view)
    def wrapped(request):
        # Avoid OAuth fallback here: promo uses only the application's existing JWT.
        if not request.headers.get("Authorization", "").lower().startswith("bearer "):
            return JsonResponse({"error": "Unauthorized"}, status=401)
        try:
            payload = json.loads(request.body) if request.body else {}
        except (ValueError, UnicodeDecodeError):
            payload = None
        if not isinstance(payload, dict):
            return JsonResponse({"error": "request_invalid", "field": "body"}, status=422)
        request.promo_data = payload
        return authenticated(request)

    return wrapped


def is_ru_portal(account):
    return bool(account and account.domain_url.lower().rstrip(".").endswith(".bitrix24.ru"))


def campaign_config(account=None):
    campaign = settings.PROMO_CAMPAIGN
    url = settings.PROMO_URL_RU if is_ru_portal(account) else settings.PROMO_URL
    if not settings.PROMO_ENABLED or not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,63}", campaign):
        return None
    try:
        parsed = urlsplit(url)
        if (parsed.scheme != "https" or not parsed.hostname or parsed.fragment
                or parsed.username or parsed.password or "\\" in url
                or any(ord(c) <= 32 for c in url)):
            return None
        parsed.port  # Reject malformed port numbers as well.
    except ValueError:
        return None
    return campaign, parsed


def find_subject(account, subject):
    if not isinstance(subject, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", subject):
        return None, 422
    try:
        session = ImportSession.objects.filter(
            pk=subject, portal_member_id=account.member_id, portal_domain=account.domain_url,
            created_by_b24_user_id=account.b24_user_id,
        ).first()
    except (ValueError, ValidationError):
        session = None
    return session, 200 if session else 404


def eligible(session):
    return (session.status == ImportSession.Status.COMPLETED
            and session.successful_rows > 0 and not session.rollback_status)


def identity(account, campaign):
    return {"portal_member_id": account.member_id, "b24_user_id": account.b24_user_id, "campaign": campaign}


def variant_for(account, campaign):
    seed = f"{account.member_id}\0{account.b24_user_id}\0{campaign}".encode()
    return "abc"[zlib.crc32(seed) % 3]


@require_GET
@promo_auth
def promo(request):
    try:
        account = request.bitrix24_account
        session, status = find_subject(account, request.GET.get("subject"))
        if status != 200:
            return JsonResponse({"error": "request_invalid" if status == 422 else "Not found", "field": "subject"}, status=status)
        # Already open old tabs only have the Alaio UI; never issue RU offers to them.
        if is_ru_portal(account) and request.GET.get("ui_version") != "regional-v1":
            return JsonResponse(None, safe=False)
        config = campaign_config(account)
        if not config or not eligible(session):
            return JsonResponse(None, safe=False)
        campaign, url = config
        state = PromoState.objects.filter(**identity(account, campaign)).first()
        if state and (state.clicks or (state.closed_at and state.closed_at > timezone.now() - timedelta(days=30))):
            return JsonResponse(None, safe=False)
        variant = variant_for(account, campaign)
        query = dict(parse_qsl(url.query, keep_blank_values=True))
        query.update(utm_source="bitrix-excel", utm_campaign=campaign, utm_content=variant)
        return JsonResponse({"campaign": campaign, "variant": variant,
                             "brand": "bitrix24" if is_ru_portal(account) else "alaio",
                             "url": urlunsplit(url._replace(query=urlencode(query)))})
    except Exception as exc:
        # Promo failures cannot stop an import or disclose account/configuration details.
        logger.warning("Promo offer unavailable: %s", type(exc).__name__)
        return JsonResponse(None, safe=False)


@csrf_exempt
@require_POST
@promo_auth
def promo_events(request):
    data = request.promo_data
    event, method = data.get("event"), data.get("method")
    if event not in ("impression", "click", "close") or (
        event == "close" and method not in ("cross", "later", "escape")
    ) or (event != "close" and "method" in data):
        return JsonResponse({"error": "request_invalid", "field": "event"}, status=422)
    try:
        account = request.bitrix24_account
        session, status = find_subject(account, data.get("subject"))
        if status != 200:
            return JsonResponse({"error": "request_invalid" if status == 422 else "Not found", "field": "subject"}, status=status)
        config = campaign_config(account)
        if not config or not eligible(session):
            return HttpResponse(status=204)
        campaign, _ = config
        variant = variant_for(account, campaign)
        if data.get("campaign") != campaign or data.get("variant") != variant:
            return JsonResponse({"error": "request_invalid", "field": "campaign"}, status=422)
        now = timezone.now()
        with transaction.atomic():
            state, created = PromoState.objects.get_or_create(
                **identity(account, campaign), defaults={"variant": variant, "shown_at": now},
            )
            if event == "click":
                PromoState.objects.filter(pk=state.pk).update(clicks=F("clicks") + 1)
            elif event == "close":
                PromoState.objects.filter(pk=state.pk).update(
                    closes=F("closes") + 1, closed_at=now, close_method=method,
                )
        dimensions = {"promo_campaign": campaign, "promo_variant": variant, "promo_close_method": method}
        if created:
            logger.info("promo_shown", extra=dimensions)
        if event != "impression":
            logger.info("promo_clicked" if event == "click" else "promo_closed", extra=dimensions)
    except Exception as exc:
        logger.warning("Promo event unavailable: %s", type(exc).__name__)
    return HttpResponse(status=204)
