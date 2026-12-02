from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter

from accounts.views import OrganizationViewSet
from donations.request_views import DonationRequestViewSet
from donations.views import CategoryViewSet, DonationViewSet, StatsView
from pickups.views import PickupViewSet

router = DefaultRouter()
router.register("organizations", OrganizationViewSet, basename="organization")
router.register("categories", CategoryViewSet, basename="category")
router.register("donations", DonationViewSet, basename="donation")
router.register("requests", DonationRequestViewSet, basename="request")
router.register("pickups", PickupViewSet, basename="pickup")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/stats/", StatsView.as_view()),
    path("api/", include(router.urls)),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
