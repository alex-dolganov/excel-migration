import uuid
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("importer", "0020_promo_state")]
    operations = [
        migrations.AddField(model_name="importsession", name="metrics_run_id", field=models.UUIDField(null=True, blank=True)),
        migrations.CreateModel(
            name="MigrationRun",
            fields=[
                ("id", models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False, serialize=False)),
                ("session_id", models.UUIDField(db_index=True)),
                ("started_at", models.DateTimeField()),
                ("is_retry", models.BooleanField(default=False)),
                ("declared_count", models.PositiveIntegerField(default=0)),
                ("context", models.JSONField(default=dict)),
            ],
        ),
        migrations.CreateModel(
            name="MigrationEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=32, db_index=True)),
                ("occurred_at", models.DateTimeField(db_index=True)),
                ("session_id", models.UUIDField(db_index=True)),
                ("run_id", models.UUIDField(null=True, blank=True, db_index=True)),
                ("portal_id", models.CharField(max_length=255, db_index=True)),
                ("client_id", models.CharField(max_length=128, null=True, blank=True)),
                ("app", models.CharField(max_length=64)),
                ("version", models.CharField(max_length=32)),
                ("source", models.CharField(max_length=32)),
                ("source_tool", models.CharField(max_length=16)),
                ("tariff", models.CharField(max_length=64, null=True, blank=True)),
                ("is_retry", models.BooleanField(default=False)),
                ("declared_count", models.PositiveIntegerField(default=0)),
                ("migrated_count", models.PositiveIntegerField(default=0)),
                ("duration", models.FloatField(default=0)),
                ("error_code", models.CharField(max_length=32, blank=True)),
                ("outcome", models.CharField(max_length=16, blank=True)),
                ("idempotency_key", models.CharField(max_length=64, unique=True)),
            ],
            options={"db_table": "migration_event"},
        ),
    ]
