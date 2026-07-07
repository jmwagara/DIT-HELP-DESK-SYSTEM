// Calendar.jsx  –  updated to show coloured badges on each day
import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import "../styles/Calendar.css";
import AddEvent from "./AddEvent";
import EventCard from "./EventCard";
import { useOutsideClick } from "../../../hooks/useOutsideClick";
import useCalendar from "../../../hooks/useCalendar";
import axios from "axios";

const WEEK_DAYS = ["MON", "TUE", "WED", "THUR", "FRI", "SAT", "SUN"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/* helpers */
const ddmmyyyy = (d, m, y) => `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;

const iso2ddmmyyyy = (iso) => {
  const d = new Date(iso);
  return ddmmyyyy(d.getDate(), d.getMonth() + 1, d.getFullYear());
};

const Calendar = () => {
  /* ───────── state ───────── */
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth()); // Current month (0‑indexed)
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [showPopup, setShowPopup] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [attendeesList, setAttendeesList] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const popupRef = useRef(null);

  /* ───────── data hook ───────── */
  const { events = [], loading, error, fetchMonth, createEvent, retryFetchEvents } = useCalendar();

  /* ───────── derived map: eventsByDate ───────── */
  const eventsByDate = useMemo(() => {
    const map = {};
    events.forEach((ev) => {
      const key = iso2ddmmyyyy(ev.start_datetime);
      map[key] = map[key] ? [...map[key], ev] : [ev];
    });
    return map;
  }, [events]);

  /* ───────── effects ───────── */
  useOutsideClick(popupRef, () => showPopup && setShowPopup(false));

  useEffect(() => {
    fetchMonth(currentYear, currentMonth + 1); // 1‑based month in hook
  }, [currentMonth, currentYear, fetchMonth, retryKey]);

  // Fetch users for attendees list using the correct API endpoint
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setUsersLoading(true);
        const token = localStorage.getItem("token");
        const response = await axios.get("/accounts/users-by-role/", {
          headers: {
            Authorization: `JWT ${token}`,
          },
        });

        console.log("Users API response:", response.data);

        // Combine all users into a single list for attendees
        const allUsers = [
          ...(response.data.admin_users || []),
          ...(response.data.support_users || []),
          ...(response.data.technician_users || []),
          ...(response.data.regular_users || []),
        ];

        // Transform users to the format needed by AttendeeSelector
        const transformedUsers = allUsers.map((user) => ({
          id: user.user_id, // AttendeeSelector expects 'id'
          user_id: user.user_id, // Backend expects 'user_id'
          name:
            user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.email,
          email: user.email,
          role: user.groups?.[0] || "user",
          department: user.department,
          first_name: user.first_name,
          last_name: user.last_name,
        }));

        console.log("Transformed users:", transformedUsers);
        setAttendeesList(transformedUsers);
      } catch (error) {
        console.error("Error fetching users:", error);
        setAttendeesList([]);
      } finally {
        setUsersLoading(false);
      }
    };

    fetchUsers();
  }, []);

  /* ───────── handlers ───────── */
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else setCurrentMonth((m) => m - 1);
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else setCurrentMonth((m) => m + 1);
  };

  const handleRetry = () => {
    setRetryKey((k) => k + 1);
    retryFetchEvents();
  };
  const openPopup = () => setShowPopup(true);
  const closePopup = () => setShowPopup(false);

  const handleAddEvent = async (payload, isFormData) => {
    try {
      await createEvent(payload, isFormData);
      fetchMonth(currentYear, currentMonth + 1);
      closePopup();
    } catch (err) {
      // Error is handled in useCalendar hook
      console.error("Failed to add event:", err);
    }
  };

  /* ───────── render helpers ───────── */
  const renderSkeletonDays = () =>
    Array.from({ length: 42 }, (_, i) => <div key={i} className="calendar-day skeleton" />);

  const renderCalendarDays = useCallback(() => {
    const cells = [];
    const numDays = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDay = new Date(currentYear, currentMonth, 1).getDay(); // 0 Sun‑6 Sat
    const blanks = (firstDay + 6) % 7; // shift so MON=0

    /* blanks */
    for (let i = 0; i < blanks; i++)
      cells.push(<div key={`b${i}`} className="calendar-day empty" />);

    /* actual days */
    for (let day = 1; day <= numDays; day++) {
      const dateKey = ddmmyyyy(day, currentMonth + 1, currentYear);
      const dayEvents = eventsByDate[dateKey] || [];

      cells.push(
        <div key={day} className={`calendar-day ${dayEvents.length ? "has-event" : ""}`}>
          <span className="day-number">{day}</span>

          {/* badges – limited to first 3 for compactness */}
          {dayEvents.slice(0, 3).map((ev, idx) => {
            const badgeCls = (ev.type || ev.title || "event").toLowerCase();
            return (
              <span key={idx} className={`event-indicator ${badgeCls}`} title={ev.title}>
                {ev.title}
              </span>
            );
          })}
        </div>
      );
    }
    return cells;
  }, [currentMonth, currentYear, eventsByDate]);

  // Check if error is permission-related
  const isPermissionError =
    error &&
    (error.includes("permission") ||
      error.includes("Authentication required") ||
      error.includes("403"));

  /* ───────── JSX ───────── */
  return (
    <div className="calendar-container">
      {/* header */}
      <div className="calendar-header">
        <h1>Calendar</h1>
        {!isPermissionError && (
          <button onClick={openPopup} className="open-popup-btn">
            Add Event
          </button>
        )}
      </div>

      <div className="calendar-com">
        {/* calendar grid area */}
        <div>
          {/* month nav */}
          <div className="month-navigation">
            <button onClick={handlePrevMonth}>
              <ChevronLeft />
            </button>
            <h2>
              {MONTHS[currentMonth]} {currentYear}
            </h2>
            <button onClick={handleNextMonth}>
              <ChevronRight />
            </button>
          </div>

          {loading && <div className="calendar-loading">Loading events…</div>}

          {error && (
            <div className="calendar-error">
              <div>{error}</div>
              {!isPermissionError && (
                <button onClick={handleRetry} className="retry-btn">
                  Retry
                </button>
              )}
            </div>
          )}

          <div className="calendar-grid">
            {WEEK_DAYS.map((d) => (
              <div key={d} className="calendar-day-header">
                {d}
              </div>
            ))}
            {loading ? renderSkeletonDays() : renderCalendarDays()}
          </div>
        </div>

        {/* sidebar */}
        <div className="events-list">
          {loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="event-card skeleton" />
            ))}

          {error && !isPermissionError && (
            <div className="calendar-error">
              <div>Failed to load events. Please check your connection.</div>
              <button onClick={handleRetry} className="retry-btn">
                Retry
              </button>
            </div>
          )}

          {isPermissionError && (
            <div className="calendar-info">
              <div>
                You can only view events you're attending. Contact an administrator to create events
                or be added as an attendee.
              </div>
            </div>
          )}

          {!loading && !error && events.length === 0 && <div>No events this month.</div>}

          {!loading && !error && events.map((ev) => <EventCard key={ev.id} event={ev} />)}
        </div>
      </div>

      {/* modal */}
      {showPopup && !isPermissionError && (
        <div className="popup-overlay show">
          <div className="popup show" ref={popupRef}>
            <AddEvent
              onCancel={closePopup}
              onAdd={handleAddEvent}
              attendeesList={attendeesList}
              showModal={false}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Calendar;
