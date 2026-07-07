import axios from "axios";

const API_URL = "http://localhost:8000/service";

const TicketService = {
  createTicket: async (ticketData) => {
    try {
      const formData = new FormData();
      formData.append("title", ticketData.title);
      formData.append("description", ticketData.description);
      formData.append("category", ticketData.category);
      if (ticketData.attachment) {
        formData.append("attachment", ticketData.attachment);
      }

      const response = await axios.post(`${API_URL}/client-ticket/`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getTickets: async () => {
    try {
      const response = await axios.get(`${API_URL}/client-ticket/`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getTicket: async (ticketId) => {
    try {
      const response = await axios.get(`${API_URL}/client-ticket/${ticketId}/`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateTicket: async (ticketId, updateData) => {
    try {
      const formData = new FormData();
      Object.keys(updateData).forEach((key) => {
        formData.append(key, updateData[key]);
      });

      const response = await axios.patch(`${API_URL}/ticket/${ticketId}/update`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  updateTicketPriority: async (ticketId, priority) => {
    try {
      const response = await axios.patch(
        `${API_URL}/ticket/${ticketId}/update`,
        { priority },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  assignTicket: async (ticketId, userId) => {
    try {
      const response = await axios.post(
        `${API_URL}/assign-ticket`,
        {
          ticket: ticketId,
          user: userId,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Assign ticket error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  getUsers: async () => {
    try {
      const response = await axios.get(`/accounts/users-by-role/`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  downloadAttachment: async (ticketId) => {
    try {
      const response = await axios.get(`${API_URL}/ticket/${ticketId}/attachment`, {
        responseType: "blob",
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  deleteTicket: async (ticketId) => {
    try {
      console.log("Deleting ticket with ID:", ticketId);
      const response = await axios.delete(`${API_URL}/client-ticket/${ticketId}/`, {
        headers: {
          "Content-Type": "application/json",
        },
      });
      console.log("Delete response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Delete ticket error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  getTicketReplies: async (ticketId) => {
    try {
      const response = await axios.get(`${API_URL}/ticket/${ticketId}/replies`);
      return response.data;
    } catch (error) {
      console.error("Get ticket replies error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  createTicketReply: async (ticketId, replyData) => {
    try {
      const formData = new FormData();
      formData.append("message", replyData.message);

      if (replyData.is_internal !== undefined) {
        formData.append("is_internal", replyData.is_internal);
      }

      if (replyData.attachment) {
        formData.append("attachment", replyData.attachment);
      }

      const response = await axios.post(`${API_URL}/ticket/${ticketId}/replies`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error) {
      console.error("Create ticket reply error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  downloadReplyAttachment: async (replyId) => {
    try {
      const response = await axios.get(`${API_URL}/reply/${replyId}/attachment`, {
        responseType: "blob",
      });
      return response.data;
    } catch (error) {
      console.error("Download reply attachment error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  // Reminder methods
  setTicketReminder: async (ticketId, reminderType) => {
    try {
      const response = await axios.post(
        `${API_URL}/ticket/${ticketId}/reminders`,
        { reminder_type: reminderType },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Set ticket reminder error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  getTicketReminders: async (ticketId) => {
    try {
      const response = await axios.get(`${API_URL}/ticket/${ticketId}/reminders`);
      return response.data;
    } catch (error) {
      console.error("Get ticket reminders error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  getAllReminders: async () => {
    try {
      const response = await axios.get(`${API_URL}/reminders`);
      return response.data;
    } catch (error) {
      console.error("Get all reminders error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  deleteReminder: async (reminderId) => {
    try {
      const response = await axios.delete(`${API_URL}/reminder/${reminderId}/delete`);
      return response.data;
    } catch (error) {
      console.error("Delete reminder error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  // Standalone Document methods
  uploadDocument: async (documentData) => {
    try {
      const formData = new FormData();

      if (documentData.title) {
        formData.append("title", documentData.title);
      }

      if (documentData.notes) {
        formData.append("notes", documentData.notes);
      }

      if (documentData.file) {
        formData.append("file", documentData.file);
      }

      const response = await axios.post(`${API_URL}/documents`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error) {
      console.error("Upload document error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  getDocuments: async () => {
    try {
      const response = await axios.get(`${API_URL}/documents`);
      return response.data;
    } catch (error) {
      console.error("Get documents error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  getDocument: async (documentId) => {
    try {
      const response = await axios.get(`${API_URL}/documents/${documentId}`);
      return response.data;
    } catch (error) {
      console.error("Get document error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  downloadDocument: async (documentId) => {
    try {
      const response = await axios.get(`${API_URL}/documents/${documentId}/file`, {
        responseType: "blob",
      });
      return response.data;
    } catch (error) {
      console.error("Download document error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },

  deleteDocument: async (documentId) => {
    try {
      const response = await axios.delete(`${API_URL}/documents/${documentId}`);
      return response.data;
    } catch (error) {
      console.error("Delete document error:", error.response?.data || error.message);
      throw error.response?.data || error.message;
    }
  },
};

export default TicketService;
