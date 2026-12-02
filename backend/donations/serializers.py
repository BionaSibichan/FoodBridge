from django.utils import timezone
from rest_framework import serializers

from .models import Donation, DonationRequest, FoodCategory


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodCategory
        fields = ["id", "name", "description"]


class DonationSerializer(serializers.ModelSerializer):
    donor_name = serializers.SerializerMethodField()
    donor_address = serializers.SerializerMethodField()
    donor_latitude = serializers.SerializerMethodField()
    donor_longitude = serializers.SerializerMethodField()

    class Meta:
        model = Donation
        fields = [
            "id",
            "donor_name",
            "donor_address",
            "donor_latitude",
            "donor_longitude",
            "category",
            "food_name",
            "description",
            "total_quantity",
            "available_quantity",
            "prepared_at",
            "best_before",
            "pickup_deadline",
            "image",
            "status",
        ]

        read_only_fields = ["available_quantity", "status"]
        extra_kwargs = {"total_quantity": {"min_value": 1}}

    def get_donor_name(self, obj):
        org = getattr(obj.donor, "organization", None)
        return org.name if org else obj.donor.username

    def get_donor_address(self, obj):
        org = getattr(obj.donor, "organization", None)
        return org.address if org else None

    def get_donor_latitude(self, obj):
        org = getattr(obj.donor, "organization", None)
        return org.latitude if org else None

    def get_donor_longitude(self, obj):
        org = getattr(obj.donor, "organization", None)
        return org.longitude if org else None

    def validate(self, attrs):
        if self.instance:
            attrs.pop("total_quantity", None)

        deadline = attrs.get(
            "pickup_deadline",
            getattr(self.instance, "pickup_deadline", None)
        )

        best = attrs.get(
            "best_before",
            getattr(self.instance, "best_before", None)
        )

        if deadline and deadline <= timezone.now():
            raise serializers.ValidationError({
                "pickup_deadline": "Must be in the future."
            })

        if deadline and best and best < deadline:
            raise serializers.ValidationError({
                "best_before": "Food must still be good at the pickup deadline."
            })

        return attrs



class DonationRequestSerializer(serializers.ModelSerializer):
    food_name = serializers.CharField(source="donation.food_name", read_only=True)
    ngo_name = serializers.SerializerMethodField()
    pickup_id = serializers.SerializerMethodField()

    class Meta:
        model = DonationRequest
        fields = ["id", "donation", "food_name", "ngo_name", "requested_quantity",
                  "status", "requested_at", "approved_at", "pickup_id"]
        read_only_fields = ["status", "requested_at", "approved_at"]
        extra_kwargs = {"requested_quantity": {"min_value": 1}}

    def get_ngo_name(self, obj):
        org = getattr(obj.ngo, "organization", None)
        return org.name if org else obj.ngo.username

    def get_pickup_id(self, obj):
        p = getattr(obj, "pickup", None)
        return p.id if p else None

    def validate(self, attrs):
        d = attrs["donation"]
        if d.status != "OPEN" or d.pickup_deadline <= timezone.now():
            raise serializers.ValidationError("This donation is no longer available.")
        if attrs["requested_quantity"] > d.available_quantity:
            raise serializers.ValidationError({"requested_quantity": f"Only {d.available_quantity} available."})
        user = self.context["request"].user
        if DonationRequest.objects.filter(donation=d, ngo=user, status="PENDING").exists():
            raise serializers.ValidationError("You already have a pending request for this donation.")
        return attrs
