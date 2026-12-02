
from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import (
    LogoutView,
    ProfileView,
    RegisterView,
    VolunteerListView,
    AdminUserListView,
)

urlpatterns = [
    path("register/", RegisterView.as_view()),
    path("login/", TokenObtainPairView.as_view()),
    path("token/refresh/", TokenRefreshView.as_view()),
    path("profile/", ProfileView.as_view()),
    path("logout/", LogoutView.as_view()),
    path("volunteers/", VolunteerListView.as_view()),
    path("admin/users/", AdminUserListView.as_view()),
]