import React, { useState, useRef, useCallback, useEffect } from "react";
import "../styles/Organizations.css";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faEdit, faTrash } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "./DeleteModal";
import { useOutsideClick } from "../hooks/useOutsideClick";
import { useDelete } from "../hooks/useDelete";
import DataTable from "./DataTable";
import { toast } from "react-toastify";
import OrganizationService from "../services/OrganizationService";

const Organizations = ({ role }) => {
  const navigate = useNavigate();
  const modalRef = useRef(null);

  const columns = [
    { header: "Organization Name", key: "name", className: "cname-th" },
    { header: "Phone", key: "phone" },
    { header: "Website", key: "website" },
    { header: "City", key: "city" },
  ];

  const [organizations, setOrganizations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchOrganizations = async () => {
      try {
        const organizationsData = await OrganizationService.getAllOrganizations();
        setOrganizations(organizationsData);
      } catch (error) {
        console.error("Error fetching organizations:", error);
        toast.error("Failed to load organizations");
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrganizations();
  }, []);

  const [searchTerm, setSearchTerm] = useState("");

  const filterOrganizations = useCallback((orgsToFilter, term) => {
    if (!term.trim()) return orgsToFilter;
    return orgsToFilter.filter((org) =>
      Object.values(org).some(
        (value) => value && value.toString().toLowerCase().includes(term.toLowerCase())
      )
    );
  }, []);

  const displayedOrganizations = filterOrganizations(organizations, searchTerm);

  const updateDisplayedOrganizations = useCallback((updatedOrgs) => {
    setOrganizations(updatedOrgs);
  }, []);

  const handleDeleteSuccess = async (id) => {
    try {
      await OrganizationService.deleteOrganization(id);
      toast.success("Organization deleted successfully!");
      // Refresh the organizations list
      const organizationsData = await OrganizationService.getAllOrganizations();
      setOrganizations(organizationsData);
    } catch (error) {
      console.error("Error deleting organization:", error);
      toast.error("Failed to delete organization");
    }
  };

  const { openDeleteModal, closeDeleteModal, confirmDelete, modalActive, selectedItemId } =
    useDelete(
      organizations,
      setOrganizations,
      updateDisplayedOrganizations,
      "Organization deleted successfully!",
      handleDeleteSuccess
    );

  const handleCreateOrganization = () => {
    if (role === "support") {
      navigate("/support/add-organization");
    } else {
      navigate("/admin/add-organization");
    }
  };

  const handleEditOrganization = (organization) => {
    if (role === "support") {
      navigate(`/support/edit-organization/${organization.id}`, { state: { organization } });
    } else {
      navigate(`/admin/edit-organization/${organization.id}`, { state: { organization } });
    }
  };

  const handleRowClick = (organization) => {
    handleEditOrganization(organization);
  };

  const handleSearchInputChange = (event) => {
    setSearchTerm(event.target.value);
  };

  useOutsideClick(modalRef, closeDeleteModal);

  return (
    <div className="ticket-dashboard">
      <h1>Organizations</h1>

      <div className="ticket-controls">
        <input
          type="text"
          placeholder="Search For an Organization"
          className="search-input"
          value={searchTerm}
          onChange={handleSearchInputChange}
        />
        <button className="create-ticket-btn" onClick={handleCreateOrganization}>
          <FontAwesomeIcon icon={faPlus} /> Add Organization
        </button>
      </div>

      {isLoading ? (
        <div className="loading">Loading organizations...</div>
      ) : (
        <DataTable
          data={displayedOrganizations}
          columns={columns}
          onRowClick={handleRowClick}
          onEdit={(index) => handleEditOrganization(displayedOrganizations[index])}
          onDelete={(index) => openDeleteModal(displayedOrganizations[index].id)}
          emptyMessage="No organizations found."
        />
      )}

      {modalActive && (
        <DeleteModal
          item="Organization"
          confirmAction={() => confirmDelete(selectedItemId)}
          cancelAction={closeDeleteModal}
          modalRef={modalRef}
        />
      )}
    </div>
  );
};

export default Organizations;
