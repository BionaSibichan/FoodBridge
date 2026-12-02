from rest_framework.permissions import BasePermission


def has_role(*roles):
    """Permission factory: has_role("DONOR")() -> permission instance."""
    class RolePermission(BasePermission):
        def has_permission(self, request, view):
            u = request.user
            return bool(u and u.is_authenticated and u.role in roles)
    return RolePermission


def is_verified(user):
    org = getattr(user, "organization", None)
    return bool(org and org.verification_status == "VERIFIED")
