import axios from "axios";

class ContactService {
  async getAllContacts() {
    const response = await axios.get("/api/service/contact/");
    return response.data;
  }

  async createContact(contactData) {
    const response = await axios.post("/api/service/contact/", contactData);
    return response.data;
  }

  async deleteContact(contactId) {
    const response = await axios.delete(`/api/service/contact/${contactId}/`);
    return response.data;
  }

  async updateContact(contactId, contactData) {
    const response = await axios.patch(`/api/service/contact/${contactId}/`, contactData);
    return response.data;
  }
}

export default new ContactService(); 