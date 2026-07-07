from service.models import AdminTicket, Ticket, TicketActivity
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils.html import strip_tags
from django.conf import settings


def get_ticket_related_details(ticket):
    ticket_queryset = Ticket.objects.filter(unique_id = ticket).first()
    admins_ticket = AdminTicket.objects.filter(ticket = ticket_queryset)
    current_admin_for_ticket = AdminTicket.objects.filter(ticket = ticket_queryset,is_current_admin = True).first()
    ticket_messages = TicketActivity.objects.filter(ticket = ticket_queryset, is_active = True).values('message')
    data = {
        "ticket":ticket_queryset,
        "previous_admins": admins_ticket,
        "current_admin" : current_admin_for_ticket,
        "messages": ticket_messages
    }
    return data

def get_notfications(self, user):
    tickets_queryset = Ticket.objects.filter(user = 2, is_active = True).order_by('-updated_at')
    ticket_details = list(map(lambda query: get_ticket_related_details(query.unique_id), tickets_queryset))
    data = {
        "tickets_queryset":tickets_queryset,
        "ticket_details": ticket_details
    }

def send_ticket_confirmation_email(ticket):
    """
    Send a confirmation email to the user who created the ticket.
    Only sends to regular users, not admins/support/technicians.
    """
    user = ticket.user
    
    try:
        # Import permissions functions
        from myusers.permissions import is_admin, is_support, is_technician
        
        # Only send confirmation emails to regular users, not staff
        if is_admin(user) or is_support(user) or is_technician(user):
            return False
    except ImportError:
        # If we can't import the permission functions, use a fallback check
        # Don't send emails to staff users
        if user.is_staff:
            return False
    
    # Prepare category display
    category_display = get_category_display(ticket.category)
    
    # Prepare status display
    status_display = get_status_display(ticket.status)
    
    context = {
        'user': user,
        'ticket': ticket,
        'category_display': category_display,
        'status_display': status_display
    }
    
    # Render HTML and text versions of the email
    html_content = render_to_string('email/ticket_created.html', context)
    text_content = render_to_string('email/ticket_created.txt', context)
    
    # Create the email
    subject = f"Ticket #{ticket.id} Confirmation - {ticket.title}"
    from_email = settings.DEFAULT_FROM_EMAIL
    to_email = user.email
    
    # Send the email with both HTML and text alternatives
    email = EmailMultiAlternatives(
        subject,
        text_content,
        from_email,
        [to_email]
    )
    email.attach_alternative(html_content, "text/html")
    
    try:
        email.send()
        print(f"Sent ticket confirmation email for ticket #{ticket.id} to {user.email}")
        return True
    except Exception as e:
        print(f"Failed to send ticket confirmation email: {str(e)}")
        return False

def get_category_display(category):
    """Helper function to get display name for ticket category"""
    category_display = "Other"
    if category == 'TECH':
        category_display = "Technical"
    elif category == 'HR':
        category_display = "Human Resources"
    elif category == 'FIN':
        category_display = "Finance"
    elif category == 'GEN':
        category_display = "General"
    return category_display

def get_status_display(status):
    """Helper function to get display name for ticket status"""
    status_display = "In Progress"
    
    if status == 'Open':
        status_display = "Open"
    elif status == 'Closed':
        status_display = "Closed"
    elif status == 'In Progress':
        status_display = "In Progress"
    return status_display

def send_ticket_status_change_email(ticket, previous_status):
    """
    Send an email notification when a ticket's status changes.
    
    Args:
        ticket: The ticket instance with the updated status
        previous_status: The previous status value before the change
    """
    user = ticket.user
    
    # Only send to regular users, not staff
    try:
        from myusers.permissions import is_admin, is_support, is_technician
        if is_admin(user) or is_support(user) or is_technician(user):
            return False
    except ImportError:
        if user.is_staff:
            return False
    
    # Get display values
    category_display = get_category_display(ticket.category)
    previous_status_display = get_status_display(previous_status)
    new_status_display = get_status_display(ticket.status)

    
    context = {
        'user': user,
        'ticket': ticket,
        'category_display': category_display,
        'previous_status_display': previous_status_display,
        'new_status_display': new_status_display
    }
    
    # Render HTML and text versions of the email
    html_content = render_to_string('email/ticket_status_change.html', context)
    text_content = render_to_string('email/ticket_status_change.txt', context)
    
    # Create the email
    subject = f"Ticket #{ticket.id} Status Updated - {ticket.title}"
    from_email = settings.DEFAULT_FROM_EMAIL
    to_email = user.email
    
    # Send the email with both HTML and text alternatives
    email = EmailMultiAlternatives(
        subject,
        text_content,
        from_email,
        [to_email]
    )
    email.attach_alternative(html_content, "text/html")
    
    try:
        email.send()
        print(f"Sent ticket status change email for ticket #{ticket.id} to {user.email}")
        return True
    except Exception as e:
        print(f"Failed to send ticket status change email: {str(e)}")
        return False

def send_ticket_assigned_email(ticket):
    """
    Send an email notification when a ticket is assigned to a staff member.
    
    Args:
        ticket: The ticket instance with the assigned_to field set
    """
    user = ticket.user
    assigned_to = ticket.assigned_to
    
    if not assigned_to:
        return False
    
    # Only send to regular users, not staff
    try:
        from myusers.permissions import is_admin, is_support, is_technician
        if is_admin(user) or is_support(user) or is_technician(user):
            return False
    except ImportError:
        if user.is_staff:
            return False
    
    # Get display values
    category_display = get_category_display(ticket.category)
    status_display = get_status_display(ticket.status)
    
    context = {
        'user': user,
        'ticket': ticket,
        'assigned_to': assigned_to,
        'category_display': category_display,
        'status_display': status_display
    }
    
    # Render HTML and text versions of the email
    html_content = render_to_string('email/ticket_assigned.html', context)
    text_content = render_to_string('email/ticket_assigned.txt', context)
    
    # Create the email
    subject = f"Ticket #{ticket.id} Assigned - {ticket.title}"
    from_email = settings.DEFAULT_FROM_EMAIL
    to_email = user.email
    
    # Send the email with both HTML and text alternatives
    email = EmailMultiAlternatives(
        subject,
        text_content,
        from_email,
        [to_email]
    )
    email.attach_alternative(html_content, "text/html")
    
    try:
        email.send()
        print(f"Sent ticket assignment email for ticket #{ticket.id} to {user.email}")
        return True
    except Exception as e:
        print(f"Failed to send ticket assignment email: {str(e)}")
        return False

def send_ticket_assignment_notification_to_assignee(ticket):
    """
    Send an email notification to the staff member when they are assigned a ticket.
    
    Args:
        ticket: The ticket instance with the assigned_to field set
    """
    assigned_to = ticket.assigned_to
    
    if not assigned_to:
        return False
    
    # Get display values
    category_display = get_category_display(ticket.category)
    status_display = get_status_display(ticket.status)
    
    context = {
        'user': assigned_to,  # The assignee is now the recipient
        'ticket': ticket,
        'category_display': category_display,
        'status_display': status_display
    }
    
    # Render HTML and text versions of the email
    html_content = render_to_string('email/ticket_assigned_to_staff.html', context)
    text_content = render_to_string('email/ticket_assigned_to_staff.txt', context)
    
    # Create the email
    subject = f"New Ticket Assignment #{ticket.id} - {ticket.title}"
    from_email = settings.DEFAULT_FROM_EMAIL
    to_email = assigned_to.email
    
    # Send the email with both HTML and text alternatives
    email = EmailMultiAlternatives(
        subject,
        text_content,
        from_email,
        [to_email]
    )
    email.attach_alternative(html_content, "text/html")
    
    try:
        email.send()
        print(f"Sent ticket assignment notification to staff member {assigned_to.email} for ticket #{ticket.id}")
        return True
    except Exception as e:
        print(f"Failed to send ticket assignment notification to staff: {str(e)}")
        return False

def send_ticket_reply_email(reply):
    """
    Send an email notification when a new reply is added to a ticket.
    Only sends when staff replies to a user's ticket (not for internal notes).
    
    Args:
        reply: The TicketReply instance
    """
    ticket = reply.ticket
    user = ticket.user
    sender = reply.sender
    
    # Don't send for internal notes
    if reply.is_internal:
        return False
    
    # Only send when support staff (not the ticket owner) replies
    if sender == user:
        return False
    
    # Only send to regular users, not staff
    try:
        from myusers.permissions import is_admin, is_support, is_technician
        if is_admin(user) or is_support(user) or is_technician(user):
            return False
    except ImportError:
        if user.is_staff:
            return False
    
    # Get display values
    category_display = get_category_display(ticket.category)
    status_display = get_status_display(ticket.status)
    
    context = {
        'user': user,
        'ticket': ticket,
        'reply': reply,
        'category_display': category_display,
        'status_display': status_display
    }
    
    # Render HTML and text versions of the email
    html_content = render_to_string('email/ticket_reply.html', context)
    text_content = render_to_string('email/ticket_reply.txt', context)
    
    # Create the email
    subject = f"New Reply to Ticket #{ticket.id} - {ticket.title}"
    from_email = settings.DEFAULT_FROM_EMAIL
    to_email = user.email
    
    # Send the email with both HTML and text alternatives
    email = EmailMultiAlternatives(
        subject,
        text_content,
        from_email,
        [to_email]
    )
    email.attach_alternative(html_content, "text/html")
    
    try:
        email.send()
        print(f"Sent ticket reply email for ticket #{ticket.id} to {user.email}")
        return True
    except Exception as e:
        print(f"Failed to send ticket reply email: {str(e)}")
        return False

# Calendar Event Email Functions
def get_event_type_display(event_type):
    """Helper function to get display name for event type"""
    event_type_mapping = {
        'MEETING': 'Meeting',
        'DEADLINE': 'Deadline',
        'CALL': 'Call',
        'TRAINING': 'Training',
        'MAINTENANCE': 'Maintenance',
        'REVIEW': 'Review',
        'OTHER': 'Other'
    }
    return event_type_mapping.get(event_type, 'Other')


def get_priority_display(priority):
    """Helper function to get display name for event priority"""
    priority_mapping = {
        'LOW': 'Low',
        'MEDIUM': 'Medium',
        'HIGH': 'High',
        'URGENT': 'Urgent'
    }
    return priority_mapping.get(priority, 'Medium')


def send_event_created_notification(event):
    """
    Send an email notification when a new calendar event is created.
    Notifies all attendees about the new event.
    
    Args:
        event: The CalendarEvent instance
    """
    if not event.attendees.exists():
        return False
    
    # Get display values
    event_type_display = get_event_type_display(event.event_type)
    priority_display = get_priority_display(event.priority)
    
    # Format datetime
    start_datetime_str = event.start_datetime.strftime('%Y-%m-%d %H:%M')
    end_datetime_str = event.end_datetime.strftime('%Y-%m-%d %H:%M')
    
    success_count = 0
    failed_count = 0
    
    for attendee in event.attendees.all():
        context = {
            'user': attendee,
            'event': event,
            'event_type_display': event_type_display,
            'priority_display': priority_display,
            'start_datetime_str': start_datetime_str,
            'end_datetime_str': end_datetime_str,
            'created_by': event.created_by
        }
        
        # Create the email subject
        subject = f"New Event: {event.title} - {start_datetime_str}"
        
        # Create simple text email (can be enhanced with HTML templates later)
        message = f"""
Dear {attendee.first_name},

You have been invited to a new event:

Event: {event.title}
Type: {event_type_display}
Priority: {priority_display}
Start: {start_datetime_str}
End: {end_datetime_str}
Location: {event.location or 'Not specified'}

Description:
{event.description or 'No description provided'}

Created by: {event.created_by.first_name} {event.created_by.last_name}

Best regards,
Support System
        """
        
        try:
            # Send the email
            email = EmailMultiAlternatives(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [attendee.email]
            )
            email.send()
            success_count += 1
            print(f"Sent event creation email for event #{event.id} to {attendee.email}")
        except Exception as e:
            failed_count += 1
            print(f"Failed to send event creation email to {attendee.email}: {str(e)}")
    
    print(f"Event creation notifications: {success_count} sent, {failed_count} failed")
    return success_count > 0


def send_event_updated_notification(event, changes):
    """
    Send an email notification when a calendar event is updated.
    Notifies all attendees about the event changes.
    
    Args:
        event: The updated CalendarEvent instance
        changes: Dictionary of changed fields
    """
    if not event.attendees.exists():
        return False
    
    # Get display values
    event_type_display = get_event_type_display(event.event_type)
    priority_display = get_priority_display(event.priority)
    
    # Format datetime
    start_datetime_str = event.start_datetime.strftime('%Y-%m-%d %H:%M')
    end_datetime_str = event.end_datetime.strftime('%Y-%m-%d %H:%M')
    
    # Create changes summary
    change_summary = []
    if 'title' in changes:
        change_summary.append(f"Title updated")
    if 'start_datetime' in changes:
        change_summary.append(f"Start time updated")
    if 'end_datetime' in changes:
        change_summary.append(f"End time updated")
    if 'location' in changes:
        change_summary.append(f"Location updated")
    if 'description' in changes:
        change_summary.append(f"Description updated")
    
    changes_text = ", ".join(change_summary) if change_summary else "Event details updated"
    
    success_count = 0
    failed_count = 0
    
    for attendee in event.attendees.all():
        context = {
            'user': attendee,
            'event': event,
            'event_type_display': event_type_display,
            'priority_display': priority_display,
            'start_datetime_str': start_datetime_str,
            'end_datetime_str': end_datetime_str,
            'changes_text': changes_text
        }
        
        # Create the email subject
        subject = f"Event Updated: {event.title} - {start_datetime_str}"
        
        # Create simple text email
        message = f"""
Dear {attendee.first_name},

An event you're attending has been updated:

Event: {event.title}
Type: {event_type_display}
Priority: {priority_display}
Start: {start_datetime_str}
End: {end_datetime_str}
Location: {event.location or 'Not specified'}

Changes: {changes_text}

Description:
{event.description or 'No description provided'}

Best regards,
Support System
        """
        
        try:
            # Send the email
            email = EmailMultiAlternatives(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [attendee.email]
            )
            email.send()
            success_count += 1
            print(f"Sent event update email for event #{event.id} to {attendee.email}")
        except Exception as e:
            failed_count += 1
            print(f"Failed to send event update email to {attendee.email}: {str(e)}")
    
    print(f"Event update notifications: {success_count} sent, {failed_count} failed")
    return success_count > 0


def send_event_reminder_email(event, user, reminder_type):
    """
    Send a reminder email for an upcoming calendar event.
    
    Args:
        event: The CalendarEvent instance
        user: The user to send the reminder to
        reminder_type: The type of reminder being sent
    """
    # Get display values
    event_type_display = get_event_type_display(event.event_type)
    priority_display = get_priority_display(event.priority)
    
    # Format datetime
    start_datetime_str = event.start_datetime.strftime('%Y-%m-%d %H:%M')
    end_datetime_str = event.end_datetime.strftime('%Y-%m-%d %H:%M')
    
    # Get reminder type display
    reminder_display_mapping = {
        '15_MIN': '15 minutes',
        '30_MIN': '30 minutes',
        '1_HOUR': '1 hour',
        '2_HOURS': '2 hours',
        '1_DAY': '1 day',
        '1_WEEK': '1 week',
        'TEST': '5 minutes (test)'
    }
    reminder_display = reminder_display_mapping.get(reminder_type, reminder_type)
    
    context = {
        'user': user,
        'event': event,
        'event_type_display': event_type_display,
        'priority_display': priority_display,
        'start_datetime_str': start_datetime_str,
        'end_datetime_str': end_datetime_str,
        'reminder_display': reminder_display
    }
    
    # Create the email subject
    subject = f"Event Reminder: {event.title} - {start_datetime_str}"
    
    # Create simple text email
    message = f"""
Dear {user.first_name},

This is a reminder about an upcoming event:

Event: {event.title}
Type: {event_type_display}
Priority: {priority_display}
Start: {start_datetime_str}
End: {end_datetime_str}
Location: {event.location or 'Not specified'}

Description:
{event.description or 'No description provided'}

This reminder was sent {reminder_display} before the event.

Best regards,
Support System
    """
    
    try:
        # Send the email
        email = EmailMultiAlternatives(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [user.email]
        )
        email.send()
        print(f"Sent event reminder email for event #{event.id} to {user.email}")
        return True
    except Exception as e:
        print(f"Failed to send event reminder email to {user.email}: {str(e)}")
        return False


def send_event_deleted_notification(event, attendees_list):
    """
    Send an email notification when a calendar event is deleted.
    
    Args:
        event: The deleted CalendarEvent instance (before deletion)
        attendees_list: List of attendees to notify
    """
    if not attendees_list:
        return False
    
    # Get display values
    event_type_display = get_event_type_display(event.event_type)
    
    # Format datetime
    start_datetime_str = event.start_datetime.strftime('%Y-%m-%d %H:%M')
    
    success_count = 0
    failed_count = 0
    
    for attendee in attendees_list:
        # Create the email subject
        subject = f"Event Cancelled: {event.title} - {start_datetime_str}"
        
        # Create simple text email
        message = f"""
Dear {attendee.first_name},

The following event has been cancelled:

Event: {event.title}
Type: {event_type_display}
Originally scheduled: {start_datetime_str}
Location: {event.location or 'Not specified'}

We apologize for any inconvenience.

Best regards,
Support System
        """
        
        try:
            # Send the email
            email = EmailMultiAlternatives(
                subject,
                message,
                settings.DEFAULT_FROM_EMAIL,
                [attendee.email]
            )
            email.send()
            success_count += 1
            print(f"Sent event cancellation email for event #{event.id} to {attendee.email}")
        except Exception as e:
            failed_count += 1
            print(f"Failed to send event cancellation email to {attendee.email}: {str(e)}")
    
    print(f"Event cancellation notifications: {success_count} sent, {failed_count} failed")
    return success_count > 0