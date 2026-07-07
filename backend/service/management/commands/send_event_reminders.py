from django.core.management.base import BaseCommand
from service.views import send_event_reminder_emails
import logging
import sys
import os
from datetime import datetime

class Command(BaseCommand):
    help = 'Send reminder emails for calendar events'

    def handle(self, *args, **options):
        # Set up logging to both file and console
        log_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), 'logs')
        if not os.path.exists(log_dir):
            os.makedirs(log_dir)
            
        log_file = os.path.join(log_dir, 'event_reminders.log')
        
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
        self.stdout.write(f"Starting event reminder check at {now.strftime('%Y-%m-%d %H:%M:%S')}")
        logging.info(f"Starting event reminder check at {now.strftime('%Y-%m-%d %H:%M:%S')}")
        
        try:
            # Call the event reminder function
            result = send_event_reminder_emails()
            
            if result and 'sent' in result and result['sent'] > 0:
                message = f"Successfully sent {result['sent']} event reminder emails"
                self.stdout.write(self.style.SUCCESS(message))
                logging.info(message)
            else:
                message = "No event reminders needed to be sent"
                self.stdout.write(self.style.SUCCESS(message))
                logging.info(message)
                
            # Log detailed results
            if result:
                details = f"Checked: {result.get('checked', 0)}, Sent: {result.get('sent', 0)}, Failed: {result.get('failed', 0)}"
                self.stdout.write(details)
                logging.info(details)
                
                # Log any errors
                if result.get('errors'):
                    for error in result['errors']:
                        self.stdout.write(self.style.WARNING(f"Warning: {error}"))
                        logging.warning(error)
                
        except Exception as e:
            error_message = f"Error sending event reminders: {str(e)}"
            self.stdout.write(self.style.ERROR(error_message))
            logging.error(error_message)
            
        # Log completion
        self.stdout.write(f"Event reminder check completed at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        logging.info(f"Event reminder check completed at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}") 