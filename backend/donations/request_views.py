from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.permissions import has_role, is_verified

from .models import Donation, DonationRequest
from .serializers import DonationRequestSerializer


def bad(msg):
    return Response({"detail": msg}, status=400)


class DonationRequestViewSet(mixins.CreateModelMixin, mixins.ListModelMixin,
                             mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = DonationRequestSerializer
    ROLE_FOR = {"create": "NGO", "approve": "DONOR", "reject": "DONOR", "cancel": "NGO"}

    def get_permissions(self):
        if self.action in self.ROLE_FOR:
            return [has_role(self.ROLE_FOR[self.action])()]
        return [IsAuthenticated()]

    def get_queryset(self):
        u = self.request.user
        qs = DonationRequest.objects.select_related("donation", "ngo__organization", "pickup")
        if u.role == "DONOR":
            qs = qs.filter(donation__donor=u)
        elif u.role == "NGO":
            qs = qs.filter(ngo=u)
        elif u.role != "ADMIN":
            qs = qs.none()
        return qs.order_by("-requested_at")

    def perform_create(self, serializer):
        if not is_verified(self.request.user):
            raise PermissionDenied("Your organization must be verified by an admin first.")
        serializer.save(ngo=self.request.user)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        # Transaction + row locks: two NGOs can never reserve the same remaining food.
        with transaction.atomic():
            req = get_object_or_404(DonationRequest.objects.select_for_update()
                                    .filter(donation__donor=request.user), pk=pk)
            donation = Donation.objects.select_for_update().get(pk=req.donation_id)
            if req.status != "PENDING":
                return bad("Only pending requests can be approved.")
            if donation.status != "OPEN" or donation.pickup_deadline <= timezone.now():
                return bad("Donation is closed or expired.")
            if req.requested_quantity > donation.available_quantity:
                return bad(f"Only {donation.available_quantity} left.")
            donation.available_quantity -= req.requested_quantity
            donation.save()
            req.status = "APPROVED"
            req.approved_at = timezone.now()
            req.save()
        return Response(self.get_serializer(req).data)

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        req = get_object_or_404(DonationRequest, pk=pk, donation__donor=request.user)
        if req.status != "PENDING":
            return bad("Only pending requests can be rejected.")
        req.status = "REJECTED"
        req.save()
        return Response(self.get_serializer(req).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        with transaction.atomic():
            req = get_object_or_404(DonationRequest.objects.select_for_update()
                                    .filter(ngo=request.user), pk=pk)
            if req.status not in ("PENDING", "APPROVED"):
                return bad("This request can no longer be cancelled.")
            pickup = getattr(req, "pickup", None)
            if pickup and pickup.status != "SCHEDULED":
                return bad("Pickup already in progress.")
            if req.status == "APPROVED":  # give the reserved quantity back
                d = Donation.objects.select_for_update().get(pk=req.donation_id)
                d.available_quantity += req.requested_quantity
                d.save()
            if pickup:
                pickup.status = "CANCELLED"
                pickup.save()
            req.status = "CANCELLED"
            req.save()
        return Response(self.get_serializer(req).data)
