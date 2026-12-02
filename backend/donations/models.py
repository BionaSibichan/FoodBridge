from django.conf import settings
from django.db import models


class FoodCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)

    class Meta:
        verbose_name_plural = "food categories"

    def __str__(self):
        return self.name


class Donation(models.Model):
    class Status(models.TextChoices):
        OPEN = "OPEN"
        CLOSED = "CLOSED"

    donor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="donations")
    category = models.ForeignKey(FoodCategory, null=True, blank=True, on_delete=models.SET_NULL)
    food_name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    total_quantity = models.PositiveIntegerField()
    available_quantity = models.PositiveIntegerField()
    prepared_at = models.DateTimeField(null=True, blank=True)
    best_before = models.DateTimeField()
    pickup_deadline = models.DateTimeField()
    image = models.ImageField(upload_to="donations/", null=True, blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.OPEN)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.food_name} ({self.available_quantity}/{self.total_quantity})"


class DonationRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "PENDING"
        APPROVED = "APPROVED"
        REJECTED = "REJECTED"
        CANCELLED = "CANCELLED"
        COMPLETED = "COMPLETED"

    donation = models.ForeignKey(Donation, on_delete=models.CASCADE, related_name="requests")
    ngo = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="donation_requests")
    requested_quantity = models.PositiveIntegerField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    requested_at = models.DateTimeField(auto_now_add=True)
    approved_at = models.DateTimeField(null=True, blank=True)
