from django.contrib.auth.models import Group
from rest_framework.permissions import BasePermission
from myusers.permissions import is_admin, is_support, is_technician

def is_admin(user):
    return user.groups.filter(name='admin').exists()

class CanAssignTickets(BasePermission):
    """
    Custom permission to allow admin, support, and technician users to assign tickets.
    Also allows reassignment if the user is currently assigned to the ticket.
    """
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Allow if user is admin, support, or technician
        return (is_admin(request.user) or 
                is_support(request.user) or 
                is_technician(request.user))
    
    def has_object_permission(self, request, view, obj):
        # Allow if user is admin, support, or technician
        if (is_admin(request.user) or 
            is_support(request.user) or 
            is_technician(request.user)):
            return True
        
        # Also allow if user is currently assigned to the ticket
        return obj.assigned_to == request.user