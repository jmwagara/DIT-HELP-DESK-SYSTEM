import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/ManageUsers.css";
import DataTable from "../../../components/DataTable";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { toast } from "react-toastify";
import axios from "axios";

const ViewAllUsers = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { userType, users: initialUsers } = location.state || {};

  const [users, setUsers] = useState(initialUsers || []);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);

  // Get title based on user type
  const getUserTypeTitle = () => {
    switch (userType) {
      case "admin":
        return "Admin Users";
      case "support":
        return "Support Staff";
      case "technician":
        return "Technicians";
      case "user":
      default:
        return "Regular Users";
    }
  };

  // Helper function to convert department code to full name
  const getDepartmentName = (code) => {
    const departments = {
      HR: "Human Resources",
      IT: "Information Technology",
      FIN: "Finance",
      ENG: "Engineering",
      MKT: "Marketing",
    };
    return departments[code] || code;
  };

  // If users weren't passed through navigation state, fetch them
  useEffect(() => {
    if (!initialUsers) {
      const fetchUsers = async () => {
        try {
          setLoading(true);
          const token = localStorage.getItem("token");
          const response = await axios.get("/accounts/users-by-role/", {
            headers: {
              Authorization: `JWT ${token}`,
            },
          });

          // Transform data to match the expected format
          const transformUser = (user) => ({
            firstName: user.first_name || "",
            lastName: user.last_name || "",
            phone: user.phone_number || "",
            email: user.email || "",
            department: getDepartmentName(user.department) || "",
            verified: user.is_active || false,
            approved: user.is_approved || false,
            role: user.groups[0] || "User",
            userId: user.user_id,
          });

          // Set users based on userType
          switch (userType) {
            case "admin":
              setUsers(response.data.admin_users.map(transformUser));
              break;
            case "support":
              setUsers(response.data.support_users.map(transformUser));
              break;
            case "technician":
              setUsers(response.data.technician_users.map(transformUser));
              break;
            case "user":
            default:
              setUsers(response.data.regular_users.map(transformUser));
              break;
          }

          setLoading(false);
        } catch (error) {
          console.error("Error fetching users:", error);
          toast.error("Failed to load users data");
          setLoading(false);
        }
      };

      fetchUsers();
    }
  }, [initialUsers, userType]);

  const columns = [
    { header: "First Name", key: "firstName" },
    { header: "Last Name", key: "lastName" },
    { header: "Phone", key: "phone" },
    { header: "Email", key: "email" },
    { header: "Department", key: "department" },
    {
      header: "Verified",
      key: "verified",
      render: (value) => (
        <span className={value ? "status-positive" : "status-negative"}>{value ? "✓" : "✗"}</span>
      ),
    },
    {
      header: "Approved",
      key: "approved",
      render: (value) => (
        <span className={value ? "status-positive" : "status-negative"}>{value ? "✓" : "✗"}</span>
      ),
    },
  ];

  const filterData = (data, searchTerm) => {
    if (searchTerm.trim() === "") {
      return data;
    }
    return data.filter((item) =>
      Object.values(item).some(
        (value) =>
          typeof value === "string" && value.toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  };

  const displayedUsers = filterData(users, searchTerm);

  const handleSearchInputChange = (event) => {
    setSearchTerm(event.target.value);
  };

  const handleBack = () => {
    navigate("/admin/settings");
  };

  const handleDelete = async (index) => {
    const userData = users[index];
    const userId = userData.userId;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`/accounts/users/${userId}/`, {
        headers: {
          Authorization: `JWT ${token}`,
        },
      });

      // Update local state
      const updatedUsers = [...users];
      updatedUsers.splice(index, 1);
      setUsers(updatedUsers);

      toast.success(`${userType} deleted successfully`);
    } catch (error) {
      console.error(`Error deleting ${userType}:`, error);
      toast.error(`Failed to delete ${userType}`);
    }
  };

  const handleEdit = (index) => {
    navigate("/admin/edit-user", {
      state: {
        userData: users[index],
        userType,
      },
    });
  };

  return (
    <div className="ticket-dashboard admin view-all-page">
      <div className="back-button-container">
        <button className="back-button" onClick={handleBack}>
          <FontAwesomeIcon icon={faArrowLeft} /> Back to Users Management
        </button>
      </div>

      <h1>{getUserTypeTitle()}</h1>
      <div className="ticket-controls">
        <input
          type="text"
          placeholder={`Search ${getUserTypeTitle()}`}
          className="search-input"
          value={searchTerm}
          onChange={handleSearchInputChange}
        />
      </div>

      {loading ? (
        <div className="loading-message">Loading users...</div>
      ) : displayedUsers.length > 0 ? (
        <DataTable
          data={displayedUsers}
          columns={columns}
          onDelete={handleDelete}
          onEdit={handleEdit}
        />
      ) : (
        <div className="no-users-message">No {getUserTypeTitle().toLowerCase()} found.</div>
      )}
    </div>
  );
};

export default ViewAllUsers;
