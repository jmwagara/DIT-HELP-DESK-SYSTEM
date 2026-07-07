@echo off
cd /d C:\Users\Admin\desktop\fyp-project\backend
echo %date% %time% - Starting ticket reminders... >> C:\Users\Admin\desktop\fyp-project\logs\reminder_task.log
C:\Python312\python.exe manage.py send_reminders >> C:\Users\Admin\desktop\fyp-project\logs\reminder_task.log 2>&1
echo %date% %time% - Starting event reminders... >> C:\Users\Admin\desktop\fyp-project\logs\reminder_task.log
C:\Python312\python.exe manage.py send_event_reminders >> C:\Users\Admin\desktop\fyp-project\logs\reminder_task.log 2>&1
echo %date% %time% - Reminder checks completed. >> C:\Users\Admin\desktop\fyp-project\logs\reminder_task.log
