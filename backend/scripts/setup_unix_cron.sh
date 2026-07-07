#!/bin/bash
# Script to set up a cron job for sending ticket reminders on Unix-like systems

# Default to daily schedule
SCHEDULE="daily"

# Parse arguments
while [[ $# -gt 0 ]]; do
  case $1 in
    --hourly)
      SCHEDULE="hourly"
      shift
      ;;
    --daily)
      SCHEDULE="daily"
      shift
      ;;
    *)
      echo "Unknown option: $1"
      echo "Usage: $0 [--hourly|--daily]"
      exit 1
      ;;
  esac
done

# Get the project directory
PROJECT_DIR=$(cd "$(dirname "$0")/../.." && pwd)
PYTHON_EXECUTABLE=$(which python3 || which python)

# Create logs directory if it doesn't exist
LOGS_DIR="$PROJECT_DIR/logs"
if [ ! -d "$LOGS_DIR" ]; then
  mkdir -p "$LOGS_DIR"
  echo "Created logs directory at $LOGS_DIR"
fi

# Build the command to be added to crontab
COMMAND="cd $PROJECT_DIR && $PYTHON_EXECUTABLE manage.py send_reminders"

# Set cron schedule based on selection
if [ "$SCHEDULE" = "hourly" ]; then
  CRON_SCHEDULE="0 * * * *"  # Run at the start of every hour
  SCHEDULE_TEXT="hourly"
else
  CRON_SCHEDULE="0 9 * * *"  # Run at 9 AM every day
  SCHEDULE_TEXT="daily (9 AM)"
fi

CRON_JOB="$CRON_SCHEDULE $COMMAND >> $LOGS_DIR/cron.log 2>&1"

# Check if crontab is available
if ! command -v crontab &> /dev/null; then
  echo "Error: crontab command not found. This script requires crontab to be installed."
  exit 1
fi

# Get existing crontab
EXISTING_CRONTAB=$(crontab -l 2>/dev/null)
EXIT_CODE=$?

# If crontab exists and command not already in it
if [ $EXIT_CODE -eq 0 ]; then
  if ! echo "$EXISTING_CRONTAB" | grep -q "$COMMAND"; then
    # Add the new cron job to existing crontab
    echo "$EXISTING_CRONTAB
$CRON_JOB" | crontab -
    echo "Cron job set up to run $SCHEDULE_TEXT"
  else
    echo "Cron job already exists, no changes made."
  fi
else
  # Create new crontab with just our job
  echo "$CRON_JOB" | crontab -
  echo "Cron job set up to run $SCHEDULE_TEXT"
fi

echo "Setup complete!"
echo "The reminder emails will be sent $SCHEDULE_TEXT." 