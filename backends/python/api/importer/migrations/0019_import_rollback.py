import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("importer", "0018_linked_contact_company_and_linked_deal_company_entity_types")]
    operations = [
        migrations.AddField(model_name="importsession", name="rollback_supported", field=models.BooleanField(default=False)),
        migrations.AddField(model_name="importsession", name="rollback_status", field=models.CharField(blank=True, default="", max_length=16)),
        migrations.AddField(model_name="importsession", name="rollback_report", field=models.JSONField(blank=True, default=dict)),
        migrations.AddField(model_name="importsession", name="rollback_started_at", field=models.DateTimeField(blank=True, null=True)),
        migrations.CreateModel(
            name="ImportChange",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("row_number", models.PositiveIntegerField()),
                ("entity_type", models.CharField(max_length=32)),
                ("record_id", models.CharField(blank=True, max_length=64)),
                ("operation", models.CharField(max_length=8)),
                ("before", models.JSONField(default=dict)),
                ("after", models.JSONField(default=dict)),
                ("entity_config", models.JSONField(default=dict)),
                ("field_types", models.JSONField(default=dict)),
                ("field_titles", models.JSONField(default=dict)),
                ("state", models.CharField(default="prepared", max_length=16)),
                ("report", models.JSONField(default=dict)),
                ("session", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="changes", to="importer.importsession")),
            ],
            options={"ordering": ["id"]},
        ),
    ]
