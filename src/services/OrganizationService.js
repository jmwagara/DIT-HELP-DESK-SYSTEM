import axios from "axios";

/**
 * Service class for handling organization-related API operations
 */
class OrganizationService {
  /**
   * Fetches all organizations
   * @returns {Promise} Promise with organizations data
   */
  async getAllOrganizations() {
    try {
      const response = await axios.get("/api/service/organization/");
      return response.data;
    } catch (error) {
      console.error("Error fetching organizations:", error);
      throw error;
    }
  }

  /**
   * Fetches a single organization by ID
   * @param {number} id - Organization ID
   * @returns {Promise} Promise with organization data
   */
  async getOrganizationById(id) {
    try {
      const response = await axios.get(`/api/service/organization/${id}/`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching organization with id ${id}:`, error);
      throw error;
    }
  }

  /**
   * Creates a new organization
   * @param {Object} organizationData - Organization data to create
   * @returns {Promise} Promise with created organization data
   */
  async createOrganization(organizationData) {
    try {
      const response = await axios.post("/api/service/organization/", organizationData);
      return response.data;
    } catch (error) {
      console.error("Error creating organization:", error);
      throw error;
    }
  }

  /**
   * Updates an existing organization
   * @param {number} id - Organization ID to update
   * @param {Object} organizationData - Updated organization data
   * @returns {Promise} Promise with updated organization data
   */
  async updateOrganization(id, organizationData) {
    try {
      const response = await axios.put(`/api/service/organization/${id}/`, organizationData);
      return response.data;
    } catch (error) {
      console.error(`Error updating organization with id ${id}:`, error);
      throw error;
    }
  }

  /**
   * Deletes an organization
   * @param {number} id - Organization ID to delete
   * @returns {Promise} Promise with deletion result
   */
  async deleteOrganization(id) {
    try {
      const response = await axios.delete(`/api/service/organization/${id}/`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting organization with id ${id}:`, error);
      throw error;
    }
  }

  /**
   * Assigns a user to an organization
   * @param {number} userId - User ID to assign
   * @param {number} organizationId - Organization ID to assign to
   * @returns {Promise} Promise with assignment result
   */
  async assignUserToOrganization(userId, organizationId) {
    try {
      const response = await axios.post("/api/service/assign-organization/", {
        user_id: userId,
        organization_id: organizationId,
      });
      return response.data;
    } catch (error) {
      console.error(`Error assigning user ${userId} to organization ${organizationId}:`, error);
      throw error;
    }
  }

  /**
   * Gets users in an organization
   * @param {number} organizationId - Organization ID to get members from
   * @returns {Promise} Promise with organization members
   */
  async getOrganizationMembers(organizationId) {
    try {
      // Note: This endpoint would need to be implemented on the backend
      const response = await axios.get(`/api/service/organization/${organizationId}/members/`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching members for organization ${organizationId}:`, error);
      throw error;
    }
  }
}

export default new OrganizationService();
