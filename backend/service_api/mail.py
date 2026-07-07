import ssl
from django.conf import settings
from django.core.mail.backends.smtp import EmailBackend as SMTPBackend

class CustomSMTPBackend(SMTPBackend):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.ssl_context = None
        
    def open(self):
        if self.connection:
            return False
            
        # Create a custom SSL context
        self.ssl_context = ssl.create_default_context()
        
        # Disable certificate verification if configured
        if hasattr(settings, 'EMAIL_SSL_CERTVERIFY') and not settings.EMAIL_SSL_CERTVERIFY:
            self.ssl_context.check_hostname = False
            self.ssl_context.verify_mode = ssl.CERT_NONE
            
        return super().open() 