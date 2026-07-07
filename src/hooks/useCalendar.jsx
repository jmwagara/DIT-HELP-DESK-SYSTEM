import { useState, useCallback } from "react";
import CalendarService from "../services/calendarService";

function useCalendar() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastFetchParams, setLastFetchParams] = useState({});

  // Fetch events by date range
  const fetchEvents = useCallback(async ({ startDate, endDate, query } = {}) => {
    setLoading(true);
    setError(null);
    setLastFetchParams({ startDate, endDate, query });
    try {
      const data = await CalendarService.listEvents({ startDate, endDate, query });
      // Ensure events is always an array
      setEvents(Array.isArray(data) ? data : Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      console.error("Calendar fetch error:", err);

      // Handle specific error types
      if (err.response?.status === 401) {
        setError("Authentication required. Please log in again.");
      } else if (err.response?.status === 403) {
        setError("You do not have permission to access calendar events.");
      } else if (err.response?.status === 404) {
        setError("Calendar service not found.");
      } else {
        setError(err && err.message ? err.message : "Failed to load events. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch events by month
  const fetchMonth = useCallback(
    async (year, month) => {
      // month: 1-12
      const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
      // Get the last day of the month without timezone issues
      const lastDay = new Date(year, month, 0).getDate(); // Get the actual day number
      const endDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(
        2,
        "0"
      )}`;
      await fetchEvents({ startDate, endDate });
    },
    [fetchEvents]
  );

  // Optimistic create event
  const createEvent = useCallback(async (eventData) => {
    setLoading(true);
    setError(null);
    // Optimistically add event
    const tempId = `temp-${Date.now()}`;
    const optimisticEvent = { ...eventData, id: tempId };
    setEvents((prev) => [...prev, optimisticEvent]);
    try {
      const created = await CalendarService.createEvent(eventData);
      setEvents((prev) => prev.map((ev) => (ev.id === tempId ? created : ev)));
      return created;
    } catch (err) {
      console.error("Calendar create error:", err);
      setEvents((prev) => prev.filter((ev) => ev.id !== tempId));

      // Handle specific error types
      if (err.response?.status === 401) {
        setError("Authentication required. Please log in again.");
      } else if (err.response?.status === 403) {
        setError("You do not have permission to create calendar events.");
      } else {
        setError(err && err.message ? err.message : "Failed to create event. Please try again.");
      }
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  // Optimistic update event
  const updateEvent = useCallback(
    async (eventId, eventData) => {
      setLoading(true);
      setError(null);
      const prevEvents = [...events];
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? { ...ev, ...eventData } : ev)));
      try {
        const updated = await CalendarService.updateEvent(eventId, eventData);
        setEvents((prev) => prev.map((ev) => (ev.id === eventId ? updated : ev)));
        return updated;
      } catch (err) {
        console.error("Calendar update error:", err);
        setEvents((prev) => prevEvents);

        // Handle specific error types
        if (err.response?.status === 401) {
          setError("Authentication required. Please log in again.");
        } else if (err.response?.status === 403) {
          setError("You do not have permission to update this event.");
        } else {
          setError(err && err.message ? err.message : "Failed to update event. Please try again.");
        }
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [events]
  );

  // Optimistic delete event
  const deleteEvent = useCallback(
    async (eventId) => {
      setLoading(true);
      setError(null);
      const prevEvents = [...events];
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      try {
        await CalendarService.deleteEvent(eventId);
      } catch (err) {
        console.error("Calendar delete error:", err);
        setEvents((prev) => prevEvents);

        // Handle specific error types
        if (err.response?.status === 401) {
          setError("Authentication required. Please log in again.");
        } else if (err.response?.status === 403) {
          setError("You do not have permission to delete this event.");
        } else {
          setError(err && err.message ? err.message : "Failed to delete event. Please try again.");
        }
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [events]
  );

  // Retry mechanism for fetching events
  const retryFetchEvents = useCallback(() => {
    fetchEvents(lastFetchParams);
  }, [fetchEvents, lastFetchParams]);

  return {
    events,
    loading,
    error,
    fetchEvents,
    fetchMonth,
    createEvent,
    updateEvent,
    deleteEvent,
    setEvents, // expose for advanced use
    retryFetchEvents,
  };
}

export default useCalendar;
