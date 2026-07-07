from django.utils import timezone
from django.db import models
import uuid
from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser, PermissionsMixin, Group

class MyUserManager(BaseUserManager):
    def create_user(self, email, password, is_staff=False, is_active=True, **extra_fields):
        if not email:
            raise ValueError('Users must have an email address')

        email = self.normalize_email(email)
        user = self.model(email=email, is_active=is_active, is_staff=is_staff, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        extra_fields.setdefault('is_approved', True)
        
        # Prompt for phone_number if not provided
        if 'phone_number' not in extra_fields:
            phone_number = input("Please enter phone number for superuser: ")
            extra_fields['phone_number'] = phone_number
            
        # Prompt for first_name if not provided
        if 'first_name' not in extra_fields:
            first_name = input("Please enter first name for superuser: ")
            extra_fields['first_name'] = first_name
            
        # Prompt for last_name if not provided
        if 'last_name' not in extra_fields:
            last_name = input("Please enter last name for superuser: ")
            extra_fields['last_name'] = last_name

        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')

        user = self.create_user(email, password, **extra_fields)
        
        # Add the user to the 'admin' group
        admin_group, created = Group.objects.get_or_create(name='admin')
        user.groups.add(admin_group)
        
        return user

class AppUser(AbstractUser):
    user_id = models.AutoField(primary_key=True)
    email = models.EmailField(max_length=50, unique=True)
    username = None
    phone_number = models.CharField(max_length=15, unique=True)
    first_name = models.CharField(max_length=30, blank=False)
    last_name = models.CharField(max_length=30, blank=False)
    regno = models.CharField(max_length=20, blank=True)
    
    DEPARTMENT_CHOICES = [
        ('CS', 'Computer Studies Department'),
        ('ETE', 'Electronics and Telecommunication Department'),
        ('ELE', 'Electrical Department'),
        ('CIV', 'Civil Department'),
        ('LAB', 'Laboratory Science Department'),
    ]
    department = models.CharField(max_length=5, choices=DEPARTMENT_CHOICES, default='IT')
    date_joined = models.DateTimeField(default=timezone.now)
    is_approved = models.BooleanField(default=False)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['phone_number', 'first_name', 'last_name']
    RETURN_ID_IN_API_RESPONSE = True

    objects = MyUserManager()

    def __str__(self):
        return self.email

    class Meta:
        ordering = ("email",)

    def activate_user(self):
        self.is_verified = True
        self.save()

    def approve_user(self):
        self.is_approved = True
        self.is_active = True
        self.save()
