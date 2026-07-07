import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "../styles/EditUser.css";
import axios from "axios";
import { toast } from "react-toastify";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner } from "@fortawesome/free-solid-svg-icons";

const EditUser = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userData, userType } = location.state;
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    ...userData,
    first_name: userData.firstName,
    last_name: userData.lastName,
    phone_number: userData.phone,
    is_active: userData.verified,
    is_approved: userData.approved,
    userId: userData.userId,
    role: userData.role || "",
  });

  const departments = ["HR", "IT", "FIN", "ENG", "MKT"];
  const departmentNames = {
    HR: "Human Resources",
    IT: "Information Technology",
    FIN: "Finance",
    ENG: "Engineering",
    MKT: "Marketing",
  };

  const roles = ["admin", "user", "technician", "support"];
  const roleNames = {
    admin: "Admin",
    user: "User",
    technician: "Technician",
    support: "Support",
  };

  useEffect(() => {
    let departmentCode = userData.department;

    Object.entries(departmentNames).forEach(([code, name]) => {
      if (userData.department === name) {
        departmentCode = code;
      }
    });

    setFormData((prev) => ({
      ...prev,
      department: departmentCode,
    }));
  }, [userData]);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    let newValue;
    if (type === "checkbox") {
      newValue = checked;
    } else {
      newValue = value;
    }

    console.log(`Changing ${name} to: ${newValue} (${typeof newValue})`);

    setFormData((prev) => {
      const updated = {
        ...prev,
        [name]: newValue,
      };
      console.log("Updated form data:", updated);
      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const token = localStorage.getItem("token");

      const updateData = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone_number: formData.phone_number,
        email: formData.email,
        department: formData.department,
        is_active: Boolean(formData.is_active),
        is_approved: Boolean(formData.is_approved),
        role: formData.role,
      };

      console.log("Sending update data:", updateData);

      const response = await axios.put(`/accounts/users/${formData.userId}/`, updateData, {
        headers: {
          Authorization: `JWT ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("Update response:", response.data);

      toast.success("User updated successfully");
      navigate("/admin/settings");
    } catch (error) {
      console.error("Error updating user:", error);
      console.error("Response data:", error.response?.data);
      toast.error(
        error.response?.data?.detail || error.response?.data?.error || "Failed to update user"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const getUserTypeName = () => {
    switch (userType) {
      case "support":
        return "Support Staff";
      case "technician":
        return "Technician";
      case "user":
        return "User";
      default:
        return "User";
    }
  };

  return (
    <div className="edit-user-container">
      <h1 className="edit-user-title">Edit {getUserTypeName()}</h1>
      <form onSubmit={handleSubmit} className="edit-user-form">
        <div className="form-group">
          <label>First Name</label>
          <input
            type="text"
            name="first_name"
            value={formData.first_name}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Last Name</label>
          <input
            type="text"
            name="last_name"
            value={formData.last_name}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Phone</label>
          <input
            type="tel"
            name="phone_number"
            value={formData.phone_number}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Department</label>
          <select
            name="department"
            value={formData.department}
            onChange={handleInputChange}
            required
          >
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {departmentNames[dept]}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Role</label>
          <select name="role" value={formData.role} onChange={handleInputChange} required>
            {roles.map((role) => (
              <option key={role} value={role}>
                {roleNames[role]}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group checkbox-group">
          <label>
            <input
              type="checkbox"
              name="is_active"
              checked={formData.is_active}
              onChange={handleInputChange}
            />
            Verified
          </label>
        </div>

        <div className="form-group checkbox-group">
          <label>
            <input
              type="checkbox"
              name="is_approved"
              checked={formData.is_approved}
              onChange={handleInputChange}
            />
            Approved
          </label>
        </div>

        <div className="form-actions">
          <button type="submit" className="save-btn" disabled={isLoading}>
            {isLoading ? <FontAwesomeIcon icon={faSpinner} className="spinner" /> : "Save Changes"}
          </button>
          <button type="button" className="cancel-btn" onClick={() => navigate("/admin/settings")}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditUser;
