from django.shortcuts import get_object_or_404
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import Organization, User
from .permissions import has_role
from .serializers import OrganizationSerializer, RegisterSerializer, UserSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class LogoutView(APIView):
    def post(self, request):
        try:
            RefreshToken(request.data.get("refresh")).blacklist()
        except Exception:
            return Response({"detail": "Invalid token."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(status=status.HTTP_204_NO_CONTENT)


class VolunteerListView(APIView):
    permission_classes = [has_role("NGO", "ADMIN")]

    def get(self, request):
        qs = User.objects.filter(role="VOLUNTEER", is_active=True).values("id", "username")
        return Response(list(qs))


class OrganizationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrganizationSerializer
    queryset = Organization.objects.all().order_by("name")

    @action(detail=True, methods=["post"], permission_classes=[has_role("ADMIN")])
    def verify(self, request, pk=None):
        org = get_object_or_404(Organization, pk=pk)
        new = request.data.get("status", "VERIFIED")
        if new not in ("VERIFIED", "REJECTED", "PENDING"):
            return Response({"detail": "Invalid status."}, status=400)
        org.verification_status = new
        org.save()
        return Response(OrganizationSerializer(org).data)

class AdminUserListView(APIView):
    permission_classes = [has_role("ADMIN")]

    def get(self, request):
        users = User.objects.all().order_by("-date_joined")
        serializer = UserSerializer(users, many=True)
        return Response(serializer.data)