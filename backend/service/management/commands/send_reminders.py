from django.core.management.base import BaseCommand
from service.views import send_reminder_emails
import logging
import sys
import os
from datetime import datetime

class Command(BaseCommand):
    help = 'Send reminder emails for tickets'

    def handle(self, *args, **options):
        # Set up logging to both file and console
        log_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), 'logs')
        if not os.path.exists(log_dir):
            os.makedirs(log_dir)
            
        log_file = os.path.join(log_dir, 'reminders.log')
        
        # Configure logging
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(levelname)s - %(message)s',
            handlers=[
                logging.FileHandler(log_file),
                logging.StreamHandler(sys.stdout)
            ]
        )
        
        # Log start time
        now = datetime.now()
        self.stdout.write(f"Starting reminder check at {now.strftime('%Y-%m-%d %H:%M:%S')}")
        logging.info(f"Starting reminder check at {now.strftime('%Y-%m-%d %H:%M:%S')}")
        
        try:
            # Call the reminder function
            result = send_reminder_emails()
            
            if result and 'sent' in result and result['sent'] > 0:
                message = f"Successfully sent {result['sent']} reminder emails"
                self.stdout.write(self.style.SUCCESS(message))
                logging.info(message)
            else:
                message = "No reminders needed to be sent"
                self.stdout.write(self.style.SUCCESS(message))
                logging.info(message)
                
        except Exception as e:
            error_message = f"Error sending reminders: {str(e)}"
            self.stdout.write(self.style.ERROR(error_message))
            logging.error(error_message)
            
        # Log completion
        self.stdout.write(f"Reminder check completed at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        logging.info(f"Reminder check completed at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}") 