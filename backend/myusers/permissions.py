from rest_framework.permissions import BasePermission

def is_support(user):
    return user.groups.filter(name='support').exists()

def is_technician(user):
    return user.groups.filter(name='technician').exists()

def is_admin(user):
    return user.groups.filter(name='admin').exists()

class IsStaffUser(BasePermission):
    """
    Custom permission to only allow admin, support, and technician users to access the view.
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        return (is_admin(request.user) or 
                is_support(request.user) or 
                is_technician(request.user)) 