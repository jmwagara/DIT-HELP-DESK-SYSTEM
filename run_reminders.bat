@echo off
echo ================================================
echo Reminder System - Sending due reminders...
echo ================================================
echo.

cd /d %~dp0
cd backend

:: Activate the virtual environment
call venv\Scripts\activate.bat

echo Starting ticket reminders...
python manage.py send_reminders

set TICKET_RESULT=%ERRORLEVEL%

echo.
echo Starting event reminders...
python manage.py send_event_reminders

set EVENT_RESULT=%ERRORLEVEL%

echo.
echo ================================================
echo Reminder System Summary
echo ================================================

if %TICKET_RESULT% EQU 0 (
    echo ✓ Ticket reminders check completed successfully.
) else (
    echo ✗ Error occurred during ticket reminder check.
)

if %EVENT_RESULT% EQU 0 (
    echo ✓ Event reminders check completed successfully.
) else (
    echo ✗ Error occurred during event reminder check.
)

echo.
echo Check the log files for details:
echo - Ticket reminders: logs/reminders.log
echo - Event reminders: logs/event_reminders.log
echo.
echo You can add this batch file to Windows Task Scheduler to run automatically
echo.
pause 