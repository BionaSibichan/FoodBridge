
from django.conf import settings
from django.db import models
from cryptography.fernet import Fernet


class Pickup(models.Model):
    class Status(models.TextChoices):
        SCHEDULED = "SCHEDULED"
        COLLECTED = "COLLECTED"
        DELIVERED = "DELIVERED"
        CANCELLED = "CANCELLED"

    request = models.OneToOneField(
        "donations.DonationRequest",
        on_delete=models.CASCADE,
        related_name="pickup"
    )

    volunteer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="pickups"
    )

    scheduled_at = models.DateTimeField()

    pickup_code_hash = models.CharField(max_length=128)

    pickup_code_encrypted = models.TextField(default="")

    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.SCHEDULED
    )

    collected_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)

    def encrypt_code(self, code):
        key = settings.PICKUP_CODE_ENCRYPTION_KEY.encode()
        return Fernet(key).encrypt(code.encode()).decode()

    def decrypt_code(self):
        key = settings.PICKUP_CODE_ENCRYPTION_KEY.encode()
        return Fernet(key).decrypt(self.pickup_code_encrypted.encode()).decode()
