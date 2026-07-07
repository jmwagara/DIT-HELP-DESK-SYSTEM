import React from "react";
import { Calendar, Clock, MapPin, Users, FileText, User, X, Download } from "lucide-react";
import "../styles/EventDetails.css";

const EventDetails = ({ event, onClose }) => {
  if (!event) return null;

  const {
    title,
    description,
    start_datetime,
    end_datetime,
    location,
    attendees = [],
    priority,
    event_type,
    created_by,
    attachment,
    attachment_url,
  } = event;

  const getPriorityColor = (priority) => {
    const colors = {
      low: "#28a745",
      medium: "#ffc107",
      high: "#fd7e14",
      urgent: "#dc3545",
    };
    return colors[priority?.toLowerCase()] || colors.medium;
  };

  const getEventTypeColor = (type) => {
    const colors = {
      meeting: "#2674bd",
      deadline: "#dc3545",
      call: "#28a745",
      training: "#6f42c1",
      maintenance: "#fd7e14",
      review: "#20c997",
      other: "#6c757d",
    };
    return colors[type?.toLowerCase()] || colors.meeting;
  };

  const formatDate = (datetime) => {
    if (!datetime) return "Not specified";
    const date = new Date(datetime);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (datetime) => {
    if (!datetime) return "Not specified";
    const date = new Date(datetime);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const calculateDuration = () => {
    if (!start_datetime || !end_datetime) return "Duration not specified";
    const start = new Date(start_datetime);
    const end = new Date(end_datetime);
    const diffMs = end - start;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

    if (diffHours > 0) {
      return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ${
        diffMinutes > 0 ? `${diffMinutes} min` : ""
      }`;
    }
    return `${diffMinutes} minute${diffMinutes !== 1 ? "s" : ""}`;
  };

  const handleDownloadAttachment = () => {
    if (attachment_url) {
      window.open(attachment_url, "_blank");
    }
  };

  return (
    <div className="event-details-overlay">
      <div className="event-details-modal">
        <div className="event-details-header">
          <div className="event-header-content">
            <h2 className="event-details-title">{title}</h2>
            <div className="event-badges">
              <span
                className="priority-badge"
                style={{ backgroundColor: getPriorityColor(priority) }}
              >
                {priority?.charAt(0).toUpperCase() + priority?.slice(1)} Priority
              </span>
              <span
                className="type-badge"
                style={{ backgroundColor: getEventTypeColor(event_type) }}
              >
                {event_type?.charAt(0).toUpperCase() + event_type?.slice(1)}
              </span>
            </div>
          </div>
          <button className="close-button" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div className="event-details-content">
          <div className="details-grid">
            <div className="detail-item">
              <Calendar className="detail-icon" size={18} />
              <div className="detail-info">
                <label>Date</label>
                <span>{formatDate(start_datetime)}</span>
              </div>
            </div>

            <div className="detail-item">
              <Clock className="detail-icon" size={18} />
              <div className="detail-info">
                <label>Time</label>
                <span>
                  {formatTime(start_datetime)} - {formatTime(end_datetime)}
                </span>
              </div>
            </div>

            <div className="detail-item">
              <Clock className="detail-icon" size={18} />
              <div className="detail-info">
                <label>Duration</label>
                <span>{calculateDuration()}</span>
              </div>
            </div>

            {location && (
              <div className="detail-item">
                <MapPin className="detail-icon" size={18} />
                <div className="detail-info">
                  <label>Location</label>
                  <span>{location}</span>
                </div>
              </div>
            )}

            {created_by && (
              <div className="detail-item">
                <User className="detail-icon" size={18} />
                <div className="detail-info">
                  <label>Created by</label>
                  <span>
                    {created_by.first_name} {created_by.last_name}
                  </span>
                </div>
              </div>
            )}

            {attendees.length > 0 && (
              <div className="detail-item full-width">
                <Users className="detail-icon" size={18} />
                <div className="detail-info">
                  <label>Attendees ({attendees.length})</label>
                  <div className="attendees-list">
                    {attendees.map((attendee, index) => (
                      <span key={index} className="attendee-chip">
                        {attendee.first_name && attendee.last_name
                          ? `${attendee.first_name} ${attendee.last_name}`
                          : attendee.email || attendee.name || attendee}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {description && (
            <div className="description-section">
              <div className="section-header">
                <FileText className="detail-icon" size={18} />
                <label>Description</label>
              </div>
              <div className="description-content">{description}</div>
            </div>
          )}

          {(attachment || attachment_url) && (
            <div className="attachment-section">
              <div className="section-header">
                <Download className="detail-icon" size={18} />
                <label>Attachment</label>
              </div>
              <button className="attachment-button" onClick={handleDownloadAttachment}>
                <Download size={16} />
                Download Attachment
              </button>
            </div>
          )}
        </div>

        <div className="event-details-footer">
          <button className="close-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default EventDetails;
