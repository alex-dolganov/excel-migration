try:
    from app_celery import celery_app
except ModuleNotFoundError:
    from api.app_celery import celery_app

from .services.background_jobs import (
    cleanup_stuck_import_sessions,
    execute_bulk_attach_background,
    execute_bulk_attach_resume_background,
    execute_import_session_dry_run_background,
    execute_import_session_retry_background,
    execute_import_session_run_background,
)


@celery_app.task(name="importer.run_import_session")
def run_import_session_task(session_id: str, account_id: str, per_row_decisions: dict | None = None, metrics_run_id=None):
    return execute_import_session_run_background(
        session_id=session_id,
        account_id=account_id,
        per_row_decisions=per_row_decisions,
        **({"metrics_run_id": metrics_run_id} if metrics_run_id else {}),
    )


@celery_app.task(name="importer.dry_run_import_session")
def dry_run_import_session_task(session_id: str, account_id: str):
    return execute_import_session_dry_run_background(session_id=session_id, account_id=account_id)


@celery_app.task(name="importer.retry_import_session")
def retry_import_session_task(session_id: str, account_id: str, metrics_run_id=None):
    return execute_import_session_retry_background(session_id=session_id, account_id=account_id,
                                                   **({"metrics_run_id": metrics_run_id} if metrics_run_id else {}))


@celery_app.task(name="importer.run_bulk_attach_session")
def run_bulk_attach_session_task(session_id: str, account_id: str):
    return execute_bulk_attach_background(session_id=session_id, account_id=account_id)


@celery_app.task(name="importer.resume_bulk_attach_session")
def resume_bulk_attach_session_task(session_id: str, account_id: str, resume_from: int = 0):
    return execute_bulk_attach_resume_background(
        session_id=session_id,
        account_id=account_id,
        resume_from=resume_from,
    )


@celery_app.task(name="importer.cleanup_stuck_sessions")
def cleanup_stuck_sessions_task():
    return cleanup_stuck_import_sessions()


@celery_app.task(name="importer.rollback_import_session")
def rollback_import_session_task(session_id: str, account_id: str):
    from importer.services.background_jobs import _load_background_context
    from importer.rollback_views import run_rollback

    session, account = _load_background_context(session_id, account_id)
    return run_rollback(session, account)
