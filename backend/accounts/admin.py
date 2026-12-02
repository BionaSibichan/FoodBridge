from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Organization, User


@admin.register(User)
class FoodBridgeUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (("FoodBridge", {"fields": ("role", "phone")}),)
    list_display = ("username", "email", "role", "is_active")


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ("name", "organization_type", "user", "verification_status")
    list_filter = ("verification_status",)
    actions = ["verify"]

    @admin.action(description="Mark selected organizations as VERIFIED")
    def verify(self, request, queryset):
        queryset.update(verification_status="VERIFIED")
