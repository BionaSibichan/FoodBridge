import secrets

from django.contrib.auth.hashers import check_password, make_password
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import mixins, serializers, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import has_role
from donations.models import DonationRequest

from .models import Pickup


class PickupSerializer(serializers.ModelSerializer):
    food_name = serializers.CharField(source="request.donation.food_name", read_only=True)
    quantity = serializers.IntegerField(source="request.requested_quantity", read_only=True)
    volunteer_name = serializers.CharField(source="volunteer.username", read_only=True, default=None)
    pickup_code = serializers.SerializerMethodField()

    class Meta:
        model = Pickup
        fields = [
            "id",
            "request",
            "food_name",
            "quantity",
            "scheduled_at",
            "status",
            "volunteer",
            "volunteer_name",
            "pickup_code",
            "collected_at",
            "delivered_at",
        ]

    def get_pickup_code(self, obj):
        user = self.context["request"].user

        # Only NGO and assigned volunteer can see the code
        if user.role == "NGO" or (
            user.role == "VOLUNTEER" and obj.volunteer == user
        ):
            if obj.pickup_code_encrypted:
                return obj.decrypt_code()

        return None


class ScheduleSerializer(serializers.Serializer):
    request_id = serializers.IntegerField()
    scheduled_at = serializers.DateTimeField()


def bad(msg):
    return Response({"detail": msg}, status=400)


class PickupViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = PickupSerializer
    ROLE_FOR = {"create": "NGO", "assign_volunteer": "NGO", "verify_code": "DONOR"}

    def get_permissions(self):
        if self.action in self.ROLE_FOR:
            return [has_role(self.ROLE_FOR[self.action])()]
        return [IsAuthenticated()]

    def get_queryset(self):
        u = self.request.user
        qs = Pickup.objects.select_related("request__donation", "volunteer")
        if u.role == "DONOR":
            qs = qs.filter(request__donation__donor=u)
        elif u.role == "NGO":
            qs = qs.filter(request__ngo=u)
        elif u.role == "VOLUNTEER":
            qs = qs.filter(volunteer=u)
        elif u.role != "ADMIN":
            qs = qs.none()
        return qs.order_by("scheduled_at")

    def create(self, request):
        """NGO schedules a pickup for an APPROVED request and receives the code ONCE."""
        s = ScheduleSerializer(data=request.data)
        s.is_valid(raise_exception=True)
        req = get_object_or_404(DonationRequest, pk=s.validated_data["request_id"], ngo=request.user)
        when = s.validated_data["scheduled_at"]
        if req.status != "APPROVED":
            return bad("Only approved requests can be scheduled.")
        if hasattr(req, "pickup"):
            return bad("A pickup already exists for this request.")
        if when <= timezone.now() or when > req.donation.pickup_deadline:
            return bad("Pickup must be in the future and before the donation's pickup deadline.")
        code = f"{secrets.randbelow(10**6):06d}"

        pickup = Pickup(request=req,scheduled_at=when,pickup_code_hash=make_password(code),
)

        pickup.pickup_code_encrypted = pickup.encrypt_code(code)
        pickup.save()
        return Response({**PickupSerializer(pickup).data, "pickup_code": code}, status=201)

    @action(detail=True, methods=["post"], url_path="assign-volunteer")
    def assign_volunteer(self, request, pk=None):
        pickup = get_object_or_404(Pickup, pk=pk, request__ngo=request.user)
        vol = User.objects.filter(pk=request.data.get("volunteer_id"), role="VOLUNTEER").first()
        if not vol:
            return bad("Volunteer not found.")
        if pickup.status != "SCHEDULED":
            return bad("Pickup can't be reassigned now.")
        pickup.volunteer = vol
        pickup.save()
        return Response(self.get_serializer(pickup).data)

    @action(detail=True, methods=["post"], url_path="verify-code")
    def verify_code(self, request, pk=None):
        """Donor enters the code shown by the NGO/volunteer -> food handed over."""
        pickup = get_object_or_404(Pickup, pk=pk, request__donation__donor=request.user)
        if pickup.status != "SCHEDULED":
            return bad("Pickup isn't awaiting collection.")
        if not check_password(str(request.data.get("code", "")), pickup.pickup_code_hash):
            return bad("Incorrect pickup code.")
        pickup.status = "COLLECTED"
        pickup.collected_at = timezone.now()
        pickup.save()
        pickup.request.status = "COMPLETED"
        pickup.request.save()
        return Response(self.get_serializer(pickup).data)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        """Assigned volunteer or the NGO confirms final delivery."""
        pickup = get_object_or_404(Pickup, pk=pk)
        u = request.user
        if u != pickup.volunteer and u != pickup.request.ngo:
            return Response({"detail": "Not allowed."}, status=403)
        if pickup.status != "COLLECTED":
            return bad("Food hasn't been collected yet.")
        pickup.status = "DELIVERED"
        pickup.delivered_at = timezone.now()
        pickup.save()
        return Response(self.get_serializer(pickup).data)
