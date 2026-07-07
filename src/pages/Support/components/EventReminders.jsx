import React, { useState } from "react";
import { Bell, Plus, X, Clock } from "lucide-react";
import "../styles/EventReminders.css";

const REMINDER_PRESETS = [
  { value: 5, label: "5 minutes before" },
  { value: 10, label: "10 minutes before" },
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
  { value: 120, label: "2 hours before" },
  { value: 1440, label: "1 day before" },
  { value: 10080, label: "1 week before" },
];

const EventReminders = ({ reminders = [], onChange }) => {
  const [showPresets, setShowPresets] = useState(false);
  const [customTime, setCustomTime] = useState(15);
  const [customUnit, setCustomUnit] = useState("minutes");

  const addPresetReminder = (minutes) => {
    if (!reminders.includes(minutes)) {
      onChange([...reminders, minutes].sort((a, b) => a - b));
    }
    setShowPresets(false);
  };

  const addCustomReminder = () => {
    const multiplier = customUnit === "hours" ? 60 : customUnit === "days" ? 1440 : 1;
    const minutes = customTime * multiplier;

    if (minutes > 0 && !reminders.includes(minutes)) {
      onChange([...reminders, minutes].sort((a, b) => a - b));
    }
    setCustomTime(15);
    setCustomUnit("minutes");
  };

  const removeReminder = (minutesToRemove) => {
    onChange(reminders.filter((minutes) => minutes !== minutesToRemove));
  };

  const formatReminderTime = (minutes) => {
    if (minutes < 60) {
      return `${minutes} minute${minutes !== 1 ? "s" : ""} before`;
    } else if (minutes < 1440) {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return `${hours} hour${hours !== 1 ? "s" : ""}${
        remainingMinutes > 0 ? ` ${remainingMinutes} min` : ""
      } before`;
    } else {
      const days = Math.floor(minutes / 1440);
      const remainingHours = Math.floor((minutes % 1440) / 60);
      return `${days} day${days !== 1 ? "s" : ""}${
        remainingHours > 0 ? ` ${remainingHours} hour${remainingHours !== 1 ? "s" : ""}` : ""
      } before`;
    }
  };

  return (
    <div className="event-reminders">
      <div className="reminders-header">
        <div className="header-content">
          <Bell className="header-icon" size={18} />
          <h4 className="reminders-title">Event Reminders</h4>
        </div>
        <div className="reminder-count">
          {reminders.length} reminder{reminders.length !== 1 ? "s" : ""}
        </div>
      </div>

      {reminders.length > 0 && (
        <div className="reminders-list">
          {reminders.map((minutes, index) => (
            <div key={index} className="reminder-item">
              <Clock className="reminder-icon" size={14} />
              <span className="reminder-text">{formatReminderTime(minutes)}</span>
              <button
                className="remove-reminder-btn"
                onClick={() => removeReminder(minutes)}
                title="Remove reminder"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="add-reminder-section">
        <button className="preset-reminders-btn" onClick={() => setShowPresets(!showPresets)}>
          <Plus size={16} />
          Quick Add
        </button>

        {showPresets && (
          <div className="presets-dropdown">
            {REMINDER_PRESETS.map((preset) => (
              <button
                key={preset.value}
                className="preset-option"
                onClick={() => addPresetReminder(preset.value)}
                disabled={reminders.includes(preset.value)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        <div className="custom-reminder">
          <div className="custom-inputs">
            <input
              type="number"
              min="1"
              max="999"
              value={customTime}
              onChange={(e) => setCustomTime(Math.max(1, parseInt(e.target.value) || 1))}
              className="time-input"
            />
            <select
              value={customUnit}
              onChange={(e) => setCustomUnit(e.target.value)}
              className="unit-select"
            >
              <option value="minutes">minutes</option>
              <option value="hours">hours</option>
              <option value="days">days</option>
            </select>
          </div>
          <button className="add-custom-btn" onClick={addCustomReminder}>
            <Plus size={14} />
            Add
          </button>
        </div>
      </div>

      {reminders.length === 0 && (
        <div className="no-reminders">
          <Bell className="no-reminders-icon" size={24} />
          <p>No reminders set</p>
          <small>Add reminders to get notified before this event starts</small>
        </div>
      )}
    </div>
  );
};

export default EventReminders;
