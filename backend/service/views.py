from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.generics import CreateAPIView, ListAPIView, UpdateAPIView
from rest_framework.viewsets import ModelViewSet
from django.core.validators import validate_email
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework import status
from .serializers import *
from .permissions import CanAssignTickets
from myusers.permissions import is_admin, is_support, is_technician
from myusers.models import AppUser as UserModel
from .models import *
from django.http import FileResponse
import os
from django.db import models
from datetime import datetime, timedelta
from django.core.mail import send_mail
from django.conf import settings
from .utils import send_ticket_status_change_email, send_ticket_assigned_email, send_ticket_assignment_notification_to_assignee
from rest_framework.decorators import action

# Create your views here.

class ClientTickets(ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = TicketGetSerializer
    
    def get_queryset(self):
        user = self.request.user
        
        # Admin - can see ALL tickets
        if is_admin(user):
            return Ticket.objects.filter(is_active=True)
            
        # Support - can see tickets assigned to their department and tickets assigned to them
        elif is_support(user):
            # Get all users in the same department as the support user
            department_users = UserModel.objects.filter(department=user.department)
            
            # Return tickets that are either:
            # 1. Assigned to any user in the support's department
            # 2. Directly assigned to the support user
            return Ticket.objects.filter(
                (models.Q(assigned_to__in=department_users) | models.Q(assigned_to=user)),
                is_active=True
            )
            
        # Technician - can only see tickets assigned to them
        elif is_technician(user):
            return Ticket.objects.filter(
                assigned_to=user,
                is_active=True
            )
            
        # Regular User - can only see tickets they created
        else:
            return Ticket.objects.filter(
                user=user,
                is_active=True
            )
    
    def get_serializer_class(self):
        if self.action == 'create':
            return TicketCreationSerializer
        elif self.action in ['update', 'partial_update']:
            return TicketUpdateSerializer
        return TicketGetSerializer
    
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    def create(self, request, *args, **kwargs):
        print("Received data:", request.data)  # Debug print
        print("Received files:", request.FILES)  # Debug print
        
        try:
            serializer = self.get_serializer(data=request.data)
            if not serializer.is_valid():
                print("Validation errors:", serializer.errors)  # Debug print
                return Response(
                    {'message': 'Validation failed', 'errors': serializer.errors},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            self.perform_create(serializer)
            headers = self.get_success_headers(serializer.data)
            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED,
                headers=headers
            )
        except Exception as e:
            print("Error creating ticket:", str(e))  # Debug print
            return Response(
                {'message': 'Failed to create ticket', 'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

    def destroy(self, request, *args, **kwargs):
        ticket = self.get_object()
        user = request.user
        
        # Check permissions
        # Only admin or the ticket creator (if ticket is open) can delete tickets
        if is_admin(user) or (user == ticket.user and ticket.status == 'Open'):
            try:
                result = super().destroy(request, *args, **kwargs)
                return Response(
                    {'message': 'Ticket deleted successfully'},
                    status=status.HTTP_200_OK
                )
            except Exception as e:
                return Response(
                    {'message': 'Failed to delete ticket', 'error': str(e)},
                    status=status.HTTP_400_BAD_REQUEST
                )
        else:
            # Return permission denied
            if user == ticket.user and ticket.status != 'Open':
                message = 'You can only delete tickets with Open status'
            else:
                message = 'You do not have permission to delete this ticket'
                
            return Response(
                {'message': message},
                status=status.HTTP_403_FORBIDDEN
            )

class AdminTicketsView(ListAPIView):
    permission_classes = [IsAdminUser]
    queryset = AdminTicket.objects.all()
    serializer_class = AdminTicketSerializer

class AdminTicketAssignView(APIView):
    permission_classes = [CanAssignTickets]

    @staticmethod
    def get(request, id=None):
        if id is None:
            message = 'provide an id'
            return Response({'message': message}, status=status.HTTP_400_BAD_REQUEST)
        try:
            admin_ticket = AdminTicket.objects.filter(id=id).first()
            if admin_ticket is None:
                message = 'No record found'
                return Response({'message': message}, status=status.HTTP_400_BAD_REQUEST)
            serializer = AdminTicketSerializer(admin_ticket, context={'request': request})
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception as e:
            print(e)
            message = 'Operation failed'
            return Response({'message': str(e)}, status=status.HTTP_400_BAD_REQUEST)
    
    @staticmethod
    def post(request):
        try:
            print("Received data:", request.data)  # Debug print
            serializer = AdminTicketPostSerializer(data=request.data)
            if not serializer.is_valid():
                print("Validation errors:", serializer.errors)  # Debug print
                return Response({'message': 'Validation failed', 'errors': serializer.errors}, 
                              status=status.HTTP_400_BAD_REQUEST)

            # Get the ticket and user objects
            ticket = Ticket.objects.filter(id=request.data.get('ticket')).first()
            if not ticket:
                return Response({'message': 'Ticket not found'}, 
                              status=status.HTTP_400_BAD_REQUEST)

            # Get the user to assign to
            user = serializer.validated_data['user']
            
            # Check if the user being assigned is a staff member (admin, support, or technician)
            if not (is_admin(user) or is_support(user) or is_technician(user)):
                return Response(
                    {'message': 'Operation failed', 'data': 'The user must be an admin, support, or technician'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Update previous admin tickets
            previous_admin_tickets = AdminTicket.objects.filter(
                ticket=ticket, 
                is_current_admin=True
            ).first()
            
            if previous_admin_tickets is not None:
                previous_admin_tickets.is_current_admin = False
                previous_admin_tickets.save()
            
            # Check if status is changing
            previous_status = ticket.status
            
            # Update ticket status and assignment
            ticket.status = 'In Progress'
            ticket.assigned_to = user
            ticket.save()
            
            # Create new admin ticket record - the serializer will handle sending emails
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            print("Error in ticket assignment:", str(e))  # Debug print
            return Response({'message': 'Operation failed', 'error': str(e)}, 
                          status=status.HTTP_400_BAD_REQUEST)

class TicketUpdateView(UpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = TicketUpdateSerializer
    
    def get_queryset(self):
        return Ticket.objects.filter(is_active=True)
    
    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context
    
    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        return Response(TicketGetSerializer(instance, context={'request': request}).data)

class TicketAttachmentView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request, ticket_id):
        try:
            ticket = Ticket.objects.get(id=ticket_id)
            if not ticket.attachment:
                return Response({'message': 'No attachment found'}, status=status.HTTP_404_NOT_FOUND)
            
            if os.path.exists(ticket.attachment.path):
                return FileResponse(ticket.attachment, as_attachment=True)
            return Response({'message': 'File not found'}, status=status.HTTP_404_NOT_FOUND)
        except Ticket.DoesNotExist:
            return Response({'message': 'Ticket not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'message': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class ClientDashboardView(APIView):
    permission_classes = [IsAuthenticated]
    
    @staticmethod
    def get(request):
        user = request.user
        tickets_queryset = Ticket.objects.filter(user=user, is_active=True)
        total_tickets = tickets_queryset.count()
        tickets_done = tickets_queryset.filter(status='Closed').count()
        data = {
            "total_tickets": total_tickets,
            "tickets_done": tickets_done
        }
        serializer = ClientDashboardSerializer(data=data)
        if serializer.is_valid(raise_exception=True):
            return Response(serializer.data, status=status.HTTP_200_OK)
        else:
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class TicketReplyView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request, ticket_id):
        try:
            # Check if the ticket exists and user has permission
            try:
                ticket = Ticket.objects.get(id=ticket_id)
            except Ticket.DoesNotExist:
                return Response({'message': 'Ticket not found'}, status=status.HTTP_404_NOT_FOUND)
            
            # Ensure user has permission to reply (creator, assigned user, or staff)
            user = request.user
            if not (is_admin(user) or is_support(user) or is_technician(user) or user == ticket.user or user == ticket.assigned_to):
                return Response(
                    {'message': 'You do not have permission to reply to this ticket'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Create the reply
            serializer = TicketReplyCreateSerializer(
                data=request.data, 
                context={'request': request, 'ticket_id': ticket_id}
            )
            
            if serializer.is_valid():
                reply = serializer.save()
                
                # Update ticket status if needed (e.g., if it was closed)
                if ticket.status == 'Closed' and not serializer.validated_data.get('is_internal', False):
                    previous_status = ticket.status
                    ticket.status = 'In Progress'

                    ticket.save()
                    
                    # Send status change email
                    send_ticket_status_change_email(ticket, previous_status)
                
                return Response(
                    TicketReplyDetailSerializer(reply, context={'request': request}).data, 
                    status=status.HTTP_201_CREATED
                )
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Exception as e:
            print("Error creating reply:", str(e))
            return Response(
                {'message': 'Failed to create reply', 'error': str(e)}, 
                status=status.HTTP_400_BAD_REQUEST
            )
    
    def get(self, request, ticket_id):
        try:
            # Check if the ticket exists and user has permission
            try:
                ticket = Ticket.objects.get(id=ticket_id)
            except Ticket.DoesNotExist:
                return Response({'message': 'Ticket not found'}, status=status.HTTP_404_NOT_FOUND)
            
            # Ensure user has permission to view replies (creator, assigned user, or staff)
            user = request.user
            if not (is_admin(user) or is_support(user) or is_technician(user) or user == ticket.user or user == ticket.assigned_to):
                return Response(
                    {'message': 'You do not have permission to view replies for this ticket'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Get all replies for this ticket, filtering based on user role
            replies_queryset = TicketReply.objects.filter(ticket=ticket)
            
            # If not admin/support/technician, filter out internal notes unless created by this user
            if not (is_admin(user) or is_support(user) or is_technician(user)):
                replies_queryset = replies_queryset.filter(
                    models.Q(is_internal=False) | models.Q(sender=user)
                )
            
            # Mark all unread replies as read if the user is the recipient
            if user != ticket.user:  # Support/admin viewing user's message
                TicketReply.objects.filter(
                    ticket=ticket, sender=ticket.user, is_read=False
                ).update(is_read=True)
            else:  # User viewing support/admin's message
                TicketReply.objects.filter(
                    ticket=ticket, sender=ticket.assigned_to, is_read=False
                ).update(is_read=True)
            
            return Response(
                TicketReplyDetailSerializer(replies_queryset, many=True, context={'request': request}).data,
                status=status.HTTP_200_OK
            )
            
        except Exception as e:
            print("Error retrieving replies:", str(e))
            return Response(
                {'message': 'Failed to retrieve replies', 'error': str(e)}, 
                status=status.HTTP_400_BAD_REQUEST
            )

class TicketReplyAttachmentView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request, reply_id):
        try:
            reply = TicketReply.objects.get(id=reply_id)
            
            # Check if user has permission to access this attachment
            user = request.user
            ticket = reply.ticket
            if not (is_admin(user) or is_support(user) or is_technician(user) or user == ticket.user or user == ticket.assigned_to):
                return Response(
                    {'message': 'You do not have permission to access this attachment'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            if not reply.attachment:
                return Response({'message': 'No attachment found'}, status=status.HTTP_404_NOT_FOUND)
            
            if os.path.exists(reply.attachment.path):
                return FileResponse(reply.attachment, as_attachment=True)
            return Response({'message': 'File not found'}, status=status.HTTP_404_NOT_FOUND)
            
        except TicketReply.DoesNotExist:
            return Response({'message': 'Reply not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'message': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class TicketReminderView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request, ticket_id):
        try:
            # Check if the ticket exists
            try:
                ticket = Ticket.objects.get(id=ticket_id)
            except Ticket.DoesNotExist:
                return Response({'message': 'Ticket not found'}, status=status.HTTP_404_NOT_FOUND)
            
            # Make sure the user is the assigned support person or admin
            user = request.user
            if not (is_admin(user) or is_support(user) or user == ticket.assigned_to):
                return Response(
                    {'message': 'You do not have permission to set reminders for this ticket'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Create the reminder
            data = {
                'ticket': ticket_id,
                'user': user.user_id,
                'reminder_type': request.data.get('reminder_type')
            }
            
            # Check if there's already a reminder of the same type for this ticket/user
            existing_reminder = TicketReminder.objects.filter(
                ticket=ticket_id,
                user=user.user_id,
                reminder_type=data['reminder_type'],
                sent=False
            ).first()
            
            if existing_reminder:
                return Response(
                    {'message': f'A {existing_reminder.get_reminder_type_display()} reminder already exists for this ticket'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            serializer = TicketReminderSerializer(data=data)
            
            if serializer.is_valid():
                reminder = serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Exception as e:
            print("Error creating reminder:", str(e))
            return Response(
                {'message': 'Failed to create reminder', 'error': str(e)}, 
                status=status.HTTP_400_BAD_REQUEST
            )
    
    def get(self, request, ticket_id=None):
        user = request.user
        
        # If a specific ticket is requested
        if ticket_id:
            try:
                ticket = Ticket.objects.get(id=ticket_id)
                
                # Check permissions
                if not (is_admin(user) or is_support(user) or user == ticket.assigned_to):
                    return Response(
                        {'message': 'You do not have permission to view reminders for this ticket'}, 
                        status=status.HTTP_403_FORBIDDEN
                    )
                
                reminders = TicketReminder.objects.filter(ticket=ticket_id, user=user.user_id, sent=False)
                serializer = TicketReminderSerializer(reminders, many=True)
                return Response(serializer.data, status=status.HTTP_200_OK)
                
            except Ticket.DoesNotExist:
                return Response({'message': 'Ticket not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Get all reminders for the user
        else:
            # Only support staff and technicians can view their reminders
            if not (is_admin(user) or is_support(user) or is_technician(user)):
                return Response(
                    {'message': 'You do not have permission to view reminders'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            reminders = TicketReminder.objects.filter(user=user.user_id, sent=False)
            serializer = TicketReminderSerializer(reminders, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
    
    def delete(self, request, reminder_id):
        try:
            reminder = TicketReminder.objects.get(id=reminder_id)
            
            # Check if user is authorized to delete this reminder
            if reminder.user.user_id != request.user.user_id and not is_admin(request.user):
                return Response(
                    {'message': 'You do not have permission to delete this reminder'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            reminder.delete()
            return Response({'message': 'Reminder deleted successfully'}, status=status.HTTP_200_OK)
            
        except TicketReminder.DoesNotExist:
            return Response({'message': 'Reminder not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'message': str(e)}, status=status.HTTP_400_BAD_REQUEST)

def send_reminder_emails():
    """
    Function to be called by a scheduler to send reminder emails
    """
    now = datetime.now()
    results = {
        'checked': 0,
        'sent': 0,
        'failed': 0,
        'errors': []
    }
    
    try:
        # Get all unsent reminders that are due
        due_reminders = TicketReminder.objects.filter(
            scheduled_time__lte=now,
            sent=False
        )
        
        results['checked'] = due_reminders.count()
        print(f"Found {due_reminders.count()} reminders due to be sent")
        
        for reminder in due_reminders:
            try:
                ticket = reminder.ticket
                user = reminder.user
                
                # Get user's email - if not available, skip
                if not hasattr(user, 'email') or not user.email:
                    error_msg = f"User {user.user_id} has no valid email address"
                    print(error_msg)
                    results['errors'].append(error_msg)
                    results['failed'] += 1
                    continue
                
                # Construct email
                subject = f"Reminder: Ticket #{ticket.id} - {ticket.title}"
                message = f"""
                Dear {user.first_name},
                
                This is a reminder about the ticket that was assigned to you:
                
                Ticket #{ticket.id}: {ticket.title}
                Status: {ticket.status}
                Category: {ticket.category}
                Created on: {ticket.created_at.strftime('%Y-%m-%d %H:%M')}
                
                Please address this ticket at your earliest convenience.
                
                Thank you,
                Support System
                """
                
                try:
                    # Send email
                    send_mail(
                        subject,
                        message,
                        settings.DEFAULT_FROM_EMAIL,
                        [user.email],
                        fail_silently=False,
                    )
                    
                    # Mark reminder as sent
                    reminder.sent = True
                    reminder.save()
                    results['sent'] += 1
                    print(f"Sent reminder email for ticket #{ticket.id} to {user.email}")
                    
                except Exception as e:
                    error_msg = f"Failed to send reminder email to {user.email}: {str(e)}"
                    print(error_msg)
                    results['errors'].append(error_msg)
                    results['failed'] += 1
                    # Don't mark as sent if it fails
            except Exception as inner_e:
                error_msg = f"Error processing reminder ID {reminder.id}: {str(inner_e)}"
                print(error_msg)
                results['errors'].append(error_msg)
                results['failed'] += 1
        
        return results
    except Exception as e:
        error_msg = f"Error in send_reminder_emails: {str(e)}"
        print(error_msg)
        results['errors'].append(error_msg)
        return results

class StandaloneDocumentView(APIView):
    """API view for managing standalone documents"""
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """Upload a new standalone document"""
        try:
            # Check if user has the right role
            user = request.user
            if not (is_admin(user) or is_support(user) or is_technician(user)):
                return Response(
                    {'message': 'You do not have permission to upload documents'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            serializer = StandaloneDocumentSerializer(
                data=request.data, 
                context={'request': request}
            )
            
            if serializer.is_valid():
                document = serializer.save()
                return Response(
                    serializer.data, 
                    status=status.HTTP_201_CREATED
                )
            
            return Response(
                serializer.errors, 
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            print(f"Error uploading document: {str(e)}")
            return Response(
                {'message': 'Failed to upload document', 'error': str(e)}, 
                status=status.HTTP_400_BAD_REQUEST
            )
    
    def get(self, request):
        """Get all standalone documents for the user based on role/department"""
        try:
            user = request.user
            
            # If not admin/support/technician, deny access
            if not (is_admin(user) or is_support(user) or is_technician(user)):
                return Response(
                    {'message': 'You do not have permission to view documents'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Get documents based on user role
            if is_admin(user):
                # Admin can see all documents
                documents = StandaloneDocument.objects.all()
            elif is_support(user) or is_technician(user):
                # Support/Technician can see documents from their department
                user_department = getattr(user, 'department', None)
                if not user_department:
                    documents = StandaloneDocument.objects.filter(user=user)
                else:
                    # Get all users in the same department
                    users_in_department = UserModel.objects.filter(department=user_department)
                    documents = StandaloneDocument.objects.filter(user__in=users_in_department)
            
            serializer = StandaloneDocumentSerializer(
                documents, 
                many=True, 
                context={'request': request}
            )
            
            return Response(
                serializer.data, 
                status=status.HTTP_200_OK
            )
        except Exception as e:
            print(f"Error retrieving documents: {str(e)}")
            return Response(
                {'message': 'Failed to retrieve documents', 'error': str(e)}, 
                status=status.HTTP_400_BAD_REQUEST
            )

class StandaloneDocumentDetailView(APIView):
    """API view for retrieving, updating or deleting a standalone document"""
    permission_classes = [IsAuthenticated]
    
    def get_document(self, document_id, user):
        try:
            document = StandaloneDocument.objects.get(id=document_id)
            
            # Check permissions
            if is_admin(user):
                # Admin can access any document
                return document
            elif is_support(user) or is_technician(user):
                # Support/Technician can access documents from their department
                user_department = getattr(user, 'department', None)
                document_user_department = getattr(document.user, 'department', None)
                
                if user_department and document_user_department and user_department == document_user_department:
                    return document
                elif document.user == user:
                    return document
                else:
                    return None
            else:
                # Regular users can only access their own documents
                if document.user == user:
                    return document
                else:
                    return None
        except StandaloneDocument.DoesNotExist:
            return None
    
    def get(self, request, document_id):
        """Get a specific document"""
        document = self.get_document(document_id, request.user)
        
        if not document:
            return Response(
                {'message': 'Document not found or you do not have permission to access it'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = StandaloneDocumentSerializer(document, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    def delete(self, request, document_id):
        """Delete a document"""
        document = self.get_document(document_id, request.user)
        
        if not document:
            return Response(
                {'message': 'Document not found or you do not have permission to delete it'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Only the document creator or an admin can delete it
        if document.user != request.user and not is_admin(request.user):
            return Response(
                {'message': 'You do not have permission to delete this document'}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        document.delete()
        return Response(
            {'message': 'Document deleted successfully'}, 
            status=status.HTTP_200_OK
        )

class StandaloneDocumentFileView(APIView):
    """API view for downloading a standalone document"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, document_id):
        """Download a document file"""
        try:
            # Get the document
            try:
                document = StandaloneDocument.objects.get(id=document_id)
            except StandaloneDocument.DoesNotExist:
                return Response(
                    {'message': 'Document not found'}, 
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Check if user has permission to access this document
            user = request.user
            if not (is_admin(user) or is_support(user) or is_technician(user) or document.user == user):
                # For non-admin/support/tech, check department
                user_department = getattr(user, 'department', None)
                document_user_department = getattr(document.user, 'department', None)
                
                if not (user_department and document_user_department and user_department == document_user_department):
                    return Response(
                        {'message': 'You do not have permission to access this document'}, 
                        status=status.HTTP_403_FORBIDDEN
                    )
            
            # Check if file exists
            if not document.file:
                return Response(
                    {'message': 'No file found'}, 
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Return the file
            if os.path.exists(document.file.path):
                return FileResponse(document.file, as_attachment=True)
            
            return Response(
                {'message': 'File not found on server'}, 
                status=status.HTTP_404_NOT_FOUND
            )
            
        except Exception as e:
            return Response(
                {'message': str(e)}, 
                status=status.HTTP_400_BAD_REQUEST
            )

class OrganizationViewSet(ModelViewSet):
    queryset = Organization.objects.all()
    serializer_class = OrganizationSerializer
    permission_classes = [IsAuthenticated]
    
    def create(self, request, *args, **kwargs):
        return super().create(request, *args, **kwargs)

    def list(self, request, *args, **kwargs):
        return super().list(request, *args, **kwargs)

    def retrieve(self, request, *args, **kwargs):
        return super().retrieve(request, *args, **kwargs)

# Contact ViewSet
class ContactViewSet(ModelViewSet):
    queryset = Contact.objects.all().select_related('organization')
    serializer_class = ContactSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # All staff can see all contacts
        return Contact.objects.all().select_related('organization')

class UserOrganizationView(APIView):
    """API view for assigning users to organizations"""
    permission_classes = [IsAuthenticated, IsAdminUser]
    
    def post(self, request):
        """Assign a user to an organization"""
        try:
            user_id = request.data.get('user_id')
            organization_id = request.data.get('organization_id')
            
            if not user_id or not organization_id:
                return Response(
                    {'message': 'Both user_id and organization_id are required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            try:
                user = UserModel.objects.get(user_id=user_id)
            except UserModel.DoesNotExist:
                return Response({'message': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
            
            try:
                organization = Organization.objects.get(id=organization_id)
            except Organization.DoesNotExist:
                return Response({'message': 'Organization not found'}, status=status.HTTP_404_NOT_FOUND)
        
            
            return Response(
                {'message': 'Organization assignment is no longer supported as organization field has been removed from user model'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            return Response(
                {'message': f'Failed to assign user to organization: {str(e)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

# Calendar Event ViewSets
class CalendarEventViewSet(ModelViewSet):
    """ViewSet for managing calendar events"""
    queryset = CalendarEvent.objects.filter(is_active=True)
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        """Filter events based on user permissions and query parameters"""
        user = self.request.user
        
        # Only admin, support, and technician users can access calendar events
        if not (is_admin(user) or is_support(user) or is_technician(user)):
            # Regular users can only see events they are attending
            return CalendarEvent.objects.filter(
                is_active=True,
                attendees=user
            ).distinct()
        
        # Staff users can see all events
        queryset = CalendarEvent.objects.filter(is_active=True)
        
        # Apply filters
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        event_type = self.request.query_params.get('event_type')
        priority = self.request.query_params.get('priority')
        attendee_id = self.request.query_params.get('attendee_id')
        created_by_id = self.request.query_params.get('created_by_id')
        
        if start_date:
            try:
                from datetime import datetime
                start_datetime = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
                queryset = queryset.filter(start_datetime__gte=start_datetime)
            except ValueError:
                pass  # Invalid date format, ignore filter
        
        if end_date:
            try:
                from datetime import datetime
                end_datetime = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
                queryset = queryset.filter(end_datetime__lte=end_datetime)
            except ValueError:
                pass  # Invalid date format, ignore filter
        
        if event_type:
            queryset = queryset.filter(event_type=event_type)
        
        if priority:
            queryset = queryset.filter(priority=priority)
        
        if attendee_id:
            queryset = queryset.filter(attendees=attendee_id)
        
        if created_by_id:
            queryset = queryset.filter(created_by=created_by_id)
        
        return queryset.order_by('start_datetime')
    
    def get_serializer_class(self):
        """Return appropriate serializer based on action"""
        if self.action == 'create':
            return CalendarEventCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return CalendarEventUpdateSerializer
        elif self.action == 'list':
            return CalendarEventListSerializer
        return CalendarEventDetailSerializer
    
    def get_serializer_context(self):
        """Add request context to serializer"""
        context = super().get_serializer_context()
        context['request'] = self.request
        return context
    
    def create(self, request, *args, **kwargs):
        """Create a new calendar event"""
        # Check if user has permission to create events
        user = request.user
        if not (is_admin(user) or is_support(user) or is_technician(user)):
            return Response(
                {'message': 'You do not have permission to create calendar events'}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            # Debug: Print request data
            print("=== Calendar Event Creation Debug ===")
            print(f"Request data: {dict(request.data)}")
            print(f"Request files: {dict(request.FILES)}")
            
            # Extract reminders data before validation
            reminders_data = request.data.get('reminders', '[]')
            if isinstance(reminders_data, str):
                import json
                try:
                    reminders_list = json.loads(reminders_data)
                except json.JSONDecodeError:
                    reminders_list = []
            else:
                reminders_list = reminders_data if isinstance(reminders_data, list) else []
            
            print(f"Extracted reminders: {reminders_list}")
            
            serializer = self.get_serializer(data=request.data)
            if not serializer.is_valid():
                return Response(
                    {'message': 'Validation failed', 'errors': serializer.errors},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            self.perform_create(serializer)
            headers = self.get_success_headers(serializer.data)
            
            # Get the created event
            event = serializer.instance
            
            # Create reminders for all attendees
            if reminders_list and event.attendees.exists():
                from datetime import timedelta
                from django.utils import timezone
                
                # Map minutes to reminder types
                minutes_to_type = {
                    5: 'TEST',
                    15: '15_MIN',
                    30: '30_MIN',
                    60: '1_HOUR',
                    120: '2_HOURS',
                    1440: '1_DAY',
                    10080: '1_WEEK',
                }
                
                for attendee in event.attendees.all():
                    for reminder_minutes in reminders_list:
                        reminder_type = minutes_to_type.get(reminder_minutes, '1_HOUR')
                        
                        # Calculate delay
                        if reminder_type == 'TEST':
                            delay = timedelta(minutes=5)
                            scheduled_time = timezone.now() + delay  # For testing
                        else:
                            delay_mapping = {
                                '15_MIN': timedelta(minutes=15),
                                '30_MIN': timedelta(minutes=30),
                                '1_HOUR': timedelta(hours=1),
                                '2_HOURS': timedelta(hours=2),
                                '1_DAY': timedelta(days=1),
                                '1_WEEK': timedelta(weeks=1),
                            }
                            delay = delay_mapping.get(reminder_type, timedelta(hours=1))
                            scheduled_time = event.start_datetime - delay
                        
                        # Only create reminder if scheduled time is in the future
                        if scheduled_time > timezone.now():
                            try:
                                EventReminder.objects.create(
                                    event=event,
                                    user=attendee,
                                    reminder_type=reminder_type,
                                    scheduled_time=scheduled_time
                                )
                                print(f"Created {reminder_type} reminder for {attendee.email} for event {event.id}")
                            except Exception as reminder_error:
                                print(f"Failed to create reminder for {attendee.email}: {str(reminder_error)}")
            
            # Return detailed event data
            detail_serializer = CalendarEventDetailSerializer(event, context=self.get_serializer_context())
            
            return Response(
                detail_serializer.data,
                status=status.HTTP_201_CREATED,
                headers=headers
            )
        except Exception as e:
            print(f"Error creating event: {str(e)}")
            import traceback
            traceback.print_exc()
            return Response(
                {'message': 'Failed to create event', 'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    def update(self, request, *args, **kwargs):
        """Update a calendar event"""
        instance = self.get_object()
        user = request.user
        
        # Check if user has permission to update this event
        if not (is_admin(user) or user == instance.created_by):
            return Response(
                {'message': 'You do not have permission to update this event'}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            partial = kwargs.pop('partial', False)
            serializer = self.get_serializer(instance, data=request.data, partial=partial)
            serializer.is_valid(raise_exception=True)
            self.perform_update(serializer)
            
            # Return detailed event data
            detail_serializer = CalendarEventDetailSerializer(instance, context=self.get_serializer_context())
            return Response(detail_serializer.data)
        except Exception as e:
            return Response(
                {'message': 'Failed to update event', 'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    def destroy(self, request, *args, **kwargs):
        """Delete a calendar event"""
        instance = self.get_object()
        user = request.user
        
        # Check if user has permission to delete this event
        if not (is_admin(user) or user == instance.created_by):
            return Response(
                {'message': 'You do not have permission to delete this event'}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        try:
            # Get attendees list before deletion for notifications
            attendees_list = list(instance.attendees.all())
            
            # Send deletion notification
            from .utils import send_event_deleted_notification
            send_event_deleted_notification(instance, attendees_list)
            
            # Mark as inactive instead of hard delete to maintain data integrity
            instance.is_active = False
            instance.save()
            
            return Response(
                {'message': 'Event deleted successfully'},
                status=status.HTTP_200_OK
            )
        except Exception as e:
            return Response(
                {'message': 'Failed to delete event', 'error': str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=True, methods=['get'])
    def attendees(self, request, pk=None):
        """Get attendees for a specific event"""
        event = self.get_object()
        attendees = event.attendees.all()
        serializer = UsersSerializer(attendees, many=True, context={'request': request})
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def add_attendee(self, request, pk=None):
        """Add an attendee to an event"""
        event = self.get_object()
        user = request.user
        
        # Check if user has permission to modify attendees
        if not (is_admin(user) or user == event.created_by):
            return Response(
                {'message': 'You do not have permission to modify attendees for this event'}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        attendee_id = request.data.get('user_id')
        if not attendee_id:
            return Response(
                {'message': 'user_id is required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            attendee = UserModel.objects.get(user_id=attendee_id)
            event.attendees.add(attendee)
            return Response({'message': 'Attendee added successfully'})
        except UserModel.DoesNotExist:
            return Response(
                {'message': 'User not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'message': f'Failed to add attendee: {str(e)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
    
    @action(detail=True, methods=['post'])
    def remove_attendee(self, request, pk=None):
        """Remove an attendee from an event"""
        event = self.get_object()
        user = request.user
        
        # Check if user has permission to modify attendees
        if not (is_admin(user) or user == event.created_by):
            return Response(
                {'message': 'You do not have permission to modify attendees for this event'}, 
                status=status.HTTP_403_FORBIDDEN
            )
        
        attendee_id = request.data.get('user_id')
        if not attendee_id:
            return Response(
                {'message': 'user_id is required'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            attendee = UserModel.objects.get(user_id=attendee_id)
            event.attendees.remove(attendee)
            return Response({'message': 'Attendee removed successfully'})
        except UserModel.DoesNotExist:
            return Response(
                {'message': 'User not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'message': f'Failed to remove attendee: {str(e)}'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

class EventAttachmentView(APIView):
    """API view for downloading event attachments"""
    permission_classes = [IsAuthenticated]
    
    def get(self, request, event_id):
        """Download an event attachment"""
        try:
            event = CalendarEvent.objects.get(id=event_id, is_active=True)
            
            # Check if user has permission to access this event
            user = request.user
            if not (is_admin(user) or is_support(user) or is_technician(user) or 
                    user == event.created_by or user in event.attendees.all()):
                return Response(
                    {'message': 'You do not have permission to access this event attachment'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            if not event.attachment:
                return Response(
                    {'message': 'No attachment found'}, 
                    status=status.HTTP_404_NOT_FOUND
                )
            
            if os.path.exists(event.attachment.path):
                return FileResponse(event.attachment, as_attachment=True)
            
            return Response(
                {'message': 'File not found on server'}, 
                status=status.HTTP_404_NOT_FOUND
            )
            
        except CalendarEvent.DoesNotExist:
            return Response(
                {'message': 'Event not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {'message': str(e)}, 
                status=status.HTTP_400_BAD_REQUEST
            )

class EventReminderView(APIView):
    permission_classes = [IsAuthenticated]
    
    def post(self, request, event_id):
        try:
            # Check if the event exists
            try:
                event = CalendarEvent.objects.get(id=event_id)
            except CalendarEvent.DoesNotExist:
                return Response({'message': 'Event not found'}, status=status.HTTP_404_NOT_FOUND)
            
            # Make sure the user is the event creator, attendee, or admin/support
            user = request.user
            if not (is_admin(user) or is_support(user) or user == event.created_by or user in event.attendees.all()):
                return Response(
                    {'message': 'You do not have permission to set reminders for this event'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Create the reminder
            data = {
                'event': event_id,
                'user': user.user_id,
                'reminder_type': request.data.get('reminder_type')
            }
            
            # Check if there's already a reminder of the same type for this event/user
            existing_reminder = EventReminder.objects.filter(
                event=event_id,
                user=user.user_id,
                reminder_type=data['reminder_type'],
                sent=False
            ).first()
            
            if existing_reminder:
                return Response(
                    {'message': f'A {existing_reminder.get_reminder_type_display()} reminder already exists for this event'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            serializer = EventReminderSerializer(data=data)
            
            if serializer.is_valid():
                reminder = serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Exception as e:
            print("Error creating event reminder:", str(e))
            return Response(
                {'message': 'Failed to create reminder', 'error': str(e)}, 
                status=status.HTTP_400_BAD_REQUEST
            )
    
    def get(self, request, event_id=None):
        user = request.user
        
        # If a specific event is requested
        if event_id:
            try:
                event = CalendarEvent.objects.get(id=event_id)
                
                # Check permissions
                if not (is_admin(user) or is_support(user) or user == event.created_by or user in event.attendees.all()):
                    return Response(
                        {'message': 'You do not have permission to view reminders for this event'}, 
                        status=status.HTTP_403_FORBIDDEN
                    )
                
                reminders = EventReminder.objects.filter(event=event_id, user=user.user_id, sent=False)
                serializer = EventReminderSerializer(reminders, many=True)
                return Response(serializer.data, status=status.HTTP_200_OK)
                
            except CalendarEvent.DoesNotExist:
                return Response({'message': 'Event not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Get all event reminders for the user
        else:
            # Only support staff and event creators/attendees can view their reminders
            if not (is_admin(user) or is_support(user)):
                # Get events where user is creator or attendee
                user_events = CalendarEvent.objects.filter(
                    models.Q(created_by=user) | models.Q(attendees=user)
                ).values_list('id', flat=True)
                
                reminders = EventReminder.objects.filter(
                    user=user.user_id, 
                    event__id__in=user_events,
                    sent=False
                )
            else:
                reminders = EventReminder.objects.filter(user=user.user_id, sent=False)
            
            serializer = EventReminderSerializer(reminders, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
    
    def delete(self, request, reminder_id):
        try:
            reminder = EventReminder.objects.get(id=reminder_id)
            
            # Check if user is authorized to delete this reminder
            if reminder.user.user_id != request.user.user_id and not is_admin(request.user):
                return Response(
                    {'message': 'You do not have permission to delete this reminder'}, 
                    status=status.HTTP_403_FORBIDDEN
                )
            
            reminder.delete()
            return Response({'message': 'Event reminder deleted successfully'}, status=status.HTTP_200_OK)
            
        except EventReminder.DoesNotExist:
            return Response({'message': 'Event reminder not found'}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'message': str(e)}, status=status.HTTP_400_BAD_REQUEST)

def send_event_reminder_emails():
    """
    Function to be called by a scheduler to send event reminder emails
    """
    from datetime import datetime
    from .utils import send_event_reminder_email
    
    now = datetime.now()
    results = {
        'checked': 0,
        'sent': 0,
        'failed': 0,
        'errors': []
    }
    
    try:
        # Get all unsent reminders that are due
        due_reminders = EventReminder.objects.filter(
            scheduled_time__lte=now,
            sent=False
        ).select_related('event', 'user')
        
        results['checked'] = due_reminders.count()
        print(f"Found {due_reminders.count()} event reminders due to be sent")
        
        for reminder in due_reminders:
            try:
                event = reminder.event
                user = reminder.user
                
                # Skip if event is no longer active
                if not event.is_active:
                    reminder.sent = True
                    reminder.save()
                    continue
                
                # Get user's email - if not available, skip
                if not hasattr(user, 'email') or not user.email:
                    error_msg = f"User {user.user_id} has no valid email address"
                    print(error_msg)
                    results['errors'].append(error_msg)
                    results['failed'] += 1
                    continue
                
                # Send email
                try:
                    success = send_event_reminder_email(event, user, reminder.reminder_type)
                    
                    if success:
                        # Mark reminder as sent
                        reminder.sent = True
                        reminder.save()
                        results['sent'] += 1
                        print(f"Sent event reminder email for event #{event.id} to {user.email}")
                    else:
                        results['failed'] += 1
                        
                except Exception as e:
                    error_msg = f"Failed to send event reminder email to {user.email}: {str(e)}"
                    print(error_msg)
                    results['errors'].append(error_msg)
                    results['failed'] += 1
                    # Don't mark as sent if it fails
                    
            except Exception as inner_e:
                error_msg = f"Error processing event reminder ID {reminder.id}: {str(inner_e)}"
                print(error_msg)
                results['errors'].append(error_msg)
                results['failed'] += 1
        
        return results
    except Exception as e:
        error_msg = f"Error in send_event_reminder_emails: {str(e)}"
        print(error_msg)
        results['errors'].append(error_msg)
        return results

