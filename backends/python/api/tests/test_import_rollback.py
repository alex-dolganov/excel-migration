from copy import deepcopy
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

from django.test import SimpleTestCase, TestCase
from django.urls import reverse
from django.utils import timezone

from importer.models import ImportChange, ImportSession
from importer.rollback_views import run_rollback
from importer.services.file_duplicates import FileDuplicateIndex
from importer.services.import_execution import execute_dry_run, execute_import
from importer.services.import_rollback import ImportJournal, execute_rollback, _restore_fields, rollback_availability


class FileDuplicatesTest(SimpleTestCase):
    def execute(self, *, dry=False, crm_match=None, create_error=False):
        payloads = [{"NAME": name, "EMAIL": [{"VALUE": "new@example.test", "VALUE_TYPE": "WORK"}]}
                    for name in ["Alpha", "Beta"]]
        with (patch("importer.services.import_execution._warm_dedup_cache"),
              patch("importer.services.import_execution._is_batch_eligible", return_value=False),
              patch("importer.services.import_execution.find_existing_record_cached", return_value=crm_match),
              patch("importer.services.import_execution.build_row_payload", side_effect=payloads),
              patch("importer.services.import_execution.create_entity_record", side_effect=[ValueError("denied"), 12] if create_error else None, return_value=11) as create):
            result = (execute_dry_run if dry else execute_import)(account=SimpleNamespace(), entity_type="contact",
                rows=[["Alpha"], ["Beta"]], row_numbers=[2, 3], columns=["A"], data_start_row=2,
                mapping={}, fields=[], validation_summary={}, dedup_settings={"strategy": "skip", "fields": ["EMAIL"]})
            return result, create.call_count

    def test_new_email_creates_one_record_and_reports_source_row(self):
        result, calls = self.execute()
        self.assertEqual((result["created_rows"], result["skipped_rows"], calls), (1, 1, 1))
        self.assertEqual(result["results"][1]["duplicate_row_number"], 2)
        self.assertEqual(result["results"][1]["record_id"], 11)
        self.assertTrue(result["results"][1]["error"])

    def test_dry_run_agrees_with_execution(self):
        result, calls = self.execute(dry=True)
        self.assertEqual((result["ready_create_rows"], result["skipped_rows"], calls), (1, 1, 0))

    def test_crm_duplicate_is_still_skipped(self):
        result, calls = self.execute(crm_match={"record_id": 33, "duplicate_match_fields": ["EMAIL"]})
        self.assertEqual((result["created_rows"], result["skipped_rows"], calls), (0, 2, 0))

    def test_failed_first_row_does_not_hide_next(self):
        result, calls = self.execute(create_error=True)
        self.assertEqual((result["created_rows"], result["failed_rows"], result["skipped_rows"], calls), (1, 1, 0, 2))

    def test_selected_keys_conditions_and_email_case(self):
        settings = {"strategy": "skip", "fields": ["EMAIL", "NAME"], "condition": "all"}
        index = FileDuplicateIndex(settings)
        index.remember({"EMAIL": "test@example.org", "NAME": "First"}, 2, 1)
        self.assertIsNone(index.find({"EMAIL": "TEST@example.org", "NAME": "Second"}))
        settings["condition"] = "any"
        self.assertEqual(index.find({"EMAIL": "TEST@example.org", "NAME": "Second"})["record_id"], 1)


class ImportRollbackTest(TestCase):
    def setUp(self):
        self.account = SimpleNamespace(id="test-account", member_id="member-1", domain_url="test.bitrix24.ru", b24_user_id=7)
        self.session = ImportSession.objects.create(portal_member_id="member-1", portal_domain="test.bitrix24.ru",
            created_by_b24_user_id=7, entity_type="contact", source_format="xlsx", original_filename="test.xlsx",
            status="completed", successful_rows=2, rollback_supported=True, rollback_status="running")
        self.records = {"10": {"NAME": "Before", "LAST_NAME": "Original"}, "20": {"NAME": "Created"}}
        self.calls = []
        self.request_patch = patch("importer.services.import_rollback._request", side_effect=self.request)
        self.request_patch.start()
        self.addCleanup(self.request_patch.stop)

    def request(self, account, entity_type, operation, record_id, *, fields=None, entity_config=None):
        key = str(record_id)
        self.calls.append((operation, key, deepcopy(fields)))
        if operation == "get":
            return deepcopy(self.records[key])
        if operation == "delete":
            del self.records[key]
        if operation == "update":
            self.records[key].update(deepcopy(fields))
        return True

    def update(self, fields, row=3):
        journal = ImportJournal(self.session, self.account)
        journal.update(row, 10, fields, lambda: self.records["10"].update(deepcopy(fields)))

    def test_create_update_later_edit_and_idempotent_repeat(self):
        journal = ImportJournal(self.session, self.account)
        journal.prepare_create(2)
        journal.created(2, 20)
        self.update({"NAME": "Imported", "LAST_NAME": "Imported surname"})
        self.records["10"]["NAME"] = "Later human edit"
        report = run_rollback(self.session, self.account)
        self.assertNotIn("20", self.records)
        self.assertEqual(self.records["10"], {"NAME": "Later human edit", "LAST_NAME": "Original"})
        self.assertEqual(report["results"][0]["preserved_fields"], ["NAME"])
        self.calls.clear()
        self.assertEqual(run_rollback(self.session, self.account), report)
        self.assertEqual(self.calls, [])

    def test_repeated_updates_preserve_manual_value_equal_to_intermediate_value(self):
        self.update({"NAME": "First"}, row=2)
        self.update({"NAME": "Second"}, row=3)
        self.records["10"]["NAME"] = "First"
        report = execute_rollback(self.session, self.account)
        self.assertEqual(self.records["10"]["NAME"], "First")
        self.assertTrue(all("NAME" in row["preserved_fields"] for row in report["results"]))

    def test_repeated_updates_restore_original_value(self):
        self.update({"NAME": "First"}, row=2)
        self.update({"NAME": "Second"}, row=3)
        execute_rollback(self.session, self.account)
        self.assertEqual(self.records["10"]["NAME"], "Before")

    def test_rejected_later_update_does_not_block_earlier_undo(self):
        self.update({"NAME": "First"}, row=2)
        with self.assertRaises(ValueError):
            ImportJournal(self.session, self.account).update(3, 10, {"NAME": "Second"},
                lambda: (_ for _ in ()).throw(ValueError("rejected")))
        execute_rollback(self.session, self.account)
        self.assertEqual(self.records["10"]["NAME"], "Before")

    def test_older_change_waits_when_newer_undo_fails(self):
        self.update({"NAME": "First"}, row=2)
        self.update({"NAME": "Second"}, row=3)
        failed = False
        def flaky(account, entity_type, operation, record_id, **kwargs):
            nonlocal failed
            if operation == "update" and not failed:
                failed = True
                raise TimeoutError("temporary failure")
            return self.request(account, entity_type, operation, record_id, **kwargs)
        with patch("importer.services.import_rollback._request", side_effect=flaky):
            execute_rollback(self.session, self.account)
        self.assertEqual(self.session.changes.order_by("id").first().state, "applied")
        self.session.rollback_status = "running"
        execute_rollback(self.session, self.account)
        self.assertEqual(self.records["10"]["NAME"], "Before")

    def test_datetime_portal_offset_is_not_a_manual_edit(self):
        self.records["10"]["UF_DATE"] = "2025-01-01T10:00:00+03:00"
        journal = ImportJournal(self.session, self.account, [{"id": "UF_DATE", "type": "datetime"}])
        journal.update(2, 10, {"UF_DATE": "2026-11-29T12:00:00"},
                       lambda: self.records["10"].update(UF_DATE="2026-11-29T12:00:00+03:00"))
        execute_rollback(self.session, self.account)
        self.assertEqual(self.records["10"]["UF_DATE"], "2025-01-01T10:00:00+03:00")

    def test_multiple_dates_and_datetimes_are_restored(self):
        for kind, sent in [("datetime", ["2026-11-29T12:00:00"]), ("date", ["2026-11-29"])]:
            with self.subTest(kind=kind):
                self.session.changes.all().delete()
                self.records["10"]["UF_DATE"] = ["2025-01-01T10:00:00+03:00"]
                journal = ImportJournal(self.session, self.account,
                    [{"id": "UF_DATE", "type": kind, "multiple": True, "title": "Dates"}])
                journal.update(2, 10, {"UF_DATE": sent},
                    lambda: self.records["10"].update(UF_DATE=["2026-11-29T12:00:00+03:00"]))
                report = execute_rollback(self.session, self.account)
                self.assertEqual(self.records["10"]["UF_DATE"], ["2025-01-01T10:00:00+03:00"])
                self.assertEqual(report["results"][0]["field_titles"]["UF_DATE"], "Dates")

    def test_snapshot_is_persisted_before_update(self):
        journal = ImportJournal(self.session, self.account)
        def update():
            self.assertEqual(self.session.changes.get().before, {"NAME": "Before"})
            raise TimeoutError("ambiguous response")
        with self.assertRaises(TimeoutError):
            journal.update(2, 10, {"NAME": "New"}, update)
        self.assertEqual(self.session.changes.get().state, "prepared")

    def test_unconfirmed_creation_reports_failure(self):
        ImportJournal(self.session, self.account).prepare_create(2)
        report = execute_rollback(self.session, self.account)
        self.assertEqual(self.session.rollback_status, "failed")
        self.assertEqual(report["results"][0]["action"], "failed")
        self.assertEqual(self.calls, [])

    def test_multifield_restore_removes_added_ids(self):
        original = [{"ID": "1", "VALUE": "old@test.org", "VALUE_TYPE": "WORK"}]
        current = [*original, {"ID": "2", "VALUE": "new@test.org", "VALUE_TYPE": "HOME"}]
        fields = _restore_fields({"EMAIL": original}, {"EMAIL": current}, ["EMAIL"])
        self.assertEqual(fields["EMAIL"][-1], {"ID": "2", "DELETE": "Y"})

    def test_denied_mutation_is_reported_and_can_be_retried(self):
        self.update({"NAME": "New"})
        with patch("importer.services.import_rollback._request", side_effect=PermissionError("denied")):
            report = execute_rollback(self.session, self.account)
        self.assertEqual((self.session.rollback_status, report["results"][0]["action"]), ("failed", "failed"))
        self.session.rollback_status = "running"
        run_rollback(self.session, self.account)
        self.assertEqual(self.records["10"]["NAME"], "Before")

    def test_stalled_worker_allows_explicit_retry(self):
        self.assertFalse(rollback_availability(self.session)["available"])
        ImportSession.objects.filter(pk=self.session.pk).update(updated_at=timezone.now() - timedelta(minutes=60))
        self.session.refresh_from_db()
        self.assertTrue(rollback_availability(self.session)["available"])
        self.assertEqual(rollback_availability(self.session)["status"], "failed")

    def test_dates_are_compared_using_field_type(self):
        self.records["10"]["BIRTHDATE"] = "2000-01-01T00:00:00+03:00"
        journal = ImportJournal(self.session, self.account, [{"id": "BIRTHDATE", "type": "date"}])
        journal.update(2, 10, {"BIRTHDATE": "2001-02-03"},
                       lambda: self.records["10"].update(BIRTHDATE="2001-02-03T00:00:00+03:00"))
        report = execute_rollback(self.session, self.account)
        self.assertEqual(self.records["10"]["BIRTHDATE"], "2000-01-01T00:00:00+03:00")
        self.assertEqual(report["results"][0]["restored_fields"], ["BIRTHDATE"])

    def test_smart_process_target_is_stored_with_change(self):
        self.session.entity_type = "smart_process"
        self.session.import_settings = {"entity_config": {"entityTypeId": 111}}
        self.session.save()
        self.update({"NAME": "Imported"})
        change = self.session.changes.get()
        self.assertEqual(change.entity_config, {"entityTypeId": 111})
        self.session.import_settings = {"entity_config": {"entityTypeId": 222}}
        self.session.save()
        with patch("importer.services.import_rollback._request", wraps=self.request) as request:
            execute_rollback(self.session, self.account)
        self.assertTrue(all(call.kwargs["entity_config"] == {"entityTypeId": 111} for call in request.call_args_list))

    @patch("main.models.Bitrix24Account.get_from_jwt_token")
    def test_api_rejects_other_portal_and_other_owner(self, account_from_jwt):
        account_from_jwt.return_value = self.account
        url = reverse("importer:session-rollback", args=[self.session.id])
        self.account.member_id = "other-portal"
        response = self.client.post(url, "{}", content_type="application/json", HTTP_AUTHORIZATION="Bearer test")
        self.assertEqual(response.status_code, 404)
        self.account.member_id = "member-1"
        self.account.b24_user_id = 8
        response = self.client.post(url, "{}", content_type="application/json", HTTP_AUTHORIZATION="Bearer test")
        self.assertEqual(response.status_code, 403)
        self.assertEqual(self.calls, [])

    @patch("main.models.Bitrix24Account.get_from_jwt_token")
    def test_journalled_session_cannot_be_revalidated_or_uploaded(self, account_from_jwt):
        account_from_jwt.return_value = self.account
        self.session.rollback_status = ""
        self.session.save()
        self.update({"NAME": "Imported"})
        for endpoint, method in [("session-validate", "POST"), ("session-dry-run", "POST"),
                                 ("session-upload", "POST"), ("session-preview", "PATCH"), ("session-mapping", "PATCH")]:
            response = self.client.generic(method, reverse("importer:" + endpoint, args=[self.session.id]),
                                          "{}", content_type="application/json", HTTP_AUTHORIZATION="Bearer test")
            self.assertEqual(response.status_code, 409, endpoint)
        self.session.refresh_from_db()
        self.assertEqual(self.session.status, "completed")

    def test_stale_retry_cannot_reserve_session_during_rollback(self):
        from importer.views import claim_session_execution
        stale = ImportSession.objects.get(pk=self.session.pk)
        stale.rollback_status = ""
        self.assertIsNone(claim_session_execution(stale, retry=True))

    @patch("importer.rollback_views.is_import_queue_enabled", return_value=False)
    @patch("main.models.Bitrix24Account.get_from_jwt_token")
    def test_api_requires_new_completed_import_and_rejects_repeat(self, account_from_jwt, _queue):
        account_from_jwt.return_value = self.account
        url = reverse("importer:session-rollback", args=[self.session.id])
        self.session.rollback_status = ""
        self.session.rollback_supported = False
        self.session.save()
        response = self.client.post(url, "{}", content_type="application/json", HTTP_AUTHORIZATION="Bearer test")
        self.assertEqual(response.status_code, 409)
        self.session.rollback_supported = True
        self.session.save()
        self.update({"NAME": "New"})
        response = self.client.post(url, "{}", content_type="application/json", HTTP_AUTHORIZATION="Bearer test")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.records["10"]["NAME"], "Before")
        response = self.client.post(url, "{}", content_type="application/json", HTTP_AUTHORIZATION="Bearer test")
        self.assertEqual(response.status_code, 409)
