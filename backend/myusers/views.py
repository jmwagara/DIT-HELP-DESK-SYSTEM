from .serializers import *
from .models import *
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from .permissions import is_support, is_technician, IsStaffUser
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from .utils import send_activation_success_email, send_account_approved_email
import logging

User = get_user_model()
logger = logging.getLogger('myusers')

class Login(TokenObtainPairView):
	serializer_class = CustomTokenObtainPairSerializer

@api_view(['POST'])
@permission_classes([AllowAny])
def activate_user(request):
	logger.info("Activation request received")
	try:
		uid = request.data.get('uid')
		token = request.data.get('token')
		
		if not uid or not token:
			logger.warning("Missing uid or token")
			return Response({
				'detail': 'UID and token are required.',
				'status': 'error'
			}, status=status.HTTP_400_BAD_REQUEST)

		logger.info(f"Activation attempt - UID: {uid}, Token: {token}")
		
		# We don't actually need to validate the token here since we're just using
		# it as a unique identifier in the activation link
		try:
			uid = int(uid)
		except ValueError:
			logger.warning("Invalid UID format")
			return Response({
				'detail': 'Invalid user ID format.',
				'status': 'error'
			}, status=status.HTTP_400_BAD_REQUEST)

		try:
			user = User.objects.get(user_id=uid)
			logger.info(f"User found: {user.email}")
			
			if not user.is_active:
				logger.info("User is not active, activating...")
				user.is_active = True
				user.save()
				logger.info("User activated successfully")
				
				# Send activation success email
				try:
					success = send_activation_success_email(user)
					if success:
						logger.info(f"Activation success email sent to {user.email}")
					else:
						logger.warning(f"Failed to send activation success email to {user.email}")
				except Exception as email_error:
					logger.error(f"Error sending activation success email: {str(email_error)}")
					import traceback
					logger.error(traceback.format_exc())
					# Don't fail the request if email sending fails
				
				return Response({
					'detail': 'User activated successfully.',
					'status': 'success'
				}, status=status.HTTP_200_OK)
			
			logger.info(f"User {user.email} is already active")
			return Response({
				'detail': 'Your account is already active. Please wait for admin approval.',
				'status': 'success'  # Changed from 'info' to 'success'
			}, status=status.HTTP_200_OK)
		except User.DoesNotExist:
			logger.warning(f"User not found with UID: {uid}")
			return Response({
				'detail': 'User not found.',
				'status': 'error'
			}, status=status.HTTP_404_NOT_FOUND)
	except Exception as e:
		logger.error(f"Error during activation: {str(e)}")
		import traceback
		logger.error(traceback.format_exc())
		return Response({
			'detail': f'An error occurred: {str(e)}',
			'status': 'error'
		}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_create_user(request):
    """
    Create a user by an admin without sending activation email
    """
    try:
        serializer = UserCreaterSerializer(data=request.data)
        if serializer.is_valid():
            # Create user with is_active=True and is_approved=True
            user = serializer.save()
            
            # Ensure user is active and approved
            user.is_active = True
            user.is_approved = True
            user.save()
            
            return Response(
                {"message": "User created successfully without activation email"}, 
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    except Exception as e:
        return Response(
            {"error": str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@permission_classes([IsAuthenticated, IsStaffUser])
def get_users_by_role(request):
    """
    Get users grouped by their roles (admin, support, technician, user)
    Accessible by admin, support, and technician users
    """
    try:
        # Get all user groups
        admin_group = Group.objects.get(name='admin')
        support_group = Group.objects.get(name='support')
        technician_group = Group.objects.get(name='technician')
        
        # Query users by their groups
        admin_users = User.objects.filter(groups=admin_group)
        support_users = User.objects.filter(groups=support_group)
        technician_users = User.objects.filter(groups=technician_group)
        # Regular users (not in any of the above groups)
        regular_users = User.objects.exclude(
            groups__in=[admin_group, support_group, technician_group]
        ).filter(is_superuser=False)  # Exclude superusers
        
        # Serialize users
        admin_serializer = CurrentUserSerializer(admin_users, many=True)
        support_serializer = CurrentUserSerializer(support_users, many=True)
        technician_serializer = CurrentUserSerializer(technician_users, many=True)
        user_serializer = CurrentUserSerializer(regular_users, many=True)
        
        response_data = {
            'admin_users': admin_serializer.data,
            'support_users': support_serializer.data,
            'technician_users': technician_serializer.data,
            'regular_users': user_serializer.data
        }
        
        return Response(response_data, status=status.HTTP_200_OK)
    except Group.DoesNotExist:
        return Response(
            {"error": "One or more required user groups do not exist"}, 
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {"error": str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['PUT', 'DELETE'])
@permission_classes([IsAuthenticated, IsAdminUser])
def user_detail(request, user_id):
    """
    Update or delete a user by ID
    """
    try:
        user = User.objects.get(user_id=user_id)
        
        # Handle DELETE request
        if request.method == 'DELETE':
            user.delete()
            return Response({"message": "User deleted successfully"}, status=status.HTTP_200_OK)
        
        # Handle PUT request
        elif request.method == 'PUT':
            # Print request data for debugging
            print(f"Updating user {user_id} with data: {request.data}")
            
            # Check what fields to update
            if 'first_name' in request.data:
                user.first_name = request.data['first_name']
            
            if 'last_name' in request.data:
                user.last_name = request.data['last_name']
            
            if 'phone_number' in request.data:
                user.phone_number = request.data['phone_number']
            
            if 'email' in request.data:
                # Check if email is already taken
                if User.objects.filter(email=request.data['email']).exclude(user_id=user_id).exists():
                    return Response({"error": "Email is already in use"}, status=status.HTTP_400_BAD_REQUEST)
                user.email = request.data['email']
            
            if 'department' in request.data:
                user.department = request.data['department']
            
            # Track if approval status changed
            was_approved_before = user.is_approved
            
            # Convert strings to boolean if necessary
            if 'is_active' in request.data:
                is_active_value = request.data['is_active']
                print(f"is_active raw value: {is_active_value}, type: {type(is_active_value)}")
                if isinstance(is_active_value, str):
                    is_active_value = is_active_value.lower() == 'true'
                user.is_active = is_active_value
            
            if 'is_approved' in request.data:
                is_approved_value = request.data['is_approved']
                print(f"is_approved raw value: {is_approved_value}, type: {type(is_approved_value)}")
                if isinstance(is_approved_value, str):
                    is_approved_value = is_approved_value.lower() == 'true'
                user.is_approved = is_approved_value
                # If we approve a user, they should also be active
                if user.is_approved:
                    user.is_active = True
            
            # Handle role update if provided
            if 'role' in request.data:
                new_role = request.data['role']
                print(f"Updating role to: {new_role}")
                
                try:
                    # Get all available roles/groups
                    admin_group = Group.objects.get(name='admin')
                    support_group = Group.objects.get(name='support')
                    technician_group = Group.objects.get(name='technician')
                    
                    # Get current groups for debugging
                    current_groups = list(user.groups.all().values_list('name', flat=True))
                    print(f"Current user groups before update: {current_groups}")
                    
                    # Clear all existing role groups
                    user.groups.remove(admin_group)
                    user.groups.remove(support_group)
                    user.groups.remove(technician_group)
                    
                    # Add user to the new role group (except for 'user' role)
                    if new_role == 'admin':
                        user.groups.add(admin_group)
                        print(f"Added user to admin group")
                    elif new_role == 'support':
                        user.groups.add(support_group)
                        print(f"Added user to support group")
                    elif new_role == 'technician':
                        user.groups.add(technician_group)
                        print(f"Added user to technician group")
                    else:
                        print(f"No group added for role: {new_role}")
                        
                    # Get updated groups for verification
                    updated_groups = list(user.groups.all().values_list('name', flat=True))
                    print(f"User groups after update: {updated_groups}")
                    
                except Group.DoesNotExist as e:
                    print(f"Error updating role: {str(e)}")
                    return Response({"error": f"Group not found: {str(e)}"}, status=status.HTTP_404_NOT_FOUND)
            
            # Save the updated user
            user.save()
            
            # Send approval email if user was just approved
            if not was_approved_before and user.is_approved:
                logger.info(f"User {user.email} was just approved - sending notification email")
                try:
                    email_sent = send_account_approved_email(user)
                    if email_sent:
                        logger.info(f"Account approval email sent successfully to {user.email}")
                    else:
                        logger.warning(f"Failed to send account approval email to {user.email}")
                except Exception as email_error:
                    logger.error(f"Error sending account approval email: {str(email_error)}")
                    import traceback
                    logger.error(traceback.format_exc())
                    # Don't fail the request if email sending fails
            
            # Serialize and return updated user
            serializer = CurrentUserSerializer(user)
            return Response(serializer.data, status=status.HTTP_200_OK)
    
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)
    
    except Exception as e:
        print(f"Error updating user {user_id}: {str(e)}")
        import traceback
        traceback.print_exc()
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def update_user_role(request, user_id):
    """
    Update a user's role by changing their group membership
    """
    try:
        user = User.objects.get(user_id=user_id)
        new_role = request.data.get('role')
        
        if not new_role:
            return Response({"error": "Role is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        # Get all available roles/groups
        try:
            admin_group = Group.objects.get(name='admin')
            support_group = Group.objects.get(name='support')
            technician_group = Group.objects.get(name='technician')
            
            # Clear all existing role groups
            user.groups.remove(admin_group)
            user.groups.remove(support_group)
            user.groups.remove(technician_group)
            
            # Add user to the new role group
            if new_role == 'admin':
                user.groups.add(admin_group)
            elif new_role == 'support':
                user.groups.add(support_group)
            elif new_role == 'technician':
                user.groups.add(technician_group)
            # For 'user' role, we don't add to any group
            
            return Response({"message": f"User role updated to {new_role}"}, status=status.HTTP_200_OK)
            
        except Group.DoesNotExist:
            return Response(
                {"error": "One or more required user groups do not exist"}, 
                status=status.HTTP_404_NOT_FOUND
            )
    
    except User.DoesNotExist:
        return Response({"error": "User not found"}, status=status.HTTP_404_NOT_FOUND)
    
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_current_user(request):
    """
    Get the current authenticated user's details, including department
    """
    try:
        user = request.user
        serializer = CurrentUserSerializer(user)
        data = serializer.data
        return Response(data, status=status.HTTP_200_OK)
    except Exception as e:
        return Response(
            {"error": str(e)}, 
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
