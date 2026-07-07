@echo off
echo ================================================
echo Checking Event Reminder System Setup
echo ================================================
echo.

cd /d %~dp0
echo Current directory: %CD%

echo.
echo Checking for virtual environment...
if exist myvenv\Scripts\activate.bat (
    echo ✓ Found virtual environment at myvenv\Scripts\activate.bat
) else if exist venv\Scripts\activate.bat (
    echo ✓ Found virtual environment at venv\Scripts\activate.bat
    echo Note: Update run_reminders.bat to use 'venv' instead of 'myvenv'
) else if exist env\Scripts\activate.bat (
    echo ✓ Found virtual environment at env\Scripts\activate.bat  
    echo Note: Update run_reminders.bat to use 'env' instead of 'myvenv'
) else (
    echo ⚠ No virtual environment found. You may need to create one or run without it.
)

echo.
echo Checking backend directory...
if exist backend\ (
    echo ✓ Backend directory found
    if exist backend\manage.py (
        echo ✓ Django manage.py found
    ) else (
        echo ✗ manage.py not found in backend directory
    )
) else (
    echo ✗ Backend directory not found
)

echo.
echo Checking management commands...
if exist backend\service\management\commands\send_reminders.py (
    echo ✓ Ticket reminder command found
) else (
    echo ✗ Ticket reminder command missing
)

if exist backend\service\management\commands\send_event_reminders.py (
    echo ✓ Event reminder command found
) else (
    echo ✗ Event reminder command missing
)

echo.
echo Checking logs directory...
if exist backend\logs\ (
    echo ✓ Logs directory exists
) else (
    echo ⚠ Logs directory missing - will be created automatically
)

echo.
echo ================================================
echo Setup Check Complete
echo ================================================
pause 