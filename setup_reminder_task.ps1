# Setup Windows Task Scheduler for ticket reminders
# Run this script as Administrator

param(
    [switch]$Hourly = $false,
    [switch]$Test = $false
)

# Get the current directory
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Definition
$batchFile = Join-Path -Path $scriptPath -ChildPath "run_reminders.bat"

# Determine task schedule
if ($Test) {
    $taskName = "TicketReminderTest"
    $interval = (New-TimeSpan -Minutes 5)
    $scheduleText = "every 5 minutes (TEST MODE)"
} elseif ($Hourly) {
    $taskName = "TicketReminderHourly"
    $interval = (New-TimeSpan -Hours 1)
    $scheduleText = "hourly"
} else {
    $taskName = "TicketReminderDaily"
    $scheduleText = "daily at 9 AM"
}

Write-Host "Setting up task to run $scheduleText..." -ForegroundColor Cyan

# Create the action to run the batch file
$action = New-ScheduledTaskAction -Execute $batchFile

# Create the trigger based on schedule type
if ($Test -or $Hourly) {
    # For test or hourly mode, use a repetition trigger
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval $interval
} else {
    # For daily mode, run at 9 AM
    $trigger = New-ScheduledTaskTrigger -Daily -At "09:00"
}

# Set up the settings (don't stop if idle, etc.)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -DontStopOnIdleEnd

# Try to create or update the task
try {
    # Check if task already exists
    $existingTask = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

    if ($existingTask) {
        # Update existing task
        Write-Host "Task '$taskName' already exists. Updating..." -ForegroundColor Yellow
        Set-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings
    } else {
        # Create new task
        Write-Host "Creating new task '$taskName'..." -ForegroundColor Green
        Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $trigger -Settings $settings
    }

    Write-Host "Task setup complete!" -ForegroundColor Green
    Write-Host "Reminder emails will be checked and sent $scheduleText" -ForegroundColor Green
    
    # Show how to run manually
    Write-Host "`nTo run the reminder check manually, double-click on run_reminders.bat" -ForegroundColor Cyan
} catch {
    Write-Host "Error: $_" -ForegroundColor Red
    Write-Host "`nTo run reminders manually, double-click on run_reminders.bat" -ForegroundColor Yellow
} 