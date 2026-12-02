from django.db import transaction
from rest_framework import serializers

from .models import Organization, User


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = ["id", "name", "organization_type", "address", "latitude", "longitude", "verification_status"]
        read_only_fields = ["id", "verification_status"]


class UserSerializer(serializers.ModelSerializer):
    organization = OrganizationSerializer(read_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "role", "phone", "organization"]
        read_only_fields = ["id", "username", "role"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    role = serializers.ChoiceField(choices=["DONOR", "NGO", "VOLUNTEER"])  # ADMIN can't self-register
    organization = OrganizationSerializer(required=False)

    class Meta:
        model = User
        fields = ["username", "email", "password", "role", "phone", "organization"]

    def validate(self, attrs):
        if attrs["role"] in ("DONOR", "NGO") and not attrs.get("organization"):
            raise serializers.ValidationError({"organization": "Required for donors and NGOs."})
        return attrs

    @transaction.atomic
    def create(self, validated):
        org = validated.pop("organization", None)
        user = User.objects.create_user(**validated)
        if org:
            Organization.objects.create(user=user, **org)
        return user
