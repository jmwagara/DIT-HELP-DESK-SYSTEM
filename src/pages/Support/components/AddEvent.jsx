// src/pages/Support/components/AddEvent.jsx
import React, { useState, useRef } from "react";
import "../styles/AddEvent.css";
import { MdOutlineTitle, MdAccessTimeFilled } from "react-icons/md";
import { CgNotes } from "react-icons/cg";
import { IoPersonSharp, IoCalendarOutline } from "react-icons/io5";
import { FaClock } from "react-icons/fa";
import { AiFillFlag } from "react-icons/ai";

/** COMMON COMPONENTS you'll create in steps 5 & 6 */
import AttendeeSelector from "./AttendeeSelector"; // multi‑select w/ search
import DateTimePicker from "/src/pages/Support/components/common/DateTimePicker.jsx";
import EventReminders from "./EventReminders";

const PRIORITIES = [
  { value: "LOW", label: "Low", color: "#28a745" },
  { value: "MEDIUM", label: "Medium", color: "#ffc107" },
  { value: "HIGH", label: "High", color: "#fd7e14" },
  { value: "URGENT", label: "Urgent", color: "#dc3545" },
];

const DURATION_OPTIONS = [
  { value: 15, label: "15 minutes" },
  { value: 30, label: "30 minutes" },
  { value: 45, label: "45 minutes" },
  { value: 60, label: "1 hour" },
  { value: 90, label: "1.5 hours" },
  { value: 120, label: "2 hours" },
  { value: 180, label: "3 hours" },
  { value: 240, label: "4 hours" },
  { value: 480, label: "8 hours" },
];

const AddEvent = ({ onCancel, onAdd, attendeesList = [], showModal = true }) => {
  /* ──────────────── local state ──────────────── */
  const [title, setTitle] = useState("");
  const [startDT, setStartDT] = useState(null); // JS Date
  const [duration, setDuration] = useState(60); // minutes
  const [priority, setPriority] = useState("MEDIUM");
  const [note, setNote] = useState("");
  const [attendees, setAttendees] = useState([]); // ids
  const [reminders, setReminders] = useState([1440]); // Default: 1 day before (in minutes)
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  /* ──────────────── validation ──────────────── */
  const validate = () => {
    const err = {};
    if (!title.trim()) err.title = "Event title is required";
    if (!startDT) err.date = "Start date & time is required";
    if (title.length > 100) err.title = "Title must be less than 100 characters";
    return err;
  };

  /* ──────────────── handlers ──────────────── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    const err = validate();
    setErrors(err);
    if (Object.keys(err).length) return;

    setLoading(true);
    try {
      const start = new Date(startDT); // ✅ convert if it's a string
      const endDT = new Date(start.getTime() + duration * 60_000);

      const fd = new FormData();
      fd.append("title", title);
      fd.append("start_datetime", start.toISOString());
      fd.append("end_datetime", endDT.toISOString());
      fd.append("priority", priority);
      fd.append("description", note);

      // Handle attendees - send as individual form data entries
      attendees.forEach((attendeeId) => {
        const attendee = attendeesList.find((user) => user.id === attendeeId);
        const actualUserId = attendee ? attendee.user_id : attendeeId;
        fd.append("attendees", actualUserId);
      });

      // Add reminders data as JSON
      fd.append("reminders", JSON.stringify(reminders));

      console.log("FormData contents:");
      for (let [key, value] of fd.entries()) {
        console.log(`${key}:`, value);
      }

      await onAdd?.(fd, true);

      // reset
      setTitle("");
      setStartDT(null);
      setDuration(60);
      setPriority("MEDIUM");
      setNote("");
      setAttendees([]);
      setReminders([1440]);
    } catch (err) {
      setErrors({ submit: err.message || "Failed to save event" });
    } finally {
      setLoading(false);
    }
  };

  // Calculate end time for display
  const getEndTimeDisplay = () => {
    if (!startDT) return "";
    const start = new Date(startDT);
    const end = new Date(start.getTime() + duration * 60_000);
    return end.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  /* ──────────────── ui ──────────────── */
  const modalContent = (
    <div className="event-container">
      <div className="event-header">
        <h1 className="add-event-title">Create New Event</h1>
        <button className="close-btn" onClick={onCancel} type="button">
          ×
        </button>
      </div>

      <form className="event-form" onSubmit={handleSubmit}>
        {/* Title */}
        <div className="event-form-group">
          <label className="event-form-label">
            <MdOutlineTitle className="event-label-icon" />
            Event Title *
          </label>
          <input
            className={`event-form-input ${errors.title ? "error" : ""}`}
            placeholder="Enter event title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
          />
          {errors.title && <span className="event-field-error">{errors.title}</span>}
        </div>

        {/* DateTime */}
        <div className="event-form-group">
          <label className="event-form-label">
            <IoCalendarOutline className="event-label-icon" />
            Date & Time *
          </label>
          <div className="event-datetime-container">
            <DateTimePicker
              value={startDT}
              onChange={setStartDT}
              required
              className={errors.date ? "error" : ""}
            />
            {startDT && (
              <div className="event-datetime-info">
                <span className="event-datetime-display">
                  {new Date(startDT).toLocaleDateString()} at{" "}
                  {new Date(startDT).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            )}
          </div>
          {errors.date && <span className="event-field-error">{errors.date}</span>}
        </div>

        {/* Duration */}
        <div className="event-form-group">
          <label className="event-form-label">
            <FaClock className="event-label-icon" />
            Duration
          </label>
          <select
            className="event-form-select"
            value={duration}
            onChange={(e) => setDuration(+e.target.value)}
          >
            {DURATION_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {startDT && <div className="event-duration-info">Ends at {getEndTimeDisplay()}</div>}
        </div>

        {/* Priority */}
        <div className="event-form-group">
          <label className="event-form-label">
            <AiFillFlag className="event-label-icon" />
            Priority
          </label>
          <div className="event-priority-container">
            {PRIORITIES.map((p) => (
              <label key={p.value} className="event-priority-option">
                <input
                  type="radio"
                  name="priority"
                  value={p.value}
                  checked={priority === p.value}
                  onChange={(e) => setPriority(e.target.value)}
                />
                <span className="event-priority-label" style={{ borderColor: p.color }}>
                  <span className="event-priority-dot" style={{ backgroundColor: p.color }}></span>
                  {p.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Description */}
        <div className="event-form-group">
          <label className="event-form-label">
            <CgNotes className="event-label-icon" />
            Description
          </label>
          <textarea
            className="event-form-textarea"
            placeholder="Add event description..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={500}
          />
          <div className="event-char-count">{note.length}/500</div>
        </div>

        {/* Attendees */}
        <div className="event-form-group">
          <label className="event-form-label">
            <IoPersonSharp className="event-label-icon" />
            Attendees
          </label>
          <AttendeeSelector options={attendeesList} value={attendees} onChange={setAttendees} />
        </div>

        {/* Event Reminders */}
        <div className="event-form-group">
          <EventReminders reminders={reminders} onChange={setReminders} />
        </div>

        {/* Global error */}
        {errors.submit && (
          <div className="event-form-error">
            <strong>Error:</strong> {errors.submit}
          </div>
        )}

        {/* Action buttons */}
        <div className="event-form-actions">
          <button className="event-cancel-btn" type="button" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button className="event-save-btn" type="submit" disabled={loading}>
            {loading ? "Creating..." : "Create Event"}
          </button>
        </div>
      </form>
    </div>
  );

  return showModal ? <div className="event-modal-overlay">{modalContent}</div> : modalContent;
};

export default AddEvent;
