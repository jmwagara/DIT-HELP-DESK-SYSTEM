from django.db import models
from django.conf import settings
from uuid import uuid4
from django.core.validators import FileExtensionValidator
import os
# Create your models here.

class Ticket(models.Model):
    STATUS_CHOICES = [
        ('Open', 'Open'),
        ('Closed', 'Closed'),
        ('In Progress', 'In Progress'),
    ]

    CATEGORY_CHOICES = [
        ('TECH', 'Technical'),
        ('HR', 'Human Resources'),
        ('FIN', 'Finance'),
        ('GEN', 'General'),
        ('OTH', 'Other'),
    ]

    PRIORITY_CHOICES = [
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
    ]

    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    title = models.CharField(max_length=100)
    description = models.TextField()
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='created_tickets')
    assigned_to = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_tickets')
    category = models.CharField(max_length=10, choices=CATEGORY_CHOICES, default='GEN')
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='MEDIUM')
    attachment = models.FileField(
        upload_to='uploads/tickets/%Y/%m/%d/',
        validators=[FileExtensionValidator(allowed_extensions=['pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'])],
        null=True,
        blank=True
    )
    status = models.CharField(default='Open', max_length=20, choices=STATUS_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.status}"

    def delete(self, *args, **kwargs):
        # Delete the file when the ticket is deleted
        if self.attachment:
            if os.path.isfile(self.attachment.path):
                os.remove(self.attachment.path)
        super().delete(*args, **kwargs)


class AdminTicket(models.Model):
    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    is_current_admin = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)


class TicketActivity(models.Model):
    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    notes = models.TextField(blank=True, null=True)
    message = models.TextField(blank=True, null=True)
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    is_active = models.BooleanField(default=True)


class TicketReply(models.Model):
    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name='replies')
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_replies')
    message = models.TextField()
    attachment = models.FileField(
        upload_to='uploads/replies/%Y/%m/%d/',
        validators=[FileExtensionValidator(allowed_extensions=['pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'])],
        null=True,
        blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    is_internal = models.BooleanField(default=False)  # True for internal notes, False for customer replies
    is_read = models.BooleanField(default=False)  # To track if the reply has been read
    
    class Meta:
        ordering = ['created_at']
    
    def __str__(self):
        return f"Reply to Ticket #{self.ticket.id} by {self.sender}"
    
    def delete(self, *args, **kwargs):
        # Delete the attachment file when the reply is deleted
        if self.attachment:
            if os.path.isfile(self.attachment.path):
                os.remove(self.attachment.path)
        super().delete(*args, **kwargs)

class TicketReminder(models.Model):
    REMINDER_CHOICES = [
        ('TEST', '5 Minutes (Test)'),
        ('1_HOUR', '1 Hour'),
        ('1_DAY', '1 Day'),
        ('1_WEEK', '1 Week'),
        ('2_WEEKS', '2 Weeks'),
    ]

    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name='reminders')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='ticket_reminders')
    reminder_type = models.CharField(max_length=20, choices=REMINDER_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    scheduled_time = models.DateTimeField()  # When the reminder should be sent
    sent = models.BooleanField(default=False)  # To track if the reminder has been sent
    
    class Meta:
        ordering = ['scheduled_time']
    
    def __str__(self):
        return f"Reminder for Ticket #{self.ticket.id} - {self.get_reminder_type_display()}"

class StandaloneDocument(models.Model):
    """Model for documents that are not tied to tickets but uploaded directly"""
    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    title = models.CharField(max_length=100, default="Untitled Document")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='uploaded_documents')
    file = models.FileField(
        upload_to='uploads/documents/%Y/%m/%d/',
        validators=[FileExtensionValidator(allowed_extensions=['pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'])],
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    notes = models.TextField(blank=True, null=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.title} - {self.user}"
    
    def delete(self, *args, **kwargs):
        # Delete the file when the document is deleted
        if self.file:
            if os.path.isfile(self.file.path):
                os.remove(self.file.path)
        super().delete(*args, **kwargs)

class Organization(models.Model):
    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    website = models.CharField(max_length=100, blank=True, null=True)
    city = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name

# Contact model for storing contact information separately from users
class Contact(models.Model):
    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    email = models.EmailField(max_length=100)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, related_name='contacts')
    social_links = models.JSONField(blank=True, null=True, help_text='Dictionary of social media links')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['first_name', 'last_name']

    def __str__(self):
        return f"{self.first_name} {self.last_name}"


class CalendarEvent(models.Model):
    
    EVENT_TYPE_CHOICES = [
        ('MEETING', 'Meeting'),
        ('DEADLINE', 'Deadline'),
        ('CALL', 'Call'),
        ('TRAINING', 'Training'),
        ('MAINTENANCE', 'Maintenance'),
        ('REVIEW', 'Review'),
        ('OTHER', 'Other'),
    ]
    
    PRIORITY_CHOICES = [
        ('LOW', 'Low'),
        ('MEDIUM', 'Medium'),
        ('HIGH', 'High'),
        ('URGENT', 'Urgent'),
    ]

    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='created_events')
    start_datetime = models.DateTimeField()
    end_datetime = models.DateTimeField()
    location = models.CharField(max_length=200, blank=True, null=True)
    attendees = models.ManyToManyField(settings.AUTH_USER_MODEL, blank=True, related_name='event_attendees')
    attachment = models.FileField(
        upload_to='uploads/events/%Y/%m/%d/',
        validators=[FileExtensionValidator(allowed_extensions=['pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'])],
        null=True,
        blank=True
    )
    is_all_day = models.BooleanField(default=False)
    event_type = models.CharField(max_length=20, choices=EVENT_TYPE_CHOICES, default='MEETING')
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='MEDIUM')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['start_datetime']
        verbose_name = 'Calendar Event'
        verbose_name_plural = 'Calendar Events'

    def __str__(self):
        return f"{self.title} - {self.start_datetime.strftime('%Y-%m-%d %H:%M')}"

    def delete(self, *args, **kwargs):
        # Delete the attachment file when the event is deleted
        if self.attachment:
            if os.path.isfile(self.attachment.path):
                os.remove(self.attachment.path)
        super().delete(*args, **kwargs)

    @property
    def duration_minutes(self):
        """Calculate event duration in minutes"""
        if self.end_datetime and self.start_datetime:
            delta = self.end_datetime - self.start_datetime
            return int(delta.total_seconds() / 60)
        return 0

    def clean(self):
        """Validate that end_datetime is after start_datetime"""
        from django.core.exceptions import ValidationError
        if self.end_datetime and self.start_datetime:
            if self.end_datetime <= self.start_datetime:
                raise ValidationError('End date/time must be after start date/time.')


class EventReminder(models.Model):
    """Model for event reminders following the same pattern as TicketReminder"""
    
    REMINDER_CHOICES = [
        ('15_MIN', '15 Minutes Before'),
        ('30_MIN', '30 Minutes Before'),
        ('1_HOUR', '1 Hour Before'),
        ('2_HOURS', '2 Hours Before'),
        ('1_DAY', '1 Day Before'),
        ('1_WEEK', '1 Week Before'),
        ('TEST', '5 Minutes (Test)'),
    ]

    id = models.AutoField(primary_key=True, editable=False)
    unique_id = models.UUIDField(default=uuid4, unique=True)
    event = models.ForeignKey(CalendarEvent, on_delete=models.CASCADE, related_name='reminders')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='event_reminders')
    reminder_type = models.CharField(max_length=20, choices=REMINDER_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    scheduled_time = models.DateTimeField()  # When the reminder should be sent
    sent = models.BooleanField(default=False)  # To track if the reminder has been sent
    
    class Meta:
        ordering = ['scheduled_time']
        verbose_name = 'Event Reminder'
        verbose_name_plural = 'Event Reminders'
        # Prevent duplicate reminders for same event/user/type
        unique_together = ['event', 'user', 'reminder_type']
    
    def __str__(self):
        return f"Reminder for Event #{self.event.id} - {self.get_reminder_type_display()}"

    def save(self, *args, **kwargs):
        """Calculate scheduled_time based on reminder_type and event start_datetime"""
        if not self.scheduled_time:
            from datetime import timedelta
            from django.utils import timezone
            
            # Calculate delay based on reminder type
            delay_mapping = {
                'TEST': timedelta(minutes=5),
                '15_MIN': timedelta(minutes=15),
                '30_MIN': timedelta(minutes=30),
                '1_HOUR': timedelta(hours=1),
                '2_HOURS': timedelta(hours=2),
                '1_DAY': timedelta(days=1),
                '1_WEEK': timedelta(weeks=1),
            }
            
            delay = delay_mapping.get(self.reminder_type, timedelta(hours=1))
            self.scheduled_time = self.event.start_datetime - delay
        
        super().save(*args, **kwargs)
