import json
import shutil
import tempfile
import uuid
from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from importer.models import ImportSession, MigrationEvent, MigrationRun
from importer.services.background_jobs import cleanup_stuck_import_sessions, execute_import_session_run_background
from importer.services.migration_metrics import begin_run, finish_run, stage_event, track_execution, track_preview
from importer.views import claim_session_execution


class MigrationMetricsTest(TestCase):
    def setUp(self):
        self.account = SimpleNamespace(id=uuid.uuid4(), member_id="member-1", domain_url="test.bitrix24.ru",
                                       b24_user_id=7, application_version=3)
        self.auth = patch("main.utils.decorators.auth_required.Bitrix24Account.get_from_jwt_token", return_value=self.account)
        self.auth.start()
        self.addCleanup(self.auth.stop)
        self.info = patch("importer.services.migration_metrics.BitrixAPIRequest",
                          return_value=SimpleNamespace(response=SimpleNamespace(result={"LICENSE": "ru_std", "VERSION": 4})))
        self.info_mock = self.info.start()
        self.addCleanup(self.info.stop)
        self.root = tempfile.mkdtemp()
        self.media = override_settings(MEDIA_ROOT=self.root)
        self.media.enable()
        self.addCleanup(self.media.disable)
        self.addCleanup(lambda: shutil.rmtree(self.root, ignore_errors=True))
        self.headers = {"HTTP_AUTHORIZATION": "Bearer test-token"}

    def session(self, **values):
        return ImportSession.objects.create(**{
            "portal_member_id": "member-1", "portal_domain": "test.bitrix24.ru", "created_by_b24_user_id": 7,
            "entity_type": "contact", "source_format": "csv", "original_filename": "PRIVATE_CUSTOMER.csv",
            "total_rows": 3, **values,
        })

    def execute(self, session, *, retry=False, result=None, error=None):
        @track_execution(retry=retry)
        def transfer(session, account):
            session.status = "failed" if error else "completed"
            session.successful_rows = 1 if error else 2
            session.failed_rows = 1 if error else 0
            session.save()
            if error:
                raise error
            return result or {"created_rows": 2, "updated_rows": 0, "failed_rows": 0}
        return transfer(session=session, account=self.account)

    def test_source_upload_and_preview_are_durable_and_do_not_store_contents(self):
        response = self.client.post(reverse("importer:sessions"), {
            "entity_type": "contact", "source_format": "csv", "original_filename": "PRIVATE_CUSTOMER.csv",
        }, content_type="application/json", **self.headers)
        self.assertEqual(response.status_code, 201)
        session_id = response.json()["item"]["id"]
        upload = SimpleUploadedFile("PRIVATE_CUSTOMER.csv", b"NAME,EMAIL\nSecretName,private@example.test\n", content_type="text/csv")
        response = self.client.post(reverse("importer:session-upload", args=[session_id]), {"file": upload}, **self.headers)
        self.assertEqual(response.status_code, 200)
        for _ in range(2):
            response = self.client.get(reverse("importer:session-preview", args=[session_id]), **self.headers)
            self.assertEqual(response.status_code, 200)
        self.assertEqual(set(MigrationEvent.objects.values_list("name", flat=True)), {
            "migration_connect_attempt", "migration_connected", "migration_preview",
        })
        self.assertEqual(MigrationEvent.objects.count(), 3)
        data = json.dumps(list(MigrationEvent.objects.values()), default=str)
        for forbidden in ("PRIVATE_CUSTOMER", "SecretName", "private@example.test", "test.bitrix24.ru", "Bearer"):
            self.assertNotIn(forbidden, data)
        event = MigrationEvent.objects.first()
        self.assertEqual((event.portal_id, event.client_id, event.app, event.version, event.tariff),
                         ("member-1", None, "bitrix.excel", "4", "ru_std"))
        self.assertEqual((event.source, event.source_tool), ("excel", "direct"))
        self.assertLessEqual(len(MigrationEvent._meta.fields), 20)

    def test_bad_upload_and_preview_emit_only_closed_error_codes(self):
        session = self.session()
        response = self.client.post(reverse("importer:session-upload", args=[session.id]), {}, **self.headers)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(MigrationEvent.objects.get().error_code, "SOURCE_INVALID")
        with patch("importer.views.extract_sheet_names", side_effect=ValueError("PERSONAL_CONTENT")):
            response = self.client.get(reverse("importer:session-preview", args=[session.id]), **self.headers)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(set(MigrationEvent.objects.values_list("error_code", flat=True)), {"SOURCE_INVALID", "PREVIEW_FAILED"})
        self.assertNotIn("PERSONAL_CONTENT", json.dumps(list(MigrationEvent.objects.values()), default=str))

    def test_foreign_portal_and_unauthenticated_requests_do_not_emit_events(self):
        session = self.session(portal_member_id="foreign")
        self.assertEqual(self.client.get(reverse("importer:session-preview", args=[session.id]), **self.headers).status_code, 404)
        self.client.get(reverse("importer:session-preview", args=[session.id]))
        self.assertFalse(MigrationEvent.objects.exists())

    def test_real_run_emits_one_start_and_finish_even_on_redelivery(self):
        session = self.session()
        self.execute(session)
        self.execute(session)
        self.assertEqual(MigrationEvent.objects.count(), 2)
        event = MigrationEvent.objects.get(name="migration_finished")
        self.assertEqual((event.declared_count, event.migrated_count, event.outcome), (3, 2, "success"))
        self.assertGreaterEqual(event.duration, 0)
        self.assertEqual(len(event.idempotency_key), 64)

    def test_partial_row_errors_are_reported_without_raw_messages(self):
        session = self.session()
        self.execute(session, result={"created_rows": 1, "updated_rows": 0, "failed_rows": 2,
                                     "results": [{"error": "PERSONAL_CONTENT"}]})
        event = MigrationEvent.objects.get(name="migration_finished")
        self.assertEqual((event.outcome, event.error_code, event.migrated_count), ("error", "ROW_ERRORS", 1))
        self.assertEqual(MigrationEvent.objects.filter(name="migration_failed").count(), 1)
        self.assertNotIn("PERSONAL_CONTENT", json.dumps(list(MigrationEvent.objects.values()), default=str))

    def test_exception_records_failure_and_preserves_partial_progress(self):
        with self.assertRaises(TimeoutError):
            self.execute(self.session(), error=TimeoutError("TOKEN_AND_CUSTOMER_DATA"))
        event = MigrationEvent.objects.get(name="migration_finished")
        self.assertEqual((event.error_code, event.outcome, event.migrated_count), ("TIMEOUT", "error", 1))
        self.assertNotIn("TOKEN_AND_CUSTOMER_DATA", json.dumps(list(MigrationEvent.objects.values()), default=str))

    def test_retry_uses_attempt_counts_instead_of_merged_history(self):
        session = self.session(status="failed", failed_rows=2, successful_rows=10)
        session = claim_session_execution(session, retry=True)
        begin_run(session, self.account, retry=True, declared_count=2)
        self.execute(session, retry=True, result={"created_rows": 11, "failed_rows": 1, "retried_rows": 2,
                     "retry_result": {"created_rows": 1, "updated_rows": 0, "failed_rows": 1}})
        event = MigrationEvent.objects.get(name="migration_finished")
        self.assertEqual((event.declared_count, event.migrated_count, event.is_retry), (2, 1, True))
        self.assertEqual(MigrationEvent.objects.filter(name="migration_retried").count(), 1)

    def test_next_attempt_gets_a_new_key_and_is_marked_as_retry(self):
        session = self.session()
        self.execute(session)
        first = session.metrics_run_id
        session = claim_session_execution(session, retry=True)
        self.execute(session, retry=True)
        self.assertNotEqual(first, session.metrics_run_id)
        self.assertEqual(MigrationEvent.objects.filter(name="migration_started").count(), 2)
        self.assertEqual(MigrationEvent.objects.filter(name="migration_finished").count(), 2)

    def test_background_execution_uses_same_attempt_and_rejects_stale_task(self):
        session = self.session(status="running", metrics_run_id=uuid.uuid4())
        begin_run(session, self.account)
        @track_execution()
        def transfer(session, account, **kwargs):
            session.status = "completed"
            session.save()
            return {"created_rows": 1, "failed_rows": 0}
        with (patch("importer.services.background_jobs._load_background_context", return_value=(session, self.account)),
              patch("importer.views.execute_import_session_run_now", side_effect=transfer) as run):
            execute_import_session_run_background(session_id=str(session.id), account_id=str(self.account.id), metrics_run_id=str(uuid.uuid4()))
            run.assert_not_called()
            execute_import_session_run_background(session_id=str(session.id), account_id=str(self.account.id), metrics_run_id=str(session.metrics_run_id))
        self.assertEqual(MigrationEvent.objects.filter(name="migration_started").count(), 1)
        self.assertEqual(MigrationEvent.objects.filter(name="migration_finished").count(), 1)

    def test_cancelled_queued_run_has_a_terminal_result(self):
        session = self.session(status="running", metrics_run_id=uuid.uuid4())
        begin_run(session, self.account)
        session.status = "cancelled"
        session.save()
        with patch("importer.services.background_jobs._load_background_context", return_value=(session, self.account)):
            execute_import_session_run_background(session_id=str(session.id), account_id=str(self.account.id), metrics_run_id=str(session.metrics_run_id))
        self.assertEqual(MigrationEvent.objects.get(name="migration_finished").error_code, "CANCELLED")
        self.assertFalse(MigrationEvent.objects.filter(name="migration_failed").exists())

    def test_stuck_worker_finishes_attempt_once(self):
        session = self.session(status="running", metrics_run_id=uuid.uuid4())
        begin_run(session, self.account)
        ImportSession.objects.filter(pk=session.pk).update(updated_at=timezone.now() - timedelta(hours=2))
        self.assertEqual(cleanup_stuck_import_sessions()["fixed"], 1)
        self.assertEqual(cleanup_stuck_import_sessions()["fixed"], 0)
        self.assertEqual(MigrationEvent.objects.get(name="migration_finished").error_code, "WORKER_TIMEOUT")

    def test_history_recovery_finishes_lost_worker_before_periodic_cleanup(self):
        session = self.session(status="running", metrics_run_id=uuid.uuid4())
        begin_run(session, self.account)
        ImportSession.objects.filter(pk=session.pk).update(updated_at=timezone.now() - timedelta(hours=2))
        response = self.client.get(reverse("importer:sessions"), **self.headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(cleanup_stuck_import_sessions()["fixed"], 0)
        self.assertEqual(MigrationEvent.objects.filter(name="migration_finished").count(), 1)
        self.assertEqual(MigrationEvent.objects.get(name="migration_finished").error_code, "WORKER_TIMEOUT")
        self.assertEqual(MigrationEvent.objects.filter(name="migration_failed").count(), 1)

    def test_run_uses_full_preflight_count_instead_of_sample_count(self):
        for data_start, row_numbers, limit, expected in ((2, [1, 2, 3, 4], 10, 3),
                                                       (3, [1, 2, 3, 4, 5], 10, 3),
                                                       (2, [1, 2, 3, 4, 5], 2, 2)):
            with self.subTest(data_start=data_start, limit=limit):
                session = self.session(status="ready", total_rows=2, data_start_row=data_start,
                    preview_data={"columns": ["NAME"], "selected_sheet_name": "Sheet1"},
                    import_settings={"mapping": {"NAME": "A"}, "dedup": {"strategy": "skip", "fields": ["NAME"]}},
                    summary={"validation": {}})
                with (patch("importer.views.load_session_preflight_context", return_value=([], [[n] for n in row_numbers], row_numbers, {"blocking_issue_count": 0})),
                      patch("importer.views._get_import_row_limit", return_value=limit),
                      patch("importer.views.is_import_queue_enabled", return_value=True),
                      patch("importer.views.enqueue_import_session_run")):
                    response = self.client.post(reverse("importer:session-run", args=[session.id]), {}, content_type="application/json", **self.headers)
                self.assertEqual(response.status_code, 202)
                events = MigrationEvent.objects.filter(session_id=session.id)
                self.assertEqual(events.get(name="migration_started").declared_count, expected)
                session.refresh_from_db()
                finish_run(session, self.account, result={"created_rows": expected, "failed_rows": 0})
                self.assertEqual(events.get(name="migration_finished").declared_count, expected)

    def test_metadata_failure_does_not_stop_import_or_guess_customer_identity(self):
        self.info_mock.side_effect = RuntimeError("SECRET")
        self.execute(self.session())
        event = MigrationEvent.objects.get(name="migration_finished")
        self.assertIsNone(event.tariff)
        self.assertIsNone(event.client_id)
        self.assertEqual(event.version, "3")
        self.assertEqual(event.outcome, "success")

    def test_metadata_lookup_latency_does_not_inflate_migration_duration(self):
        session = self.session()
        run = begin_run(session, self.account)
        completed_at = run.started_at + timedelta(seconds=5)
        clock = [completed_at]
        def delayed_metadata(account):
            clock[0] += timedelta(seconds=20)
            return run.context
        with (patch("importer.services.migration_metrics.timezone.now", side_effect=lambda: clock[0]),
              patch("importer.services.migration_metrics.portal_context", side_effect=delayed_metadata)):
            finish_run(session, self.account, result={"created_rows": 1, "failed_rows": 0})
        event = MigrationEvent.objects.get(name="migration_finished")
        self.assertEqual(event.duration, 5)
        self.assertEqual(event.occurred_at, completed_at)

    def test_analytics_failure_does_not_change_execution_result(self):
        with patch("importer.services.migration_metrics.write_event", side_effect=RuntimeError("SECRET")):
            result = self.execute(self.session())
        self.assertEqual(result["created_rows"], 2)

    def test_history_deletion_preserves_analytics(self):
        session = self.session()
        self.execute(session)
        response = self.client.delete(reverse("importer:sessions"), **self.headers)
        self.assertEqual(response.status_code, 200)
        self.assertFalse(ImportSession.objects.exists())
        self.assertEqual(MigrationEvent.objects.count(), 2)
        self.assertEqual(MigrationRun.objects.count(), 1)

    def test_source_preview_does_not_count_as_a_migration(self):
        session = self.session()
        stage_event(session, self.account, "preview")
        stage_event(session, self.account, "preview")
        self.assertEqual(MigrationEvent.objects.count(), 1)
        self.assertFalse(MigrationRun.objects.exists())

    def test_dry_run_preview_is_recorded_without_real_migration_events(self):
        @track_preview
        def preview(session, account):
            return {"status": "ready", "ready_create_rows": 3}
        session = self.session()
        preview(session, self.account)
        preview(session, self.account)
        self.assertEqual(MigrationEvent.objects.get().name, "migration_preview")
        self.assertFalse(MigrationRun.objects.exists())

    def test_cancelled_preview_is_not_counted_as_a_seen_preview(self):
        @track_preview
        def preview(session, account):
            return {"status": "cancelled", "cancelled": True}
        preview(self.session(), self.account)
        self.assertFalse(MigrationEvent.objects.exists())

    def test_finish_can_be_delivered_twice_without_changing_first_result(self):
        session = self.session()
        self.execute(session)
        original = MigrationEvent.objects.get(name="migration_finished")
        finish_run(session, self.account, result={"created_rows": 99, "failed_rows": 0})
        finish_run(session, self.account, error=TimeoutError("REPLAY_ERROR"))
        self.assertEqual(MigrationEvent.objects.get(name="migration_finished").migrated_count, original.migrated_count)
        self.assertFalse(MigrationEvent.objects.filter(name="migration_failed").exists())

    def test_worker_forwards_explicit_attempt_id_and_accepts_legacy_messages(self):
        from importer.tasks import run_import_session_task, retry_import_session_task
        with patch("importer.tasks.execute_import_session_run_background") as run:
            run_import_session_task.run("session", "account", metrics_run_id="attempt")
            self.assertEqual(run.call_args.kwargs["metrics_run_id"], "attempt")
        with patch("importer.tasks.execute_import_session_retry_background") as retry:
            retry_import_session_task.run("session", "account")
            self.assertNotIn("metrics_run_id", retry.call_args.kwargs)
            retry_import_session_task.run("session", "account", metrics_run_id="attempt")
            self.assertEqual(retry.call_args.kwargs["metrics_run_id"], "attempt")
