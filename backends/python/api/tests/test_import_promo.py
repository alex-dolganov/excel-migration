from datetime import timedelta
from io import StringIO
from types import SimpleNamespace
from unittest.mock import patch

import jwt
from django.core.management import call_command
from django.db import DatabaseError
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from importer.models import ImportSession, PromoState


@override_settings(PROMO_ENABLED=True, PROMO_URL="https://vibecode.bitrix24.com/?from=excel", PROMO_URL_RU="", PROMO_CAMPAIGN="vibecode-2026-11")
class ImportPromoTest(TestCase):
    def setUp(self):
        self.account = SimpleNamespace(member_id="member-1", domain_url="test.bitrix24.com", b24_user_id=7)
        self.auth = patch("main.utils.decorators.auth_required.Bitrix24Account.get_from_jwt_token", return_value=self.account)
        self.auth_mock = self.auth.start()
        self.addCleanup(self.auth.stop)
        self.session = ImportSession.objects.create(
            portal_member_id="member-1", portal_domain="test.bitrix24.com", created_by_b24_user_id=7,
            entity_type="contact", source_format="xlsx", original_filename="test.xlsx",
            status="completed", successful_rows=2,
        )
        self.url = reverse("importer:promo")
        self.events_url = reverse("importer:promo-events")
        self.headers = {"HTTP_AUTHORIZATION": "Bearer test-token"}

    def offer(self, subject=None):
        return self.client.get(self.url, {"subject": str(subject or self.session.id), "ui_version": "regional-v1"}, **self.headers)

    def event(self, event="impression", **changes):
        offer = self.offer().json()
        # A suppressed offer still uses the same deterministic campaign/variant.
        if offer is None:
            from importer.promo import variant_for
            offer = {"campaign": "vibecode-2026-11", "variant": variant_for(self.account, "vibecode-2026-11")}
        body = {"subject": str(self.session.id), "campaign": offer["campaign"], "variant": offer["variant"], "event": event, **changes}
        return self.client.post(self.events_url, body, content_type="application/json", **self.headers)

    def test_requires_valid_jwt_for_offer_and_events(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)
        self.assertEqual(self.client.post(self.events_url, {}, content_type="application/json").status_code, 401)
        self.auth_mock.side_effect = jwt.InvalidTokenError()
        self.assertEqual(self.offer().status_code, 401)
        self.assertFalse(PromoState.objects.exists())

    def test_offer_is_stable_and_does_not_record_a_display(self):
        offer = self.offer().json()
        self.assertEqual(self.offer().json(), offer)
        self.assertIn(offer["variant"], "abc")
        self.assertIn("utm_source=bitrix-excel", offer["url"])
        self.assertIn("from=excel", offer["url"])
        self.assertIn("utm_campaign=vibecode-2026-11", offer["url"])
        self.assertEqual(offer["brand"], "alaio")
        self.assertFalse(PromoState.objects.exists())

    def test_only_completed_imports_with_successful_rows_are_eligible(self):
        for status in ("draft", "uploaded", "validated", "ready", "running", "failed", "cancelled"):
            ImportSession.objects.filter(pk=self.session.pk).update(status=status)
            self.assertIsNone(self.offer().json(), status)
            self.assertEqual(self.event().status_code, 204)
        ImportSession.objects.filter(pk=self.session.pk).update(status="completed", successful_rows=0)
        self.assertIsNone(self.offer().json())
        ImportSession.objects.filter(pk=self.session.pk).update(successful_rows=1, rollback_status="running")
        self.assertIsNone(self.offer().json())
        self.assertFalse(PromoState.objects.exists())

    @override_settings(PROMO_URL_RU="https://vibecode.bitrix24.tech/?from=excel-ru")
    def test_regional_url_uses_authenticated_portal_not_query_parameters(self):
        from urllib.parse import parse_qs, urlsplit

        for domain, host in (
            ("test.bitrix24.ru", "vibecode.bitrix24.tech"),
            ("TEST.BITRIX24.RU.", "vibecode.bitrix24.tech"),
            ("test.bitrix24.com", "vibecode.bitrix24.com"),
            ("test.bitrix24.ru.example.com", "vibecode.bitrix24.com"),
        ):
            with self.subTest(domain=domain):
                self.account.domain_url = domain
                ImportSession.objects.filter(pk=self.session.pk).update(portal_domain=domain)
                offer = self.client.get(self.url, {
                    "subject": str(self.session.id), "portal_domain": "spoof.bitrix24.ru", "brand": "alaio",
                    "ui_version": "regional-v1",
                }, **self.headers).json()
                parsed = urlsplit(offer["url"])
                self.assertEqual(parsed.hostname, host)
                self.assertEqual(offer["brand"], "bitrix24" if host.endswith(".tech") else "alaio")
                query = parse_qs(parsed.query)
                self.assertEqual(query["from"], ["excel-ru" if host.endswith(".tech") else "excel"])
                self.assertEqual(query["utm_source"], ["bitrix-excel"])
                self.assertEqual(query["utm_campaign"], ["vibecode-2026-11"])
                self.assertEqual(query["utm_content"], [offer["variant"]])

    @override_settings(PROMO_URL_RU="http://invalid.example")
    def test_invalid_regional_url_disables_ru_offer_and_events(self):
        self.account.domain_url = "test.bitrix24.ru"
        ImportSession.objects.filter(pk=self.session.pk).update(portal_domain=self.account.domain_url)
        self.assertIsNone(self.offer().json())
        self.assertEqual(self.event().status_code, 204)
        self.assertFalse(PromoState.objects.exists())

    def test_missing_ru_url_never_falls_back_to_alaio(self):
        self.account.domain_url = "test.bitrix24.ru"
        ImportSession.objects.filter(pk=self.session.pk).update(portal_domain=self.account.domain_url)
        self.assertIsNone(self.offer().json())
        self.assertEqual(self.event().status_code, 204)
        self.assertFalse(PromoState.objects.exists())

    @override_settings(PROMO_URL_RU="https://vibecode.bitrix24.tech/")
    def test_old_alaio_only_tabs_do_not_receive_ru_offers(self):
        old_client = self.client.get(self.url, {"subject": str(self.session.id)}, **self.headers)
        self.assertEqual(old_client.json()["brand"], "alaio")
        self.account.domain_url = "test.bitrix24.ru"
        ImportSession.objects.filter(pk=self.session.pk).update(portal_domain=self.account.domain_url)
        for ui_version in (None, "old", "unknown"):
            params = {"subject": str(self.session.id)}
            if ui_version is not None:
                params["ui_version"] = ui_version
            self.assertIsNone(self.client.get(self.url, params, **self.headers).json())
        self.assertEqual(self.offer().json()["brand"], "bitrix24")

    def test_other_portal_domain_or_user_cannot_access_subject(self):
        for field, value in (("member_id", "foreign"), ("domain_url", "foreign.bitrix24.ru"), ("b24_user_id", 8)):
            original = getattr(self.account, field)
            setattr(self.account, field, value)
            self.assertEqual(self.offer().status_code, 404)
            response = self.client.post(self.events_url, {
                "subject": str(self.session.id), "campaign": "vibecode-2026-11", "variant": "a", "event": "impression",
            }, content_type="application/json", **self.headers)
            self.assertEqual(response.status_code, 404)
            setattr(self.account, field, original)
        self.assertFalse(PromoState.objects.exists())

    def test_repeated_impression_preserves_first_display(self):
        self.assertEqual(self.event().status_code, 204)
        first = PromoState.objects.get().shown_at
        self.event()
        self.assertEqual(PromoState.objects.count(), 1)
        self.assertEqual(PromoState.objects.get().shown_at, first)

    def test_close_pauses_for_30_days_and_methods_are_saved(self):
        for method in ("cross", "later", "escape"):
            with self.subTest(method=method):
                PromoState.objects.all().delete()
                self.assertEqual(self.event("close", method=method).status_code, 204)
                state = PromoState.objects.get()
                self.assertEqual((state.closes, state.close_method), (1, method))
                self.assertIsNone(self.offer().json())
                PromoState.objects.update(closed_at=timezone.now() - timedelta(days=31))
                self.assertIsNotNone(self.offer().json())

    def test_click_stops_campaign_and_ignores_client_identity(self):
        self.assertEqual(self.event("click", user_id=999, portal_member_id="foreign").status_code, 204)
        state = PromoState.objects.get()
        self.assertEqual((state.portal_member_id, state.b24_user_id, state.clicks), ("member-1", 7, 1))
        self.assertIsNone(self.offer().json())

    def test_invalid_events_campaign_and_variant_are_not_recorded(self):
        for changes in ({"event": "unknown"}, {"event": "close"}, {"method": "later"},
                        {"campaign": "another"}, {"variant": "invalid"}, {"event": "close", "method": "unknown"}):
            self.assertEqual(self.event(**changes).status_code, 422)
        self.assertFalse(PromoState.objects.exists())

    def test_bad_subjects_and_bodies_are_rejected(self):
        self.assertEqual(self.client.get(self.url, **self.headers).status_code, 422)
        self.assertEqual(self.offer("../../foreign").status_code, 422)
        self.assertEqual(self.offer("not-a-uuid").status_code, 404)
        for payload in ("[]", '"text"', "null", "{"):
            self.assertEqual(self.client.post(self.events_url, payload, content_type="application/json", **self.headers).status_code, 422)

    def test_missing_disabled_or_invalid_configuration_has_no_offer(self):
        for values in ({"PROMO_ENABLED": False}, {"PROMO_CAMPAIGN": "invalid/"}, {"PROMO_URL": ""},
                       {"PROMO_URL": "http://example.com"}, {"PROMO_URL": "https://example.com/#fragment"},
                       {"PROMO_URL": "https://user:password@example.com"}, {"PROMO_URL": "https://example.com:bad"}):
            with self.settings(**values):
                self.assertIsNone(self.offer().json())
                self.assertEqual(self.event().status_code, 204)
        self.assertFalse(PromoState.objects.exists())

    def test_database_outage_does_not_break_import_page(self):
        with patch("importer.promo.PromoState.objects.filter", side_effect=DatabaseError("unavailable")):
            self.assertIsNone(self.offer().json())
        offer = self.offer().json()
        with patch("importer.promo.PromoState.objects.get_or_create", side_effect=DatabaseError("unavailable")):
            response = self.client.post(self.events_url, {**offer, "subject": str(self.session.id), "event": "click"}, content_type="application/json", **self.headers)
            self.assertEqual(response.status_code, 204)

    def test_retention_is_global_and_uses_last_close(self):
        now = timezone.now()
        for member, closed in (("member-1", None), ("foreign", None), ("recent-close", now)):
            PromoState.objects.create(portal_member_id=member, b24_user_id=7, campaign="old", variant="a",
                                      shown_at=now - timedelta(days=91), closed_at=closed)
        call_command("purge_promo_state", stdout=StringIO())
        self.assertEqual(list(PromoState.objects.values_list("portal_member_id", flat=True)), ["recent-close"])

    def test_uninstall_clears_only_verified_portal_state(self):
        self.event()
        PromoState.objects.create(portal_member_id="foreign", b24_user_id=7, campaign="old", variant="a", shown_at=timezone.now())
        with (patch("main.views.ApplicationInstallation.objects.filter") as installation,
              patch("main.views.Bitrix24Account.objects.filter") as accounts):
            installation.return_value.exists.return_value = False
            body = {"member_id": "member-1", "application_token": "test"}
            self.assertEqual(self.client.post(reverse("uninstall"), body).status_code, 403)
            self.assertEqual(PromoState.objects.count(), 2)
            installation.return_value.exists.return_value = True
            accounts.return_value.update.return_value = 1
            self.assertEqual(self.client.post(reverse("uninstall"), body).status_code, 200)
            self.assertEqual(list(PromoState.objects.values_list("portal_member_id", flat=True)), ["foreign"])
