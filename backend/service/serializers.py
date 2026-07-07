from rest_framework import serializers
from .models import *
from myusers.serializers import UsersSerializer
from django.conf import settings
import os
from django.db import models
from .utils import send_ticket_confirmation_email, send_ticket_status_change_email, send_ticket_assigned_email, send_ticket_reply_email, send_ticket_assignment_notification_to_assignee
from django.contrib.auth import get_user_model
from myusers.permissions import is_admin, is_support, is_technician
from datetime import datetime, timedelta
from django.utils import timezone


class TicketCreationSerializer(serializers.ModelSerializer):
    attachment = serializers.FileField(required=False, allow_null=True)
    
    class Meta:
        model = Ticket
        fields = ['title', 'description', 'category', 'attachment', 'priority']
        read_only_fields = ['user']  # Make user field read-only

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Only allow priority field for admin users
        request = self.context.get('request')
        if request and hasattr(request, 'user'):
            user = request.user
            if not is_admin(user):
                # Remove priority field for non-admin users
                self.fields.pop('priority', None)

    def validate_attachment(self, value):
        if value:
            ext = os.path.splitext(value.name)[1].lower()
            allowed_extensions = ['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx']
            if ext not in allowed_extensions:
                raise serializers.ValidationError(f'File type not allowed. Allowed types are: {", ".join(allowed_extensions)}')
        return value

    def validate_category(self, value):
        valid_categories = [choice[0] for choice in Ticket.CATEGORY_CHOICES]
        if value not in valid_categories:
            raise serializers.ValidationError(f'Invalid category. Must be one of: {", ".join(valid_categories)}')
        return value

    def validate_priority(self, value):
        valid_priorities = [choice[0] for choice in Ticket.PRIORITY_CHOICES]
        if value not in valid_priorities:
            raise serializers.ValidationError(f'Invalid priority. Must be one of: {", ".join(valid_priorities)}')
        return value

    def create(self, validated_data):
        # Get the current user from the request
        request = self.context.get('request')
        if not request or not hasattr(request, 'user'):
            raise serializers.ValidationError('User context is required')
        
        validated_data['user'] = request.user
        validated_data['status'] = 'Open'  # Set initial status
        
        # Set default priority to MEDIUM if not provided by admin
        if 'priority' not in validated_data:
            validated_data['priority'] = 'MEDIUM'
        
        # Create the ticket
        ticket = super().create(validated_data)
        
        # Send confirmation email to regular users (not staff)
        send_ticket_confirmation_email(ticket)
        
        return ticket


class TicketGetSerializer(serializers.ModelSerializer):
    user = UsersSerializer(read_only=True)
    assigned_to = UsersSerializer(read_only=True)
    attachment_url = serializers.SerializerMethodField()
    replies = serializers.SerializerMethodField()
    priority_display = serializers.SerializerMethodField()
    
    class Meta:
        model = Ticket
        fields = ['id', 'unique_id', 'title', 'description', 'user', 'assigned_to', 
                 'category', 'priority', 'priority_display', 'attachment', 'attachment_url', 'status', 
                 'created_at', 'updated_at', 'replies']
    
    def get_attachment_url(self, obj):
        if obj.attachment:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.attachment.url)
        return None
    
    def get_priority_display(self, obj):
        return obj.get_priority_display()
    
    def get_replies(self, obj):
        # Get context from the serializer
        request = self.context.get('request')
        user = request.user if request else None
        
        # Filter replies based on user role and permission
        replies_queryset = obj.replies.all()
        
        # If not admin/support/technician, filter out internal notes unless the user is the sender
        if user and not (is_admin(user) or is_support(user) or is_technician(user)):
            replies_queryset = replies_queryset.filter(
                models.Q(is_internal=False) | models.Q(sender=user)
            )
        
        return TicketReplyDetailSerializer(replies_queryset, many=True, context=self.context).data


class TicketUpdateSerializer(serializers.ModelSerializer):
    attachment = serializers.FileField(required=False, allow_null=True)
    
    class Meta:
        model = Ticket
        fields = ['status', 'assigned_to', 'category', 'priority', 'attachment']

    def validate_attachment(self, value):
        if value:
            ext = os.path.splitext(value.name)[1].lower()
            allowed_extensions = ['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx']
            if ext not in allowed_extensions:
                raise serializers.ValidationError(f'File type not allowed. Allowed types are: {", ".join(allowed_extensions)}')
        return value

    def validate_priority(self, value):
        valid_priorities = [choice[0] for choice in Ticket.PRIORITY_CHOICES]
        if value not in valid_priorities:
            raise serializers.ValidationError(f'Invalid priority. Must be one of: {", ".join(valid_priorities)}')
        return value
        
    def update(self, instance, validated_data):
        # Check if status is being updated
        if 'status' in validated_data and validated_data['status'] != instance.status:
            previous_status = instance.status
            # Update instance with all validated data
            updated_instance = super().update(instance, validated_data)
            # Send status change email
            send_ticket_status_change_email(updated_instance, previous_status)
            return updated_instance
            
        # Check if assigned_to is being updated
        if 'assigned_to' in validated_data and validated_data['assigned_to'] != instance.assigned_to:
            # Update instance with all validated data
            updated_instance = super().update(instance, validated_data)
            # Send assignment email to the ticket creator if assigned_to is not None
            if updated_instance.assigned_to:
                send_ticket_assigned_email(updated_instance)
                # Send assignment notification to the assignee
                send_ticket_assignment_notification_to_assignee(updated_instance)
            return updated_instance
        
        # Default update (no status or assignment change)
        return super().update(instance, validated_data)


class AdminTicketSerializer(serializers.ModelSerializer):
    ticket = TicketGetSerializer()
    class Meta:
        model = AdminTicket
        fields = ['id', 'ticket', 'user', 'is_current_admin']


class AdminTicketPostSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdminTicket
        fields = ['ticket', 'user']
        
    def create(self, validated_data):
        # Create the AdminTicket entry
        admin_ticket = super().create(validated_data)
        
        # Get the ticket and update its assigned_to field if needed
        ticket = validated_data.get('ticket')
        user = validated_data.get('user')
        
        # If the ticket's assigned_to is different from the user, update it
        if ticket.assigned_to != user:
            ticket.assigned_to = user
            ticket.save()
            
            # Send assignment notification email to the ticket creator
            send_ticket_assigned_email(ticket)
            
            # Send assignment notification email to the assignee
            send_ticket_assignment_notification_to_assignee(ticket)
            
        return admin_ticket


class ClientDashboardSerializer(serializers.Serializer):
    total_tickets = serializers.IntegerField()
    tickets_done = serializers.IntegerField()
    # recent_events = serializers.Li

# class NotificationSerializer(serializers.Serializer):
#     tickets_queryset = serializers.


class TicketReplyCreateSerializer(serializers.ModelSerializer):
    attachment = serializers.FileField(required=False, allow_null=True)
    
    class Meta:
        model = TicketReply
        fields = ['message', 'attachment', 'is_internal']
    
    def validate_attachment(self, value):
        if value:
            ext = os.path.splitext(value.name)[1].lower()
            allowed_extensions = ['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx']
            if ext not in allowed_extensions:
                raise serializers.ValidationError(f'File type not allowed. Allowed types are: {", ".join(allowed_extensions)}')
        return value
    
    def create(self, validated_data):
        # Get the current user from the request
        request = self.context.get('request')
        if not request or not hasattr(request, 'user'):
            raise serializers.ValidationError('User context is required')
        
        ticket_id = self.context.get('ticket_id')
        if not ticket_id:
            raise serializers.ValidationError('Ticket ID is required')
        
        try:
            ticket = Ticket.objects.get(id=ticket_id)
        except Ticket.DoesNotExist:
            raise serializers.ValidationError('Ticket not found')
        
        validated_data['ticket'] = ticket
        validated_data['sender'] = request.user
        
        # Create the reply
        reply = super().create(validated_data)
        
        # Send email notification (only for non-internal replies from staff to users)
        send_ticket_reply_email(reply)
        
        return reply


class TicketReplyDetailSerializer(serializers.ModelSerializer):
    sender = UsersSerializer(read_only=True)
    attachment_url = serializers.SerializerMethodField()
    
    class Meta:
        model = TicketReply
        fields = ['id', 'unique_id', 'sender', 'message', 'attachment', 
                 'attachment_url', 'created_at', 'is_internal', 'is_read']
    
    def get_attachment_url(self, obj):
        if obj.attachment:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.attachment.url)
        return None


class TicketReminderSerializer(serializers.ModelSerializer):
    scheduled_time = serializers.DateTimeField(read_only=True)
    ticket_title = serializers.SerializerMethodField()
    reminder_type_display = serializers.SerializerMethodField()
    
    class Meta:
        model = TicketReminder
        fields = ['id', 'unique_id', 'ticket', 'ticket_title', 'user', 'reminder_type', 
                  'reminder_type_display', 'created_at', 'scheduled_time', 'sent']
    
    def get_ticket_title(self, obj):
        return obj.ticket.title
    
    def get_reminder_type_display(self, obj):
        return obj.get_reminder_type_display()
    
    def create(self, validated_data):
        # Calculate the scheduled time based on the reminder type
        reminder_type = validated_data.get('reminder_type')
        now = timezone.now()
        
        # Set the delay based on reminder type
        if reminder_type == 'TEST':
            delay = timedelta(minutes=5)  # 5 minutes for testing
        elif reminder_type == '1_HOUR':
            delay = timedelta(hours=1)
        elif reminder_type == '1_DAY':
            delay = timedelta(days=1)
        elif reminder_type == '1_WEEK':
            delay = timedelta(weeks=1)
        elif reminder_type == '2_WEEKS':
            delay = timedelta(weeks=2)
        else:
            delay = timedelta(days=1)  # Default to 1 day
        
        # Calculate scheduled time
        scheduled_time = now + delay
        
        # Add the scheduled time to validated data
        validated_data['scheduled_time'] = scheduled_time
        
        # Create and return the reminder
        return super().create(validated_data)


class StandaloneDocumentSerializer(serializers.ModelSerializer):
    """Serializer for creating a standalone document"""
    file = serializers.FileField()
    user_details = serializers.SerializerMethodField(read_only=True)
    
    class Meta:
        model = StandaloneDocument
        fields = ['id', 'unique_id', 'title', 'user', 'file', 'created_at', 'updated_at', 'notes', 'user_details']
        read_only_fields = ['user', 'created_at', 'updated_at', 'unique_id']
    
    def validate_file(self, value):
        if value:
            ext = os.path.splitext(value.name)[1].lower()
            allowed_extensions = ['.pdf', '.png', '.jpg', '.jpeg', '.doc', '.docx']
            if ext not in allowed_extensions:
                raise serializers.ValidationError(f'File type not allowed. Allowed types are: {", ".join(allowed_extensions)}')
            
            # Check file size (5MB limit)
            if value.size > 5 * 1024 * 1024:
                raise serializers.ValidationError('File size cannot exceed 5MB')
        return value
    
    def create(self, validated_data):
        # Get the current user from the request
        request = self.context.get('request')
        if not request or not hasattr(request, 'user'):
            raise serializers.ValidationError('User context is required')
        
        validated_data['user'] = request.user
        
        # Extract filename as title if not provided
        if 'title' not in validated_data or not validated_data['title']:
            filename = os.path.splitext(validated_data['file'].name)[0]
            validated_data['title'] = filename
        
        # Create and return the document
        return super().create(validated_data)
    
    def get_user_details(self, obj):
        """Return details about the user who uploaded the document"""
        return {
            'id': obj.user.user_id,
            'first_name': obj.user.first_name,
            'last_name': obj.user.last_name,
            'email': obj.user.email,
            'department': getattr(obj.user, 'department', None)
        }


class OrganizationSerializer(serializers.ModelSerializer):
    
    class Meta:
        model = Organization
        fields = ['id', 'unique_id', 'name', 'phone', 'website', 'city', 'created_at', 'updated_at']
        read_only_fields = ['id', 'unique_id', 'created_at', 'updated_at']

    def create(self, validated_data):
        organization = Organization.objects.create(**validated_data)
        return organization

# Contact Serializer
class ContactSerializer(serializers.ModelSerializer):
    organization = OrganizationSerializer(read_only=True)
    organization_id = serializers.PrimaryKeyRelatedField(queryset=Organization.objects.all(), source='organization', write_only=True)

    class Meta:
        model = Contact
        fields = [
            'id', 'unique_id', 'first_name', 'last_name', 'phone', 'email',
            'organization', 'organization_id', 'social_links', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'unique_id', 'created_at', 'updated_at', 'organization']


# Calendar Event Serializers
class CalendarEventCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating calendar events"""
    
    class Meta:
        model = CalendarEvent
        fields = [
            'title', 'description', 'start_datetime', 'end_datetime', 
            'location', 'attendees', 'is_all_day', 
            'event_type', 'priority'
        ]
        read_only_fields = ['created_by']
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Set the queryset for attendees to all users (could be filtered later based on permissions)
        from django.contrib.auth import get_user_model
        User = get_user_model()
        self.fields['attendees'].queryset = User.objects.filter(is_active=True)
    
    def to_internal_value(self, data):
        """Handle FormData with multiple attendee values"""
        # Handle FormData case where attendees come as multiple entries
        if hasattr(data, 'getlist'):
            # This is FormData - get all attendee values as a list
            attendees_list = data.getlist('attendees')
            # Create a mutable copy of the data
            mutable_data = data.copy()
            mutable_data.setlist('attendees', attendees_list)
            data = mutable_data
        elif isinstance(data, dict) and 'attendees' in data:
            # Handle case where attendees is a single string (shouldn't happen with FormData but just in case)
            if isinstance(data['attendees'], str):
                data['attendees'] = [data['attendees']]
        
        return super().to_internal_value(data)
    
    def validate(self, data):
        """Validate that end_datetime is after start_datetime"""
        if data.get('end_datetime') and data.get('start_datetime'):
            if data['end_datetime'] <= data['start_datetime']:
                raise serializers.ValidationError('End date/time must be after start date/time.')
        return data
    
    def create(self, validated_data):
        # Get the current user from the request
        request = self.context.get('request')
        if not request or not hasattr(request, 'user'):
            raise serializers.ValidationError('User context is required')
        
        # Extract attendees for many-to-many relationship
        attendees = validated_data.pop('attendees', [])
        
        # Set the created_by field
        validated_data['created_by'] = request.user
        
        # Create the event
        event = super().create(validated_data)
        
        # Set attendees
        if attendees:
            event.attendees.set(attendees)
        
        # Send notification emails (will be implemented in utils.py)
        from .utils import send_event_created_notification
        send_event_created_notification(event)
        
        return event


class CalendarEventDetailSerializer(serializers.ModelSerializer):
    """Serializer for retrieving full event details"""
    created_by = UsersSerializer(read_only=True)
    attendees = UsersSerializer(many=True, read_only=True)
    event_type_display = serializers.SerializerMethodField()
    priority_display = serializers.SerializerMethodField()
    duration_minutes = serializers.ReadOnlyField()
    reminders = serializers.SerializerMethodField()
    
    class Meta:
        model = CalendarEvent
        fields = [
            'id', 'unique_id', 'title', 'description', 'created_by',
            'start_datetime', 'end_datetime', 'location', 'attendees',
            'is_all_day', 'event_type', 'event_type_display', 
            'priority', 'priority_display', 'duration_minutes', 
            'created_at', 'updated_at', 'reminders'
        ]
    
    def get_event_type_display(self, obj):
        return obj.get_event_type_display()
    
    def get_priority_display(self, obj):
        return obj.get_priority_display()
    
    def get_reminders(self, obj):
        # Get context from the serializer
        request = self.context.get('request')
        user = request.user if request else None
        
        if user:
            # Get reminders for the current user
            user_reminders = obj.reminders.filter(user=user, sent=False)
            return EventReminderSerializer(user_reminders, many=True, context=self.context).data
        return []


class CalendarEventListSerializer(serializers.ModelSerializer):
    """Serializer for listing events (lighter payload)"""
    created_by = serializers.StringRelatedField(read_only=True)
    attendee_count = serializers.SerializerMethodField()
    event_type_display = serializers.SerializerMethodField()
    priority_display = serializers.SerializerMethodField()
    
    class Meta:
        model = CalendarEvent
        fields = [
            'id', 'unique_id', 'title', 'start_datetime', 'end_datetime',
            'location', 'created_by', 'attendee_count', 'is_all_day',
            'event_type', 'event_type_display', 'priority', 'priority_display'
        ]
    
    def get_attendee_count(self, obj):
        return obj.attendees.count()
    
    def get_event_type_display(self, obj):
        return obj.get_event_type_display()
    
    def get_priority_display(self, obj):
        return obj.get_priority_display()


class CalendarEventUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating calendar events"""
    
    class Meta:
        model = CalendarEvent
        fields = [
            'title', 'description', 'start_datetime', 'end_datetime',
            'location', 'attendees', 'is_all_day',
            'event_type', 'priority'
        ]
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Set the queryset for attendees
        from django.contrib.auth import get_user_model
        User = get_user_model()
        self.fields['attendees'].queryset = User.objects.filter(is_active=True)
    
    def validate(self, data):
        """Validate that end_datetime is after start_datetime"""
        start_datetime = data.get('start_datetime', self.instance.start_datetime if self.instance else None)
        end_datetime = data.get('end_datetime', self.instance.end_datetime if self.instance else None)
        
        if end_datetime and start_datetime:
            if end_datetime <= start_datetime:
                raise serializers.ValidationError('End date/time must be after start date/time.')
        return data
    
    def update(self, instance, validated_data):
        # Extract attendees for many-to-many relationship
        attendees = validated_data.pop('attendees', None)
        
        # Update the event
        updated_event = super().update(instance, validated_data)
        
        # Update attendees if provided
        if attendees is not None:
            updated_event.attendees.set(attendees)
        
        # Send notification emails about the update
        from .utils import send_event_updated_notification
        send_event_updated_notification(updated_event, validated_data)
        
        return updated_event


class EventReminderSerializer(serializers.ModelSerializer):
    scheduled_time = serializers.DateTimeField(read_only=True)
    event_title = serializers.SerializerMethodField()
    reminder_type_display = serializers.SerializerMethodField()
    
    class Meta:
        model = EventReminder
        fields = ['id', 'unique_id', 'event', 'event_title', 'user', 'reminder_type', 
                  'reminder_type_display', 'created_at', 'scheduled_time', 'sent']
    
    def get_event_title(self, obj):
        return obj.event.title
    
    def get_reminder_type_display(self, obj):
        return obj.get_reminder_type_display()
    
    def create(self, validated_data):
        # Calculate the scheduled time based on the reminder type and event start time
        reminder_type = validated_data.get('reminder_type')
        event = validated_data.get('event')
        event_start_time = event.start_datetime
        
        # Set the delay based on reminder type
        if reminder_type == 'TEST':
            delay = timedelta(minutes=5)  # 5 minutes for testing
            scheduled_time = timezone.now() + delay  # Use current time for testing
        elif reminder_type == '15_MIN':
            delay = timedelta(minutes=15)
            scheduled_time = event_start_time - delay
        elif reminder_type == '30_MIN':
            delay = timedelta(minutes=30)
            scheduled_time = event_start_time - delay
        elif reminder_type == '1_HOUR':
            delay = timedelta(hours=1)
            scheduled_time = event_start_time - delay
        elif reminder_type == '2_HOURS':
            delay = timedelta(hours=2)
            scheduled_time = event_start_time - delay
        elif reminder_type == '1_DAY':
            delay = timedelta(days=1)
            scheduled_time = event_start_time - delay
        elif reminder_type == '1_WEEK':
            delay = timedelta(weeks=1)
            scheduled_time = event_start_time - delay
        else:
            delay = timedelta(hours=1)  # Default to 1 hour before
            scheduled_time = event_start_time - delay
        
        # Add the scheduled time to validated data
        validated_data['scheduled_time'] = scheduled_time
        
        # Create and return the reminder
        return super().create(validated_data)


class EventReminderCreateSerializer(serializers.ModelSerializer):
    """Simplified serializer for creating event reminders"""
    
    class Meta:
        model = EventReminder
        fields = ['event', 'user', 'reminder_type']
    
    def create(self, validated_data):
        # Check if a reminder of this type already exists for this event/user
        existing_reminder = EventReminder.objects.filter(
            event=validated_data['event'],
            user=validated_data['user'],
            reminder_type=validated_data['reminder_type'],
            sent=False
        ).first()
        
        if existing_reminder:
            raise serializers.ValidationError(
                f'A {existing_reminder.get_reminder_type_display()} reminder already exists for this event.'
            )
        
        return super().create(validated_data)