from django.db.models import Sum
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from accounts.permissions import has_role, is_verified
from pickups.models import Pickup

from .models import Donation, DonationRequest, FoodCategory
from .serializers import CategorySerializer, DonationSerializer


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = FoodCategory.objects.all()
    serializer_class = CategorySerializer


class DonationViewSet(viewsets.ModelViewSet):
    serializer_class = DonationSerializer
    OWNER_ACTIONS = ("create", "update", "partial_update", "destroy", "close", "my_donations")

    def get_permissions(self):
        if self.action in self.OWNER_ACTIONS:
            return [has_role("DONOR")()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = Donation.objects.select_related("category", "donor__organization")
        if self.action == "list":  # public browse: only open, unexpired, in-stock
            qs = qs.filter(status="OPEN", available_quantity__gt=0, pickup_deadline__gt=timezone.now())
            p = self.request.query_params
            if p.get("category"):
                qs = qs.filter(category_id=p["category"])
            if p.get("q"):
                qs = qs.filter(food_name__icontains=p["q"])
            if p.get("min_quantity"):
                qs = qs.filter(available_quantity__gte=p["min_quantity"])
        elif self.action in ("update", "partial_update", "destroy", "close"):
            qs = qs.filter(donor=self.request.user)  # donors can only touch their own
        return qs.order_by("pickup_deadline")

    def perform_create(self, serializer):
        if not is_verified(self.request.user):
            raise PermissionDenied("Your organization must be verified by an admin first.")
        serializer.save(donor=self.request.user,
                        available_quantity=serializer.validated_data["total_quantity"])

    def perform_destroy(self, instance):  # soft-cancel keeps history
        instance.status = "CLOSED"
        instance.save()

    @action(detail=False, url_path="my-donations")
    def my_donations(self, request):
        qs = Donation.objects.filter(donor=request.user).order_by("-created_at")
        return Response(self.get_serializer(qs, many=True).data)

    @action(detail=True, methods=["post"])
    def close(self, request, pk=None):
        d = self.get_object()
        d.status = "CLOSED"
        d.save()
        return Response(self.get_serializer(d).data)


class StatsView(APIView):
    def get(self, request):
        u = request.user
        total = lambda qs: qs.aggregate(s=Sum("requested_quantity"))["s"] or 0
        if u.role == "DONOR":
            reqs = DonationRequest.objects.filter(donation__donor=u)
            return Response({"total_donations": Donation.objects.filter(donor=u).count(),
                             "pending_requests": reqs.filter(status="PENDING").count(),
                             "completed_pickups": reqs.filter(status="COMPLETED").count(),
                             "meals_rescued": total(reqs.filter(status="COMPLETED"))})
        if u.role == "NGO":
            reqs = DonationRequest.objects.filter(ngo=u)
            return Response({"pending_requests": reqs.filter(status="PENDING").count(),
                             "approved_requests": reqs.filter(status="APPROVED").count(),
                             "completed_pickups": reqs.filter(status="COMPLETED").count(),
                             "meals_received": total(reqs.filter(status="COMPLETED"))})
        if u.role == "VOLUNTEER":
            p = Pickup.objects.filter(volunteer=u)
            return Response({"assigned_pickups": p.exclude(status__in=["DELIVERED", "CANCELLED"]).count(),
                             "completed_deliveries": p.filter(status="DELIVERED").count()})
        return Response({"users": User.objects.count(),
                         "donations": Donation.objects.count(),
                         "completed_pickups": DonationRequest.objects.filter(status="COMPLETED").count(),
                         "meals_rescued": total(DonationRequest.objects.filter(status="COMPLETED"))})
