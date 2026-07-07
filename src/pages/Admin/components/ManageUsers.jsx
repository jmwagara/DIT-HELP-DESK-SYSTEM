import React, { useState, useRef, useEffect } from "react";
import "../styles/ManageUsers.css";
import DataTable from "../../../components/DataTable";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus } from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "../../../components/DeleteModal";
import { useNavigate } from "react-router-dom";
import { useDelete } from "../../../hooks/useDelete";
import { useOutsideClick } from "../../../hooks/useOutsideClick";
import axios from "axios";
import { toast } from "react-toastify";
import Loader from "../../../components/Loader";

const ManageUsers = () => {
  const navigate = useNavigate();

  // State for user data
  const [adminUsers, setAdminUsers] = useState([]);
  const [supportStaff, setSupportStaff] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUserRole, setCurrentUserRole] = useState(null);
  const [isSuperUser, setIsSuperUser] = useState(false);

  // Fetch current user info
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get("/auth/users/me/", {
          headers: {
            Authorization: `JWT ${token}`,
          },
        });

        // Determine user role from groups array
        const userGroups = response.data.groups || [];
        const role = userGroups.length > 0 ? userGroups[0] : "user";
        setCurrentUserRole(role);
        setIsSuperUser(response.data.is_superuser || false);
      } catch (error) {
        console.error("Error fetching current user:", error);
        toast.error("Failed to determine user role");
      }
    };

    fetchCurrentUser();
  }, []);

  // Fetch users data from API
  useEffect(() => {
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

        // Map API response to state
        setAdminUsers(response.data.admin_users.map(transformUser));
        setSupportStaff(response.data.support_users.map(transformUser));
        setTechnicians(response.data.technician_users.map(transformUser));
        setUsers(response.data.regular_users.map(transformUser));

        setLoading(false);
      } catch (error) {
        console.error("Error fetching users:", error);
        toast.error("Failed to load users data");
        setLoading(false);
      }
    };

    if (currentUserRole || isSuperUser) {
      fetchUsers();
    }
  }, [currentUserRole, isSuperUser]);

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

  const modalRef = useRef(null);

  // Admin users delete hooks
  const {
    openDeleteModal: openAdminDeleteModal,
    closeDeleteModal: closeAdminDeleteModal,
    confirmDelete: confirmAdminDelete,
    modalActive: adminModalActive,
  } = useDelete(adminUsers, setAdminUsers, setAdminUsers, "Admin user deleted successfully");

  // Support staff delete hooks
  const {
    openDeleteModal: openSupportDeleteModal,
    closeDeleteModal: closeSupportDeleteModal,
    confirmDelete: confirmSupportDelete,
    modalActive: supportModalActive,
  } = useDelete(
    supportStaff,
    setSupportStaff,
    setSupportStaff,
    "Support staff deleted successfully"
  );

  // Technicians delete hooks
  const {
    openDeleteModal: openTechnicianDeleteModal,
    closeDeleteModal: closeTechnicianDeleteModal,
    confirmDelete: confirmTechnicianDelete,
    modalActive: technicianModalActive,
  } = useDelete(technicians, setTechnicians, setTechnicians, "Technician deleted successfully");

  // Users delete hooks
  const {
    openDeleteModal: openUserDeleteModal,
    closeDeleteModal: closeUserDeleteModal,
    confirmDelete: confirmUserDelete,
    modalActive: userModalActive,
  } = useDelete(users, setUsers, setUsers, "User deleted successfully");

  const columns = [
    { header: "First Name", key: "firstName" },
    { header: "Last Name", key: "lastName" },
    { header: "Phone", key: "phone" },
    { header: "Email", key: "email" },
    { header: "Department", key: "department" },
    {
      header: "Verified",
      key: "verified",
      cell: (item) => (
        <span className={item.verified ? "status-positive" : "status-negative"}>
          {item.verified ? "✓" : "✗"}
        </span>
      ),
    },
    {
      header: "Approved",
      key: "approved",
      cell: (item) => (
        <span className={item.approved ? "status-positive" : "status-negative"}>
          {item.approved ? "✓" : "✗"}
        </span>
      ),
    },
  ];

  const [adminSearchTerm, setAdminSearchTerm] = useState("");
  const [supportSearchTerm, setSupportSearchTerm] = useState("");
  const [technicianSearchTerm, setTechnicianSearchTerm] = useState("");
  const [userSearchTerm, setUserSearchTerm] = useState("");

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

  // Get filtered data
  const filteredAdminUsers = filterData(adminUsers, adminSearchTerm);
  const filteredSupportStaff = filterData(supportStaff, supportSearchTerm);
  const filteredTechnicians = filterData(technicians, technicianSearchTerm);
  const filteredUsers = filterData(users, userSearchTerm);

  // Limit to 5 for display
  const displayedAdminUsers = filteredAdminUsers.slice(0, 5);
  const displayedSupportStaff = filteredSupportStaff.slice(0, 5);
  const displayedTechnicians = filteredTechnicians.slice(0, 5);
  const displayedUsers = filteredUsers.slice(0, 5);

  const handleSearchInputChange = (setter) => (event) => {
    setter(event.target.value);
  };

  const handleDelete = (userType) => (index) => {
    if (userType === "admin") {
      openAdminDeleteModal(index);
    } else if (userType === "support") {
      openSupportDeleteModal(index);
    } else if (userType === "technician") {
      openTechnicianDeleteModal(index);
    } else {
      openUserDeleteModal(index);
    }
  };

  const handleCreateAdmin = () => {
    navigate("register-admin", { state: { redirectToLogin: false } });
  };

  const handleCreateSupport = () => {
    navigate("register-support", { state: { redirectToLogin: false } });
  };

  const handleCreateTechnician = () => {
    navigate("register-technician", { state: { redirectToLogin: false } });
  };

  const handleCreateUser = () => {
    navigate("register-user", { state: { redirectToLogin: false } });
  };

  const handleViewAll = (userType) => {
    let allUsers;

    switch (userType) {
      case "admin":
        allUsers = adminUsers;
        break;
      case "support":
        allUsers = supportStaff;
        break;
      case "technician":
        allUsers = technicians;
        break;
      case "user":
      default:
        allUsers = users;
        break;
    }

    navigate("view-all-users", {
      state: {
        userType,
        users: allUsers,
      },
    });
  };

  const handleEdit = (userType) => (index) => {
    let userData;
    if (userType === "admin") {
      userData = adminUsers[index];
    } else if (userType === "support") {
      userData = supportStaff[index];
    } else if (userType === "technician") {
      userData = technicians[index];
    } else {
      userData = users[index];
    }

    navigate("/admin/edit-user", {
      state: {
        userData,
        userType,
      },
    });
  };

  const renderSection = (title, data, searchTerm, setSearchTerm, onDelete, userType) => (
    <>
      <h1>{title}</h1>
      <div className="ticket-controls">
        <input
          type="text"
          placeholder={`Search For ${title.split(" ")[0]}`}
          className="search-input"
          value={searchTerm}
          onChange={handleSearchInputChange(setSearchTerm)}
        />
        <button
          className="create-ticket-btn"
          onClick={
            userType === "admin"
              ? handleCreateAdmin
              : userType === "support"
              ? handleCreateSupport
              : userType === "technician"
              ? handleCreateTechnician
              : handleCreateUser
          }
        >
          <FontAwesomeIcon icon={faPlus} /> Create {title.split(" ")[0]}
        </button>
      </div>
      {loading ? (
        <Loader />
      ) : (
        <DataTable
          data={data}
          columns={columns}
          onDelete={onDelete}
          onEdit={handleEdit(userType)}
          searchTerm={
            userType === "admin"
              ? adminSearchTerm
              : userType === "support"
              ? supportSearchTerm
              : userType === "technician"
              ? technicianSearchTerm
              : userSearchTerm
          }
        />
      )}
      <div className="view-all-container">
        <button
          className="view-all-btn"
          onClick={() => handleViewAll(userType)}
          disabled={
            userType === "admin"
              ? filteredAdminUsers.length <= 5
              : userType === "support"
              ? filteredSupportStaff.length <= 5
              : userType === "technician"
              ? filteredTechnicians.length <= 5
              : filteredUsers.length <= 5
          }
        >
          View All{" "}
          {(userType === "admin" && filteredAdminUsers.length > 5) ||
          (userType === "support" && filteredSupportStaff.length > 5) ||
          (userType === "technician" && filteredTechnicians.length > 5) ||
          (userType === "user" && filteredUsers.length > 5)
            ? `(${
                filterData(
                  userType === "admin"
                    ? adminUsers
                    : userType === "support"
                    ? supportStaff
                    : userType === "technician"
                    ? technicians
                    : users,
                  searchTerm
                ).length
              })`
            : ""}
        </button>
      </div>

      {userType === "admin" && adminModalActive && (
        <DeleteModal
          item="admin user"
          confirmAction={confirmAdminDelete}
          cancelAction={closeAdminDeleteModal}
          modalRef={modalRef}
        />
      )}
      {userType === "support" && supportModalActive && (
        <DeleteModal
          item="support staff"
          confirmAction={confirmSupportDelete}
          cancelAction={closeSupportDeleteModal}
          modalRef={modalRef}
        />
      )}
      {userType === "technician" && technicianModalActive && (
        <DeleteModal
          item="technician"
          confirmAction={confirmTechnicianDelete}
          cancelAction={closeTechnicianDeleteModal}
          modalRef={modalRef}
        />
      )}
      {userType === "user" && userModalActive && (
        <DeleteModal
          item="user"
          confirmAction={confirmUserDelete}
          cancelAction={closeUserDeleteModal}
          modalRef={modalRef}
        />
      )}
    </>
  );

  useOutsideClick(modalRef, () => {
    if (adminModalActive) closeAdminDeleteModal();
    if (supportModalActive) closeSupportDeleteModal();
    if (technicianModalActive) closeTechnicianDeleteModal();
    if (userModalActive) closeUserDeleteModal();
  });

  // Show loading state if we're still fetching the user role
  if (loading && !currentUserRole && !isSuperUser) {
    return (
      <div className="loading-container">
        <Loader />
      </div>
    );
  }

  return (
    <div className="ticket-dashboard admin">
      {/* Admin Management - Always visible to superusers and admins */}
      {(isSuperUser || currentUserRole === "admin") && (
        <>
          {renderSection(
            "Admin Management",
            displayedAdminUsers,
            adminSearchTerm,
            setAdminSearchTerm,
            handleDelete("admin"),
            "admin"
          )}
          <div style={{ marginBottom: "100px" }}></div>
        </>
      )}

      {/* Support Management - Visible to superusers and admins */}
      {(isSuperUser || currentUserRole === "admin") && (
        <>
          {renderSection(
            "Support Management",
            displayedSupportStaff,
            supportSearchTerm,
            setSupportSearchTerm,
            handleDelete("support"),
            "support"
          )}
          <div style={{ marginBottom: "100px" }}></div>
        </>
      )}

      {/* Technicians Management - Visible to superusers, admins, and support */}
      {(isSuperUser || ["admin", "support"].includes(currentUserRole)) && (
        <>
          {renderSection(
            "Technicians Management",
            displayedTechnicians,
            technicianSearchTerm,
            setTechnicianSearchTerm,
            handleDelete("technician"),
            "technician"
          )}
          <div style={{ marginBottom: "100px" }}></div>
        </>
      )}

      {/* User Management - Visible to all staff roles */}
      {renderSection(
        "User Management",
        displayedUsers,
        userSearchTerm,
        setUserSearchTerm,
        handleDelete("user"),
        "user"
      )}
    </div>
  );
};

export default ManageUsers;
