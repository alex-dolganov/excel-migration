from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("importer", "0019_import_rollback")]
    operations = [
        migrations.CreateModel(
            name="PromoState",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("portal_member_id", models.CharField(max_length=255)),
                ("b24_user_id", models.IntegerField()),
                ("campaign", models.CharField(max_length=64)),
                ("variant", models.CharField(max_length=1)),
                ("shown_at", models.DateTimeField()),
                ("clicks", models.PositiveIntegerField(default=0)),
                ("closes", models.PositiveIntegerField(default=0)),
                ("closed_at", models.DateTimeField(blank=True, null=True)),
                ("close_method", models.CharField(blank=True, max_length=8)),
            ],
            options={
                "db_table": "promo_state",
                "constraints": [models.UniqueConstraint(fields=("portal_member_id", "b24_user_id", "campaign"), name="uniq_promo_user_campaign")],
            },
        ),
    ]
