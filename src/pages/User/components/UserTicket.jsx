import React, { useState, useEffect } from "react";
import "../styles/UserTicket.css";
import { FaImage, FaFileAlt, FaDownload } from "react-icons/fa";
import { useParams } from "react-router-dom";
import TicketService from "../../../services/TicketService";
import { toast } from "react-toastify";
import { useAuth } from "../../../hooks/useAuth";
import TicketReplies from "../../../components/TicketReplies";

const UserTicket = () => {
  const { ticketId } = useParams();
  const { getUserRole } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    fetchTicket();
    getCurrentUser();
  }, [ticketId]);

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
    } catch (error) {
      console.error("Error fetching ticket:", error);
      toast.error("Failed to fetch ticket details. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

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

  const downloadAttachment = async () => {
    try {
      const blob = await TicketService.downloadAttachment(ticketId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      // Extract filename from url or use default
      const filename = ticket.attachment_url.split("/").pop() || "attachment";
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading attachment:", error);
      toast.error("Failed to download attachment. Please try again.");
    }
  };

  return (
    <div className="admin-ticket-details">
      <div className="admin-header">
        <h1>Ticket Details</h1>
        <span
          className={`ticket-status ${
            ticket.status ? ticket.status.toLowerCase().replace(" ", "-") : ""
          }`}
        >
          {ticket.status}
        </span>
      </div>

      <div className="admin-ticket-body">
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
        {ticket.assigned_to && (
          <div className="admin-ticket-heading">
            <h3>Assigned To: </h3>
            <span>
              {ticket.assigned_to?.first_name} {ticket.assigned_to?.last_name}
            </span>
          </div>
        )}
        <div className="admin-ticket-heading">
          <h3>Created At: </h3>
          <span>
            {new Date(ticket.created_at).toLocaleString("en-US", { timeZone: "Africa/Nairobi" })}
          </span>
        </div>

        {ticket.attachment && (
          <div className="admin-attachments">
            <h3>Attachments</h3>
            <div className="admin-attachment-item">
              {getAttachmentIcon(ticket.attachment_url)}
              <button onClick={downloadAttachment} className="attachment-download-btn">
                <FaDownload /> Download Attachment
              </button>
            </div>
          </div>
        )}

        {/* Ticket Replies Component */}
        <TicketReplies ticketId={ticketId} role="user" currentUser={currentUser} />
      </div>
    </div>
  );
};

export default UserTicket;
