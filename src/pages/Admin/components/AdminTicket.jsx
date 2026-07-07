import React, { useState, useRef, useEffect } from "react";
import {
  FaChevronDown,
  FaCheck,
  FaImage,
  FaFileAlt,
  FaSync,
  FaBell,
  FaTrash,
} from "react-icons/fa";
import "../styles/AdminTicket.css";
import { useOutsideClick } from "../../../hooks/useOutsideClick";
import { useNavigate, useParams } from "react-router-dom";
import TicketService from "../../../services/TicketService";
import { toast } from "react-toastify";
import { useAuth } from "../../../hooks/useAuth";
import TicketReplies from "../../../components/TicketReplies";

const AdminTicket = () => {
  const navigate = useNavigate();
  const { ticketId } = useParams();
  const { getUserRole } = useAuth();
  const [isStatusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [isReminderDropdownOpen, setReminderDropdownOpen] = useState(false);
  const [isPriorityDropdownOpen, setPriorityDropdownOpen] = useState(false);
  const [selectedReminders, setSelectedReminders] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedPriority, setSelectedPriority] = useState(null);
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [isAssignDropdownOpen, setAssignDropdownOpen] = useState(false);
  const [selectedAssignee, setSelectedAssignee] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingReminders, setLoadingReminders] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isUpdatingPriority, setIsUpdatingPriority] = useState(false);
  const [isSettingReminder, setIsSettingReminder] = useState(false);

  const statusDropdownRef = useRef(null);
  const assignDropdownRef = useRef(null);
  const reminderDropdownRef = useRef(null);
  const priorityDropdownRef = useRef(null);

  useEffect(() => {
    fetchTicket();
    fetchUsers();
    getCurrentUser();
  }, [ticketId]);

  useEffect(() => {
    // Fetch reminders when we have a ticket and current user
    if (ticket && currentUser) {
      fetchTicketReminders();
    }
  }, [ticket, currentUser]);

  const getCurrentUser = async () => {
    try {
      const { userData } = await getUserRole();
      setCurrentUser(userData);
    } catch (error) {
      console.error("Error fetching current user:", error);
    }
  };

  const fetchTicket = async () => {
    try {
      setLoading(true);
      const response = await TicketService.getTicket(ticketId);
      setTicket(response);
      setSelectedStatus(response.status);
      setSelectedPriority(response.priority);
      setSelectedAssignee(response.assigned_to);
    } catch (error) {
      console.error("Error fetching ticket:", error);
      toast.error("Failed to fetch ticket details. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await TicketService.getUsers();
      // Include all users for assignment
      const allUsers = [
        ...(response.admin_users || []),
        ...(response.support_users || []),
        ...(response.technician_users || []),
      ];
      // Filter out the current user from the list
      const filteredUsers = allUsers.filter((user) => user.user_id !== currentUser?.user_id);
      setUsers(filteredUsers);
      setFilteredUsers(filteredUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to fetch users. Please try again later.");
    }
  };

  const fetchTicketReminders = async () => {
    try {
      setLoadingReminders(true);
      const reminders = await TicketService.getTicketReminders(ticketId);

      // Map the reminders to a more readable format
      const reminderMap = reminders.map((reminder) => {
        let displayType = "";
        switch (reminder.reminder_type) {
          case "TEST":
            displayType = "5 Minutes (Test)";
            break;
          case "1_HOUR":
            displayType = "1 Hour";
            break;
          case "1_DAY":
            displayType = "1 Day";
            break;
          case "1_WEEK":
            displayType = "1 Week";
            break;
          case "2_WEEKS":
            displayType = "2 Weeks";
            break;
          default:
            displayType = reminder.reminder_type;
        }

        return {
          id: reminder.id,
          type: reminder.reminder_type,
          displayType: displayType,
          scheduledTime: new Date(reminder.scheduled_time),
        };
      });

      setSelectedReminders(reminderMap);
    } catch (error) {
      console.error("Error fetching reminders:", error);
    } finally {
      setLoadingReminders(false);
    }
  };

  const handleStatusClick = async (status) => {
    if (isUpdatingStatus) return; // Prevent duplicate requests

    try {
      // Only update status if it's different from current
      if (selectedStatus !== status) {
        setIsUpdatingStatus(true);
        setStatusDropdownOpen(false); // Close dropdown immediately

        await TicketService.updateTicket(ticketId, { status });
        toast.success("Ticket status updated successfully");
        // Use await to make sure fetchTicket completes before continuing
        await fetchTicket();
        setIsUpdatingStatus(false);
      } else {
        // Just close dropdown if status is the same
        setStatusDropdownOpen(false);
      }
    } catch (error) {
      console.error("Error updating ticket status:", error);
      toast.error("Failed to update ticket status. Please try again.");
      setIsUpdatingStatus(false);
    }
  };

  const handlePriorityClick = async (priority) => {
    if (isUpdatingPriority) return; // Prevent duplicate requests

    try {
      // Only update priority if it's different from current
      if (selectedPriority !== priority) {
        setIsUpdatingPriority(true);
        setPriorityDropdownOpen(false); // Close dropdown immediately

        await TicketService.updateTicketPriority(ticketId, priority);
        toast.success("Ticket priority updated successfully");
        // Use await to make sure fetchTicket completes before continuing
        await fetchTicket();
        setIsUpdatingPriority(false);
      } else {
        // Just close dropdown if priority is the same
        setPriorityDropdownOpen(false);
      }
    } catch (error) {
      console.error("Error updating ticket priority:", error);
      toast.error("Failed to update ticket priority. Please try again.");
      setIsUpdatingPriority(false);
    }
  };

  const handleAssignClick = async () => {
    try {
      if (!selectedAssignee) {
        toast.error("Please select a user to assign the ticket to");
        return;
      }

      await TicketService.assignTicket(ticketId, selectedAssignee.user_id);
      toast.success("Ticket assigned successfully");
      setAssignDropdownOpen(false);
      await fetchTicket();
    } catch (error) {
      console.error("Error assigning ticket:", error);
      if (error.message === "the user is not an admin") {
        toast.error("Only admin users can be assigned to tickets");
      } else {
        toast.error(error.message || "Failed to assign ticket");
      }
    }
  };

  const handleAssignToUser = async (user) => {
    if (isAssigning) return; // Prevent duplicate requests

    try {
      setIsAssigning(true);
      setAssignDropdownOpen(false); // Close dropdown immediately

      await TicketService.assignTicket(ticketId, user.user_id);
      toast.success("Ticket assigned successfully");
      setSelectedAssignee(user);
      await fetchTicket();
      setIsAssigning(false);
    } catch (error) {
      console.error("Error assigning ticket:", error);
      toast.error("Failed to assign ticket. Please try again.");
      setIsAssigning(false); // Reset in case of error
    }
  };

  const handleClickHistory = () => {
    navigate(`/admin/ticket-history/${ticketId}`);
  };

  const handleReminderClick = async (reminderType, displayName) => {
    if (isSettingReminder) return; // Prevent duplicate requests

    try {
      // Check if we already have this reminder type
      const exists = selectedReminders.some((r) => r.type === reminderType);
      if (exists) {
        toast.info(`You already have a ${displayName} reminder set`);
        setReminderDropdownOpen(false);
        return;
      }

      setIsSettingReminder(true);
      setReminderDropdownOpen(false); // Close dropdown immediately

      await TicketService.setTicketReminder(ticketId, reminderType);

      // Refresh reminders
      await fetchTicketReminders();

      toast.success(`Reminder set for ${displayName}`);
      setIsSettingReminder(false);
    } catch (error) {
      console.error("Error setting reminder:", error);
      const errorMessage = error.message || "Failed to set reminder";
      toast.error(errorMessage);
      setIsSettingReminder(false);
    }
  };

  const handleDeleteReminder = async (reminderId) => {
    try {
      await TicketService.deleteReminder(reminderId);

      // Update the local state
      setSelectedReminders((prevReminders) =>
        prevReminders.filter((reminder) => reminder.id !== reminderId)
      );

      toast.success("Reminder deleted successfully");
    } catch (error) {
      console.error("Error deleting reminder:", error);
      toast.error("Failed to delete reminder. Please try again.");
    }
  };

  const handleRefresh = async () => {
    try {
      await fetchTicket();
      await fetchUsers();
      await fetchTicketReminders();
      toast.success("Ticket refreshed successfully");
    } catch (error) {
      console.error("Error refreshing ticket:", error);
      toast.error("Failed to refresh ticket. Please try again.");
    }
  };

  useOutsideClick(statusDropdownRef, () => setStatusDropdownOpen(false));
  useOutsideClick(assignDropdownRef, () => setAssignDropdownOpen(false));
  useOutsideClick(reminderDropdownRef, () => setReminderDropdownOpen(false));
  useOutsideClick(priorityDropdownRef, () => setPriorityDropdownOpen(false));

  if (loading) {
    return <div className="loading-message">Loading ticket details...</div>;
  }

  if (!ticket) {
    return <div className="error-message">Ticket not found</div>;
  }

  // Determine attachment icon based on file type
  const getAttachmentIcon = (attachmentUrl) => {
    if (!attachmentUrl) return null;
    const extension = attachmentUrl.split(".").pop().toLowerCase();
    const imageExtensions = ["jpg", "jpeg", "png", "gif", "bmp"];
    return imageExtensions.includes(extension) ? <FaImage /> : <FaFileAlt />;
  };

  const formatReminderDate = (date) => {
    return date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="admin-ticket-details admin">
      <div className="openticket-header">
        <div className="header-title-section">
          <h1>Ticket Details</h1>
          <button className="refresh-button" onClick={handleRefresh} title="Refresh ticket">
            <FaSync />
          </button>
        </div>
        <div className="admin-dropdowns-container">
          <div className="admin-dropdown" ref={reminderDropdownRef}>
            <button
              className={`admin-dropdown-button reminder ${isSettingReminder ? "loading" : ""}`}
              onClick={() => !isSettingReminder && setReminderDropdownOpen(!isReminderDropdownOpen)}
              disabled={isSettingReminder}
            >
              <FaBell className="reminder-icon" />
              {isSettingReminder ? "Setting..." : "Set Reminder"}
              {!isSettingReminder && <FaChevronDown />}
            </button>
            {isReminderDropdownOpen && !isSettingReminder && (
              <ul className="admin-dropdown-menu reminder">
                <li onClick={() => handleReminderClick("TEST", "5 Minutes (Test)")}>
                  5 Minutes (Test)
                </li>
                <li onClick={() => handleReminderClick("1_HOUR", "1 Hour")}>1 Hour</li>
                <li onClick={() => handleReminderClick("1_DAY", "1 Day")}>1 Day</li>
                <li onClick={() => handleReminderClick("1_WEEK", "1 Week")}>1 Week</li>
                <li onClick={() => handleReminderClick("2_WEEKS", "2 Weeks")}>2 Weeks</li>
              </ul>
            )}
          </div>

          <div className="admin-dropdown" ref={statusDropdownRef}>
            <button
              className={`admin-dropdown-button status ${isUpdatingStatus ? "loading" : ""}`}
              onClick={() => !isUpdatingStatus && setStatusDropdownOpen(!isStatusDropdownOpen)}
              disabled={isUpdatingStatus}
            >
              {isUpdatingStatus ? "Updating..." : selectedStatus || "Assign Ticket Status"}
              {!isUpdatingStatus && <FaChevronDown />}
            </button>
            {isStatusDropdownOpen && !isUpdatingStatus && (
              <ul className="admin-dropdown-menu status">
                <li onClick={() => handleStatusClick("Open")}>
                  Open
                  {selectedStatus === "Open" && <FaCheck className="tick-icon" />}
                </li>
                <li onClick={() => handleStatusClick("In Progress")}>
                  In Progress
                  {selectedStatus === "In Progress" && <FaCheck className="tick-icon" />}
                </li>
                <li onClick={() => handleStatusClick("Closed")}>
                  Closed
                  {selectedStatus === "Closed" && <FaCheck className="tick-icon" />}
                </li>
              </ul>
            )}
          </div>

          <div className="admin-dropdown" ref={priorityDropdownRef}>
            <button
              className={`admin-dropdown-button priority ${isUpdatingPriority ? "loading" : ""}`}
              onClick={() =>
                !isUpdatingPriority && setPriorityDropdownOpen(!isPriorityDropdownOpen)
              }
              disabled={isUpdatingPriority}
            >
              {isUpdatingPriority ? "Updating..." : selectedPriority || "Set Priority"}
              {!isUpdatingPriority && <FaChevronDown />}
            </button>
            {isPriorityDropdownOpen && !isUpdatingPriority && (
              <ul className="admin-dropdown-menu priority">
                <li onClick={() => handlePriorityClick("HIGH")}>
                  <div className="priority-option">
                    <span
                      className="priority-badge priority-high"
                      style={{
                        backgroundColor: "#dc3545",
                        color: "white",
                        padding: "2px 6px",
                        borderRadius: "8px",
                        fontSize: "10px",
                      }}
                    >
                      HIGH
                    </span>
                    High Priority
                  </div>
                  {selectedPriority === "HIGH" && <FaCheck className="tick-icon" />}
                </li>
                <li onClick={() => handlePriorityClick("MEDIUM")}>
                  <div className="priority-option">
                    <span
                      className="priority-badge priority-medium"
                      style={{
                        backgroundColor: "#ffc107",
                        color: "#212529",
                        padding: "2px 6px",
                        borderRadius: "8px",
                        fontSize: "10px",
                      }}
                    >
                      MEDIUM
                    </span>
                    Medium Priority
                  </div>
                  {selectedPriority === "MEDIUM" && <FaCheck className="tick-icon" />}
                </li>
                <li onClick={() => handlePriorityClick("LOW")}>
                  <div className="priority-option">
                    <span
                      className="priority-badge priority-low"
                      style={{
                        backgroundColor: "#28a745",
                        color: "white",
                        padding: "2px 6px",
                        borderRadius: "8px",
                        fontSize: "10px",
                      }}
                    >
                      LOW
                    </span>
                    Low Priority
                  </div>
                  {selectedPriority === "LOW" && <FaCheck className="tick-icon" />}
                </li>
              </ul>
            )}
          </div>

          <div className="admin-dropdown" ref={assignDropdownRef}>
            <button
              className={`admin-dropdown-button assign ${isAssigning ? "assigning" : ""}`}
              onClick={() => !isAssigning && setAssignDropdownOpen(!isAssignDropdownOpen)}
              disabled={isAssigning}
            >
              {isAssigning
                ? "Assigning..."
                : selectedAssignee
                ? `${selectedAssignee.first_name} ${selectedAssignee.last_name}`
                : "Assign To"}
              {!isAssigning && <FaChevronDown />}
            </button>
            {isAssignDropdownOpen && !isAssigning && (
              <ul className="admin-dropdown-menu assign">
                <input
                  type="text"
                  placeholder="Search users..."
                  className="user-search-input"
                  onChange={(e) => {
                    const searchTerm = e.target.value.toLowerCase();
                    if (!searchTerm) {
                      setFilteredUsers(users);
                    } else {
                      const filtered = users.filter((user) =>
                        `${user.first_name} ${user.last_name}`.toLowerCase().includes(searchTerm)
                      );
                      setFilteredUsers(filtered);
                    }
                  }}
                  onClick={(e) => e.stopPropagation()}
                />
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <li key={user.user_id} onClick={() => handleAssignToUser(user)}>
                      {user.first_name} {user.last_name}
                      {selectedAssignee?.user_id === user.user_id && (
                        <FaCheck className="tick-icon" />
                      )}
                    </li>
                  ))
                ) : (
                  <li className="no-results">This user is not available</li>
                )}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Active Reminders Section */}
      {selectedReminders.length > 0 && (
        <div className="active-reminders">
          <h3>Active Reminders</h3>
          <div className="reminder-badges">
            {selectedReminders.map((reminder) => (
              <div key={reminder.id} className="reminder-badge">
                <span className="reminder-type">
                  <FaBell className="reminder-icon box" style={{ color: "#2674bd" }} />{" "}
                  {reminder.displayType}
                </span>
                <span className="reminder-time">{formatReminderDate(reminder.scheduledTime)}</span>
                <button
                  className="delete-reminder-btn"
                  onClick={() => handleDeleteReminder(reminder.id)}
                  title="Delete reminder"
                >
                  <FaTrash />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="admin-ticket-heading">
        <h3>Title: </h3>
        <span>{ticket.title}</span>
      </div>
      <div className="admin-ticket-description">
        <h3>Description</h3>
        <div dangerouslySetInnerHTML={{ __html: ticket.description }} />
      </div>
      <div className="admin-ticket-heading">
        <h3>Category: </h3>
        <span>{ticket.category}</span>
      </div>
      <div className="admin-ticket-heading">
        <h3>Created By: </h3>
        <span>
          {ticket.user?.first_name} {ticket.user?.last_name}
        </span>
      </div>
      <div className="admin-ticket-heading">
        <h3>Created At: </h3>
        <span>
          {new Date(ticket.created_at).toLocaleString("en-US", {
            timeZone: "Africa/Nairobi",
          })}
        </span>
      </div>

      {ticket.attachment && (
        <div className="admin-attachments">
          <h3>Attachments</h3>
          <div className="admin-attachment-item">
            {getAttachmentIcon(ticket.attachment_url)}
            <a href={ticket.attachment_url} target="_blank" rel="noopener noreferrer">
              View Attachment
            </a>
          </div>
        </div>
      )}

      {/* Ticket Replies Component */}
      <TicketReplies ticketId={ticketId} role="admin" currentUser={currentUser} />

      <button onClick={handleClickHistory} className="openticket-history-link">
        See Ticket History
      </button>
    </div>
  );
};

export default AdminTicket;
