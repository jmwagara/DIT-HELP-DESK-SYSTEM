import React, { useState, useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Contacts.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "./DeleteModal";
import { useOutsideClick } from "../hooks/useOutsideClick";
import DataTable from "./DataTable";
import ContactService from "../services/ContactService";
import { toast } from "react-toastify";
import AddContact from "./AddContact";

const Contacts = ({ role }) => {
  const navigate = useNavigate();
  const modalRef = useRef(null);

  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteIndex, setDeleteIndex] = useState(null);

  useEffect(() => {
    const fetchContacts = async () => {
      setLoading(true);
      try {
        const data = await ContactService.getAllContacts();
        setContacts(
          data.map((c) => ({
            "First Name": c.first_name,
            "Last Name": c.last_name,
            Phone: c.phone,
            Email: c.email,
            Organization: c.organization?.name || "",
            id: c.id,
            raw: c, // keep raw data for editing
          }))
        );
      } catch (error) {
        setContacts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchContacts();
  }, []);

  const columns = [
    { header: "First Name", key: "First Name", className: "name-th" },
    { header: "Last Name", key: "Last Name", className: "name-th" },
    { header: "Phone", key: "Phone" },
    { header: "Email", key: "Email" },
    { header: "Organization", key: "Organization" },
  ];

  const [searchTerm, setSearchTerm] = useState("");

  const filterContacts = useCallback((contactsToFilter, term) => {
    if (!term.trim()) return contactsToFilter;
    return contactsToFilter.filter((contact) =>
      Object.values(contact).some((value) =>
        value.toString().toLowerCase().includes(term.toLowerCase())
      )
    );
  }, []);

  const displayedContacts = filterContacts(contacts, searchTerm);

  const updateDisplayedContacts = useCallback((updatedContacts) => {
    setContacts(updatedContacts);
  }, []);

  // Custom delete logic to sync with backend
  const openDeleteModal = (index) => {
    setDeleteIndex(index);
  };

  const closeDeleteModal = () => {
    setDeleteIndex(null);
  };

  const confirmDelete = async () => {
    if (deleteIndex === null) return;
    const contact = displayedContacts[deleteIndex];
    try {
      await ContactService.deleteContact(contact.id);
      // Remove from UI
      setContacts((prev) => prev.filter((c) => c.id !== contact.id));
      closeDeleteModal();
      toast.success("Contact deleted successfully!");
    } catch (error) {
      toast.error("Failed to delete contact: " + (error?.response?.data?.detail || error.message));
      closeDeleteModal();
    }
  };

  const handleCreateContact = () => {
    if (role === "support") {
      navigate("/support/add-contact");
    } else {
      navigate("/admin/add-contact");
    }
  };

  const handleSearchInputChange = (event) => {
    setSearchTerm(event.target.value);
  };

  // Edit logic
  const handleEdit = (index) => {
    const contactId = displayedContacts[index].id;
    if (role === "support") {
      navigate(`/support/contacts/${contactId}/edit`);
    } else {
      navigate(`/admin/contacts/${contactId}/edit`);
    }
  };

  // Row click also opens edit
  const handleRowClick = (item) => {
    const contactId = item.id;
    if (role === "support") {
      navigate(`/support/contacts/${contactId}/edit`);
    } else {
      navigate(`/admin/contacts/${contactId}/edit`);
    }
  };

  useOutsideClick(modalRef, closeDeleteModal);

  return (
    <div className="contact-dashboard">
      <h1>Contacts</h1>
      <div className="contact-controls">
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search For a Contact"
            className="search-input"
            value={searchTerm}
            onChange={handleSearchInputChange}
          />
        </div>
        <button className="create-contact-btn" onClick={handleCreateContact}>
          <FontAwesomeIcon icon={faPlus} /> Add New Contact
        </button>
      </div>
      <DataTable
        data={displayedContacts}
        columns={columns}
        onDelete={(index) => openDeleteModal(index)}
        onEdit={handleEdit}
        onRowClick={handleRowClick}
        showTicketButton={false}
        loading={loading}
      />
      {deleteIndex !== null && (
        <DeleteModal
          item="Contact"
          confirmAction={confirmDelete}
          cancelAction={closeDeleteModal}
          modalRef={modalRef}
        />
      )}
    </div>
  );
};

export default Contacts;
