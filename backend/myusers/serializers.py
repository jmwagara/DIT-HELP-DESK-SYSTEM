from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework.exceptions import AuthenticationFailed
from rest_framework import serializers
from .models import *
from django.contrib.auth.models import Group
from djoser.serializers import UserCreateSerializer, UserSerializer
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.conf import settings
import uuid

UserModel = get_user_model()

class UserCreaterSerializer(UserCreateSerializer):
    user_group = serializers.CharField(write_only=True)
    activation_token = serializers.CharField(read_only=True)

    class Meta(UserCreateSerializer.Meta):
        fields =['email', 'password', 'regno', 'phone_number', 'first_name', 'last_name', 'department', 'user_group', 'activation_token']

    def validate(self, attrs):
        """Remove user_group before validation"""
        self.user_group = attrs.pop("user_group", None)  # Store it separately
        print(f"Received user_group: {self.user_group}")
        return super().validate(attrs)
    
    def create(self, validated_data):
        print("Starting user creation process")
        user = super().create(validated_data)
        if hasattr(self, 'user_group') and self.user_group:
            print(f"User group from request: {self.user_group}")
            # Get all available groups for debugging
            all_groups = Group.objects.all()
            print(f"Available groups in database: {[g.name for g in all_groups]}")
            
            # Try to find the group
            group = Group.objects.filter(name=self.user_group).first()
            print(f"Found group: {group}")
            
            if not group:
                error_msg = f"Group '{self.user_group}' not found. Available groups are: {[g.name for g in all_groups]}"
                print(error_msg)
                raise serializers.ValidationError(error_msg)
            
            user.groups.add(group)
            print(f"Added user to group: {group.name}")
        else:
            print("No user_group provided or attribute not set")

        # Generate activation token
        token = str(uuid.uuid4())
        self.activation_token = token

        # Prepare email context
        context = {
            'user': user,
            'site_name': settings.SITE_NAME,
            'protocol': 'http' if settings.DEBUG else 'https',
            'domain': settings.DOMAIN,
            'uid': user.user_id,
            'token': token,
        }

        # Render email template
        email_html_message = render_to_string('email/activation.html', context)
        
        # Send activation email
        try:
            send_mail(
                subject='Account Activation',
                message='Please activate your account by clicking the link in the email.',
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                html_message=email_html_message,
                fail_silently=False,
            )
            print(f"Activation email sent to {user.email}")
        except Exception as e:
            print(f"Error sending activation email: {str(e)}")
            # Don't raise the error, just log it
        
        return user

class CurrentUserSerializer(UserSerializer):
    groups = serializers.StringRelatedField(many=True, read_only=True)
    class Meta(UserSerializer.Meta):
        fields = ('user_id', 'email', 'phone_number', 'first_name', 'last_name', 'department', 'regno', 'groups', 'is_approved', 'is_active')


class UsersSerializer(UserSerializer):
    groups = serializers.StringRelatedField(many=True, read_only=True)
    is_approved = serializers.BooleanField(required=False)
    is_active = serializers.BooleanField(required=False)

    class Meta(UserSerializer.Meta):
        # model = UserModel
        fields = ('user_id', 'email', 'phone_number', 'first_name', 'last_name', 'department', 'regno', 'groups', 'is_approved', 'is_active')

    def update(self, instance, validated_data):
        # Allow only admin users to change isApproved and is_active fields
        if "is_approved" in validated_data or "is_active" in validated_data:
            request = self.context["request"]
            if not request.user.is_staff:  # Only admins can update these fields
                raise serializers.ValidationError(
                    {"error": "Only admins can update approval and verification status."}
                )
            
            # If a user is approved, they should also be active
            if validated_data.get('is_approved', False):
                validated_data['is_active'] = True

        return super().update(instance, validated_data)

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        data = super().validate(attrs)

        if not self.user.is_approved:
            raise AuthenticationFailed("Your account is not approved yet.", code="not_approved")

        return data
    