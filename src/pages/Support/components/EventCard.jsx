import React from "react";
import { Bell, Clock, Phone, Calendar, MapPin, Users } from "lucide-react";
import { fmtDate, fmtTime } from "../../../utils/dateUtils";
import "../styles/EventCard.css";

const iconMap = {
  bell: Bell,
  clock: Clock,
  phone: Phone,
  calendar: Calendar,
  meeting: Users,
  deadline: Clock,
  call: Phone,
  training: Bell,
  maintenance: Bell,
  review: Bell,
  other: Bell,
};

const EventCard = ({ event, onClick }) => {
  const IconComponent =
    iconMap[event.event_type?.toLowerCase?.()] || iconMap[event.icon?.toLowerCase?.()] || Calendar;
  const {
    title,
    start_datetime,
    end_datetime,
    attendees = [],
    description,
    event_type = "meeting",
    priority = "medium",
    location,
    created_by,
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

  const formatDateTime = (startDT, endDT) => {
    if (!startDT) return "No date set";

    const startDate = new Date(startDT);
    const endDate = new Date(endDT);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const isToday = startDate.toDateString() === today.toDateString();
    const isTomorrow = startDate.toDateString() === tomorrow.toDateString();

    let dateStr;
    if (isToday) {
      dateStr = "Today";
    } else if (isTomorrow) {
      dateStr = "Tomorrow";
    } else {
      dateStr = fmtDate(startDT);
    }

    const timeStr = `${fmtTime(startDT)} - ${fmtTime(endDT)}`;
    return `${dateStr} • ${timeStr}`;
  };

  return (
    <div
      className="event-card"
      onClick={() => onClick?.(event)}
      role="button"
      tabIndex={0}
      style={{ borderLeftColor: getEventTypeColor(event_type) }}
    >
      <div className="event-card-header">
        <div className="event-icon" style={{ backgroundColor: getEventTypeColor(event_type) }}>
          <IconComponent size={16} />
        </div>
        {/* <div className="event-badges">
          <span className="priority-badge" style={{ backgroundColor: getPriorityColor(priority) }}>
            {priority?.charAt(0).toUpperCase() + priority?.slice(1)}
          </span>
        </div> */}
      </div>

      <div className="event-content">
        <h3 className="event-title">{title}</h3>

        <div className="event-datetime">
          <Calendar size={14} />
          <span>{formatDateTime(start_datetime, end_datetime)}</span>
        </div>

        {location && (
          <div className="event-location">
            <MapPin size={14} />
            <span>{location}</span>
          </div>
        )}

        {description && (
          <p className="event-description">
            {description.length > 100 ? `${description.substring(0, 100)}...` : description}
          </p>
        )}

        <div className="event-footer">
          <div
            className="event-type-badge"
            style={{ backgroundColor: getEventTypeColor(event_type) }}
          >
            {event_type?.charAt(0).toUpperCase() + event_type?.slice(1)}
          </div>

          {attendees.length > 0 && (
            <div className="attendees-info">
              <Users size={12} />
              <span>
                {attendees.length} attendee{attendees.length !== 1 ? "s" : ""}
              </span>
            </div>
          )}
        </div>

        {created_by && <div className="event-creator">Created by {created_by}</div>}
      </div>
    </div>
  );
};

export default EventCard;
