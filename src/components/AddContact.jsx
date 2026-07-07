import React, { useEffect, useState, useMemo } from "react";
import AddItem from "./AddItem";
import ContactService from "../services/ContactService";
import OrganizationService from "../services/OrganizationService";
import { toast } from "react-toastify";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import {
  validateName,
  getNameValidationError,
  validateTanzanianPhone,
  getPhoneValidationError,
  validateEmail,
} from "../utils/Validation";

const AddContact = ({ editMode }) => {
  const [organizations, setOrganizations] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formKey, setFormKey] = useState(0); // for resetting the form
  const [editContact, setEditContact] = useState(null);
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  // Determine role from path or location
  const role = location.pathname.startsWith("/support") ? "support" : "admin";

  // Fetch contact for edit mode
  useEffect(() => {
    if (editMode && id) {
      const fetchContact = async () => {
        try {
          const contacts = await ContactService.getAllContacts();
          const found = contacts.find((c) => String(c.id) === String(id));
          if (found) setEditContact(found);
          else toast.error("Contact not found");
        } catch (error) {
          toast.error("Failed to load contact for editing");
        }
      };
      fetchContact();
    }
  }, [editMode, id]);

  // Prepare initial data for edit mode
  const initialData = useMemo(() => {
    if (!editContact) return {};
    return {
      first_name: editContact.first_name,
      last_name: editContact.last_name,
      phone: editContact.phone,
      email: editContact.email,
      organization_id:
        editContact.organization?.id || editContact.organization_id,
    };
  }, [editContact]);

  useEffect(() => {
    const fetchOrganizations = async () => {
      try {
        const orgs = await OrganizationService.getAllOrganizations();
        setOrganizations(orgs);
      } catch (error) {
        setOrganizations([]);
      }
    };
    fetchOrganizations();
  }, []);

  const fields = useMemo(
    () => [
      {
        name: "first_name",
        label: "First Name",
        type: "text",
        placeholder: "Example: John",
        required: true,
      },
      {
        name: "last_name",
        label: "Last Name",
        type: "text",
        placeholder: "Example: Doe",
        required: true,
      },
      {
        name: "phone",
        label: "Phone Number",
        type: "text",
        placeholder: "Example: 0752270987",
        required: true,
      },
      {
        name: "email",
        label: "Email",
        type: "email",
        placeholder: "Example: johndoe@gmail.com",
        required: true,
      },
      {
        name: "organization_id",
        label: "Organization",
        type: "select",
        options: organizations.map((org) => ({
          value: org.id,
          label: org.name,
        })),
        required: true,
      },
    ],
    [organizations]
  );

  const handleSubmit = async (formData) => {
    // Validate names before other operations
    if (!validateName(formData.first_name)) {
      toast.error(getNameValidationError("First name"));
      return;
    }

    if (!validateName(formData.last_name)) {
      toast.error(getNameValidationError("Last name"));
      return;
    }

    // Validate phone number
    if (!validateTanzanianPhone(formData.phone)) {
      toast.error(getPhoneValidationError());
      return;
    }

    // Validate email
    if (!validateEmail(formData.email)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    // Validate organization selection
    if (!formData.organization_id) {
      toast.error("Please select an organization.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = { ...formData };
      if (editMode && editContact) {
        // Update contact
        await ContactService.updateContact(editContact.id, payload);
        toast.success("Contact updated successfully!");
        // Redirect to contacts page
        navigate(role === "support" ? "/support/contacts" : "/admin/contacts");
      } else {
        // Create contact
        await ContactService.createContact(payload);
        toast.success("Contact created successfully!");
        setFormKey((prev) => prev + 1); // reset the form
        navigate(role === "support" ? "/support/contacts" : "/admin/contacts");
      }
    } catch (error) {
      toast.error(
        (editMode
          ? "Failed to update contact: "
          : "Failed to create contact: ") +
          (error?.response?.data?.detail ||
            JSON.stringify(error?.response?.data) ||
            error.message)
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Only show form if not in edit mode or if editContact is loaded
  if (editMode && !editContact) {
    return <div>Loading contact...</div>;
  }

  return (
    <div>
      <AddItem
        key={formKey + (editMode ? "-edit" : "")}
        title={editMode ? "Edit Contact" : "Add a New Contact"}
        fields={fields}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        initialData={editMode ? initialData : {}}
        submitButtonText={editMode ? "Update Contact" : undefined}
      />
    </div>
  );
};

export default AddContact;
