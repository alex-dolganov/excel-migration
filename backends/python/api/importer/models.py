import uuid

from django.db import models


class EntityType(models.TextChoices):
    LEAD = "lead", "Lead"
    CONTACT = "contact", "Contact"
    COMPANY = "company", "Company"
    DEAL = "deal", "Deal"
    SMART_PROCESS = "smart_process", "Smart process"
    CRM_ACTIVITY = "crm_activity", "CRM activity"
    CRM_NOTE = "crm_note", "CRM note"
    LINKED_COMPANY_CONTACT = "linked_company_contact", "Linked company + contact"
    LINKED_COMPANY_DEAL = "linked_company_deal", "Linked company + deal"
    LINKED_CONTACT_COMPANY = "linked_contact_company", "Linked contact + company"
    LINKED_CONTACT_DEAL = "linked_contact_deal", "Linked contact + deal"
    LINKED_DEAL_COMPANY = "linked_deal_company", "Linked deal + company"
    LINKED_DEAL_CONTACT = "linked_deal_contact", "Linked deal + contact"
    TASK = "task", "Task"
    TASK_COMMENT = "task_comment", "Task comment"
    TASK_CHECKLIST_ITEM = "task_checklist_item", "Task checklist item"
    TASK_ATTACHMENT = "task_attachment", "Task attachment"
    CRM_FILES_LEAD = "crm_files_lead", "CRM files: Lead"
    CRM_FILES_CONTACT = "crm_files_contact", "CRM files: Contact"
    CRM_FILES_COMPANY = "crm_files_company", "CRM files: Company"
    CRM_FILES_DEAL = "crm_files_deal", "CRM files: Deal"
    USER = "user", "User"
    DEPARTMENT = "department", "Department"


def import_session_upload_to(instance, filename):
    return f"import-sessions/{instance.portal_member_id}/{instance.id}/{filename}"


class ImportSession(models.Model):
    class SourceFormat(models.TextChoices):
        XLSX = "xlsx", "XLSX"
        XLS = "xls", "XLS"
        CSV = "csv", "CSV"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        UPLOADED = "uploaded", "Uploaded"
        VALIDATED = "validated", "Validated"
        READY = "ready", "Ready"
        RUNNING = "running", "Running"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"
        CANCELLED = "cancelled", "Cancelled"

    EntityType = EntityType

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    portal_member_id = models.CharField(max_length=255, db_index=True)
    portal_domain = models.CharField(max_length=255)
    created_by_b24_user_id = models.IntegerField()
    entity_type = models.CharField(max_length=32, choices=EntityType.choices)
    source_format = models.CharField(max_length=16, choices=SourceFormat.choices)
    status = models.CharField(max_length=32, choices=Status.choices, default=Status.DRAFT)
    original_filename = models.CharField(max_length=255)
    stored_file = models.FileField(upload_to=import_session_upload_to, blank=True)
    file_size_bytes = models.PositiveBigIntegerField(null=True, blank=True)
    upload_token = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    source_sheet_name = models.CharField(max_length=255, blank=True)
    data_start_row = models.PositiveIntegerField(default=2)
    header_row = models.PositiveIntegerField(default=1)
    total_rows = models.PositiveIntegerField(null=True, blank=True)
    processed_rows = models.PositiveIntegerField(default=0)
    successful_rows = models.PositiveIntegerField(default=0)
    failed_rows = models.PositiveIntegerField(default=0)
    preview_data = models.JSONField(default=dict, blank=True)
    import_settings = models.JSONField(default=dict, blank=True)
    summary = models.JSONField(default=dict, blank=True)
    last_error = models.TextField(blank=True)
    rollback_status = models.CharField(max_length=16, blank=True, default="")
    rollback_supported = models.BooleanField(default=False)
    rollback_report = models.JSONField(default=dict, blank=True)
    rollback_started_at = models.DateTimeField(null=True, blank=True)
    metrics_run_id = models.UUIDField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "import_session"
        ordering = ["-created_at"]


class ImportChange(models.Model):
    session = models.ForeignKey(ImportSession, on_delete=models.CASCADE, related_name="changes")
    row_number = models.PositiveIntegerField()
    entity_type = models.CharField(max_length=32)
    record_id = models.CharField(max_length=64, blank=True)
    operation = models.CharField(max_length=8)
    before = models.JSONField(default=dict)
    after = models.JSONField(default=dict)
    entity_config = models.JSONField(default=dict)
    field_types = models.JSONField(default=dict)
    field_titles = models.JSONField(default=dict)
    state = models.CharField(max_length=16, default="prepared")
    report = models.JSONField(default=dict)

    class Meta:
        ordering = ["id"]


class ImportTemplate(models.Model):
    EntityType = EntityType

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    portal_member_id = models.CharField(max_length=255, db_index=True)
    portal_domain = models.CharField(max_length=255)
    entity_type = models.CharField(max_length=32, choices=EntityType.choices)
    entity_scope_key = models.CharField(max_length=128, default="", blank=True)
    entity_config = models.JSONField(default=dict, blank=True)
    name = models.CharField(max_length=255)
    mapping_schema = models.JSONField(default=dict)
    column_settings = models.JSONField(default=dict, blank=True)
    dedup_settings = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "import_template"
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["portal_member_id", "entity_type", "entity_scope_key", "name"],
                name="uniq_import_template_per_portal_scope_name",
            ),
        ]


class ImportAliasRule(models.Model):
    EntityType = EntityType

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    portal_member_id = models.CharField(max_length=255, db_index=True)
    portal_domain = models.CharField(max_length=255)
    entity_type = models.CharField(max_length=32, choices=EntityType.choices)
    entity_scope_key = models.CharField(max_length=128, default="", blank=True)
    source_label = models.CharField(max_length=255)
    normalized_source_label = models.CharField(max_length=255)
    target_field_id = models.CharField(max_length=128)
    created_by_b24_user_id = models.IntegerField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "import_alias_rule"
        ordering = ["source_label", "target_field_id"]
        constraints = [
            models.UniqueConstraint(
                fields=["portal_member_id", "entity_type", "entity_scope_key", "normalized_source_label"],
                name="uniq_import_alias_rule_per_portal_scope_label",
            ),
        ]


class ImporterUserRole(models.Model):
    class Role(models.TextChoices):
        OPERATOR = "operator", "Operator"
        VIEWER = "viewer", "Viewer"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    portal_member_id = models.CharField(max_length=255, db_index=True)
    portal_domain = models.CharField(max_length=255)
    b24_user_id = models.IntegerField()
    role = models.CharField(max_length=32, choices=Role.choices)
    granted_by_b24_user_id = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "importer_user_role"
        ordering = ["b24_user_id"]
        constraints = [
            models.UniqueConstraint(
                fields=["portal_member_id", "b24_user_id"],
                name="uniq_importer_role_per_portal_user",
            ),
        ]


class PromoState(models.Model):
    portal_member_id = models.CharField(max_length=255)
    b24_user_id = models.IntegerField()
    campaign = models.CharField(max_length=64)
    variant = models.CharField(max_length=1)
    shown_at = models.DateTimeField()
    clicks = models.PositiveIntegerField(default=0)
    closes = models.PositiveIntegerField(default=0)
    closed_at = models.DateTimeField(null=True, blank=True)
    close_method = models.CharField(max_length=8, blank=True)

    class Meta:
        db_table = "promo_state"
        constraints = [models.UniqueConstraint(
            fields=["portal_member_id", "b24_user_id", "campaign"], name="uniq_promo_user_campaign",
        )]


class MigrationRun(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session_id = models.UUIDField(db_index=True)
    started_at = models.DateTimeField()
    is_retry = models.BooleanField(default=False)
    declared_count = models.PositiveIntegerField(default=0)
    context = models.JSONField(default=dict)


class MigrationEvent(models.Model):
    # No FK to a session/account: deleting history or uninstalling must preserve metrics.
    name = models.CharField(max_length=32, db_index=True)
    occurred_at = models.DateTimeField(db_index=True)
    session_id = models.UUIDField(db_index=True)
    run_id = models.UUIDField(null=True, blank=True, db_index=True)
    portal_id = models.CharField(max_length=255, db_index=True)
    client_id = models.CharField(max_length=128, null=True, blank=True)
    app = models.CharField(max_length=64)
    version = models.CharField(max_length=32)
    source = models.CharField(max_length=32)
    source_tool = models.CharField(max_length=16)
    tariff = models.CharField(max_length=64, null=True, blank=True)
    is_retry = models.BooleanField(default=False)
    declared_count = models.PositiveIntegerField(default=0)
    migrated_count = models.PositiveIntegerField(default=0)
    duration = models.FloatField(default=0)
    error_code = models.CharField(max_length=32, blank=True)
    outcome = models.CharField(max_length=16, blank=True)
    idempotency_key = models.CharField(max_length=64, unique=True)

    class Meta:
        db_table = "migration_event"
