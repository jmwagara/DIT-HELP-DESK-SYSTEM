from django.core.mail import send_mail
from django.template.loader import render_to_string
from django.conf import settings
import logging
import os
import datetime

# Configure logging
log_dir = os.path.join(settings.BASE_DIR, 'logs')
if not os.path.exists(log_dir):
    os.makedirs(log_dir)

logger = logging.getLogger('myusers')
logger.setLevel(logging.DEBUG)

# File handler
log_file = os.path.join(log_dir, f'myusers_{datetime.datetime.now().strftime("%Y%m%d")}.log')
file_handler = logging.FileHandler(log_file)
file_handler.setLevel(logging.DEBUG)

# Console handler
console_handler = logging.StreamHandler()
console_handler.setLevel(logging.INFO)

# Format for the logs
formatter = logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s')
file_handler.setFormatter(formatter)
console_handler.setFormatter(formatter)

# Add the handlers to the logger
logger.addHandler(file_handler)
logger.addHandler(console_handler)

def send_activation_email(user, activation_url):
    """
    Send an activation email to the user with the provided activation URL
    """
    try:
        logger.info(f"Sending activation email to {user.email}")
        
        context = {
            'user': user,
            'protocol': 'http' if settings.DEBUG else 'https',
            'domain': settings.DOMAIN,
            'url': activation_url,
            'site_name': settings.SITE_NAME,
        }
        
        email_html_message = render_to_string('email/activation.html', context)
        
        send_mail(
            subject='Account Activation',
            message='Please activate your account',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=email_html_message,
            fail_silently=False,
        )
        logger.info(f"Activation email sent successfully to {user.email}")
        return True
    except Exception as e:
        logger.error(f"Error sending activation email to {user.email}: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        return False

def send_activation_success_email(user):
    """
    Send an email notifying the user that their account has been successfully activated
    """
    try:
        logger.info(f"Sending activation success email to {user.email}")
        
        context = {
            'user': user,
            'protocol': 'http' if settings.DEBUG else 'https',
            'domain': settings.DOMAIN,
            'site_name': settings.SITE_NAME,
        }
        
        email_html_message = render_to_string('email/activation_success.html', context)
        
        send_mail(
            subject='Account Activation Successful',
            message='Your account has been successfully activated',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=email_html_message,
            fail_silently=False,
        )
        logger.info(f"Activation success email sent successfully to {user.email}")
        return True
    except Exception as e:
        logger.error(f"Error sending activation success email to {user.email}: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        return False

def send_account_approved_email(user):
    """
    Send an email notifying the user that their account has been approved by an admin
    """
    try:
        logger.info(f"Sending approval email to {user.email}")
        
        context = {
            'user': user,
            'protocol': 'http' if settings.DEBUG else 'https',
            'domain': settings.DOMAIN,
            'site_name': settings.SITE_NAME,
        }
        
        logger.debug(f"Email context: {context}")
        
        # Check if the template exists
        try:
            email_html_message = render_to_string('email/account_approved.html', context)
            logger.debug("Template rendered successfully")
        except Exception as template_error:
            logger.error(f"Error rendering template: {str(template_error)}")
            raise template_error
        
        logger.info("Attempting to send email...")
        send_mail(
            subject='Your Account Has Been Approved',
            message='Your account has been approved by an administrator',
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            html_message=email_html_message,
            fail_silently=False,
        )
        logger.info(f"Approval email sent successfully to {user.email}")
        return True
    except Exception as e:
        logger.error(f"Error in send_account_approved_email: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        return False 