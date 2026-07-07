from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import *
router = DefaultRouter()
router.register('client-ticket', ClientTickets, basename='client')
router.register('organization', OrganizationViewSet, basename='organization')
router.register('contact', ContactViewSet, basename='contact')
# Calendar Event Routes
router.register('calendar-events', CalendarEventViewSet, basename='calendar-events')
# Event reminders are handled by EventReminderView, not a ViewSet

urlpatterns = [
    path('assign-ticket', AdminTicketAssignView.as_view()),
    path('admin-ticket/<int:id>', AdminTicketAssignView.as_view()),
    path('list-admin-tickets', AdminTicketsView.as_view()),
    path('client-dashboard', ClientDashboardView.as_view()),
    path('ticket/<int:pk>/update', TicketUpdateView.as_view(), name='ticket-update'),
    path('ticket/<int:ticket_id>/attachment', TicketAttachmentView.as_view(), name='ticket-attachment'),
    path('ticket/<int:ticket_id>/replies', TicketReplyView.as_view(), name='ticket-replies'),
    path('reply/<int:reply_id>/attachment', TicketReplyAttachmentView.as_view(), name='reply-attachment'),
    # Ticket reminder URLs
    path('ticket/<int:ticket_id>/reminders', TicketReminderView.as_view(), name='ticket-reminders'),
    path('reminders', TicketReminderView.as_view(), name='all-reminders'),
    path('reminder/<int:reminder_id>/delete', TicketReminderView.as_view(), name='delete-reminder'),
    
    # Standalone Document URLs
    path('documents', StandaloneDocumentView.as_view(), name='documents'),
    path('documents/<int:document_id>', StandaloneDocumentDetailView.as_view(), name='document-detail'),
    path('documents/<int:document_id>/file', StandaloneDocumentFileView.as_view(), name='document-file'),
    
    # Calendar Event URLs
    path('events/<int:event_id>/attachment', EventAttachmentView.as_view(), name='event-attachment'),
    
    # Organization User Assignment
    path('assign-organization', UserOrganizationView.as_view(), name='assign-organization'),

    # Event reminder URLs
    path('events/<int:event_id>/reminders/', EventReminderView.as_view(), name='event-reminders'),
    path('event-reminders/', EventReminderView.as_view(), name='event-reminders-list'),
    path('event-reminders/<int:reminder_id>/', EventReminderView.as_view(), name='event-reminder-detail'),
]

urlpatterns+=router.urls