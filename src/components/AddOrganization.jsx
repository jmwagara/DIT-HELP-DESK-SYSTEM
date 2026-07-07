import React, { useState, useEffect } from "react";
import AddItem from "./AddItem";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import OrganizationService from "../services/OrganizationService";
import {
  validateOrganizationName,
  getOrganizationNameValidationError,
  validateTanzanianPhone,
  getPhoneValidationError,
  validateCity,
  getCityValidationError,
  validateWebsite,
  getWebsiteValidationError,
} from "../utils/Validation";

const AddOrganization = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [initialData, setInitialData] = useState({
    name: "",
    city: "",
    phone: "",
    website: "",
  });
  const { id } = useParams();
  const location = useLocation();
  const orgData = location.state?.organization;
  const isEditing = !!id || !!orgData;

  useEffect(() => {
    const fetchOrganizationData = async () => {
      // If orgData was passed via state, use it
      if (orgData) {
        setInitialData({
          name: orgData.name || "",
          city: orgData.city || "",
          phone: orgData.phone || "",
          website: orgData.website || "",
        });
        return;
      }

      // Otherwise fetch from API if we have an ID
      if (id) {
        try {
          const data = await OrganizationService.getOrganizationById(id);
          setInitialData({
            name: data.name || "",
            city: data.city || "",
            phone: data.phone || "",
            website: data.website || "",
          });
        } catch (error) {
          console.error("Error fetching organization:", error);
          toast.error("Failed to load organization details");
          navigate(-1);
        }
      }
    };

    fetchOrganizationData();
  }, [id, orgData, navigate]);

  const fields = [
    {
      name: "name",
      label: "Organization Name",
      type: "text",
      placeholder: "Example: Cats-Net",
      required: true,
    },
    {
      name: "city",
      label: "City",
      type: "text",
      placeholder: "Example: Dar es Salaam",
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
      name: "website",
      label: "Website (optional)",
      type: "text",
      placeholder: "Example: cats-net.co.tz",
      required: false,
    },
  ];

  const handleSubmit = async (formData) => {
    // Validate organization name before submission
    if (!validateOrganizationName(formData.name)) {
      toast.error(getOrganizationNameValidationError());
      return;
    }

    // Validate city
    if (!validateCity(formData.city)) {
      toast.error(getCityValidationError());
      return;
    }

    // Validate phone number
    if (!validateTanzanianPhone(formData.phone)) {
      toast.error(getPhoneValidationError());
      return;
    }

    // Validate website if provided
    if (formData.website && formData.website.trim() !== "") {
      if (!validateWebsite(formData.website)) {
        toast.error(getWebsiteValidationError());
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const organizationData = {
        name: formData.name.trim(),
        city: formData.city.trim(),
        phone: formData.phone.trim(),
        website: formData.website ? formData.website.trim() : "",
      };

      if (isEditing) {
        // Update existing organization
        const orgId = id || orgData.id;
        await OrganizationService.updateOrganization(orgId, organizationData);
        toast.success("Organization successfully updated!");
      } else {
        // Create new organization
        await OrganizationService.createOrganization(organizationData);
        toast.success("Organization successfully added!");
      }
      navigate(-1); // Go back to the previous page
    } catch (error) {
      console.error(
        `Error ${isEditing ? "updating" : "adding"} organization:`,
        error
      );
      toast.error(
        `Failed to ${
          isEditing ? "update" : "add"
        } organization. Please try again.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <AddItem
        title={isEditing ? "Edit Organization" : "Add a New Organization"}
        fields={fields}
        onSubmit={handleSubmit}
        isSubmitting={isSubmitting}
        initialData={initialData}
      />
    </div>
  );
};

export default AddOrganization;
