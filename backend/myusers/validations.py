from django.core.exceptions import ValidationError
from django.contrib.auth import get_user_model
UserModel = get_user_model()

def custom_validation(data):
    email = data['email'].strip()
    username = data.get('username', '').strip()
    password = data['password'].strip()
    phone_number = data.get('phone_number', '').strip()
    first_name = data.get('first_name', '').strip()
    last_name = data.get('last_name', '').strip()
    regno = data.get('regno', '').strip()
    department = data.get('department', '').strip()
    ##
    if not email or UserModel.objects.filter(email=email).exists():
        raise ValidationError('Choose another email')
    ##
    if not password or len(password) < 8:
        raise ValidationError('Choose another password, min 8 characters')
    ##
    if not username:
        raise ValidationError('Choose another username')

    return data


def validate_email(data):
    email = data['email'].strip()
    if not email:
        raise ValidationError('An email is needed')
    return True

def validate_username(data):
    username = data['username'].strip()
    if not username:
        raise ValidationError('cChoose another username')
    return True

def validate_password(data):
    password = data['password'].strip()
    if not password:
        raise ValidationError('A password is needed')
    return True