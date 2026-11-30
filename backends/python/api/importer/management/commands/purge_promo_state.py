from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db.models.functions import Coalesce
from django.utils import timezone

from importer.models import PromoState


class Command(BaseCommand):
    help = "Remove promotional state older than 90 days across all portals."

    def handle(self, *args, **options):
        deleted, _ = PromoState.objects.annotate(last_seen=Coalesce("closed_at", "shown_at")).filter(
            last_seen__lt=timezone.now() - timedelta(days=90),
        ).delete()
        self.stdout.write(str(deleted))
