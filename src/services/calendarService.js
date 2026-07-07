import axios from "../utils/axiosConfig";

class CalendarService {
  constructor() {
    // Use the centralized axios instance that already has auth configured
    this.api = axios;
    this.baseURL = "http://localhost:8000/api/service";
  }

  // Create a new event
  async createEvent(eventData, isFormData = false) {
    const config = {};
    const response = await this.api.post(`${this.baseURL}/calendar-events/`, eventData, config);
    return response.data;
  }

  // Get event by ID
  async getEvent(eventId) {
    const response = await this.api.get(`${this.baseURL}/calendar-events/${eventId}/`);
    return response.data;
  }

  // Update event by ID
  async updateEvent(eventId, eventData, isFormData = false) {
    const config = {};
    const response = await this.api.put(
      `${this.baseURL}/calendar-events/${eventId}/`,
      eventData,
      config
    );
    return response.data;
  }

  // Delete event by ID
  async deleteEvent(eventId) {
    const response = await this.api.delete(`${this.baseURL}/calendar-events/${eventId}/`);
    return response.data;
  }

  // List events, optionally filter by date range or query
  async listEvents({ startDate, endDate, query } = {}) {
    const params = {};
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    if (query) params.query = query;
    const response = await this.api.get(`${this.baseURL}/calendar-events/`, { params });
    return response.data;
  }

  // Reminder management
  // Create a reminder for an event
  async createReminder(eventId, reminderData) {
    const response = await this.api.post(
      `${this.baseURL}/events/${eventId}/reminders/`,
      reminderData
    );
    return response.data;
  }

  // Get reminders for an event
  async getReminders(eventId) {
    const response = await this.api.get(`${this.baseURL}/events/${eventId}/reminders/`);
    return response.data;
  }

  // Update a reminder
  async updateReminder(eventId, reminderId, reminderData) {
    const response = await this.api.put(
      `${this.baseURL}/events/${eventId}/reminders/${reminderId}/`,
      reminderData
    );
    return response.data;
  }

  // Delete a reminder
  async deleteReminder(eventId, reminderId) {
    const response = await this.api.delete(
      `${this.baseURL}/events/${eventId}/reminders/${reminderId}/`
    );
    return response.data;
  }
}

export default new CalendarService();
