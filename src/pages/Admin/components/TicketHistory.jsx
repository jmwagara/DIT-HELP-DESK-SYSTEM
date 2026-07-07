import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "../styles/TicketHistory.css";
import TicketService from "../../../services/TicketService";
import { toast } from "react-toastify";
import DataTable from "../../../components/DataTable";
import { FaArrowLeft, FaHistory } from "react-icons/fa";

const TicketHistory = () => {
  const navigate = useNavigate();
  const { ticketId } = useParams();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    fetchTicketHistory();
  }, [ticketId]);

  // Function to remove HTML tags from text
  const removeHtmlTags = (html) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || "";
  };

  const fetchTicketHistory = async () => {
    try {
      setLoading(true);
      const response = await TicketService.getTicket(ticketId);

      // Create history items from ticket data
      const historyItems = [];

      // Add ticket creation
      historyItems.push({
        id: 1,
        date: new Date(response.created_at).toLocaleDateString("en-US"),
        time: new Date(response.created_at).toLocaleTimeString("en-US"),
        action: "Ticket Created",
        user: `${response.user?.first_name} ${response.user?.last_name}`,
        comments: removeHtmlTags(response.description),
      });

      // Add status changes if any
      if (response.status !== "Open") {
        historyItems.push({
          id: 2,
          date: new Date(response.updated_at).toLocaleDateString("en-US"),
          time: new Date(response.updated_at).toLocaleTimeString("en-US"),
          action: `Status changed to ${response.status}`,
          user: response.assigned_to
            ? `${response.assigned_to?.first_name} ${response.assigned_to?.last_name}`
            : "System",
          comments:
            response.status === "Closed" ? "Ticket closed" : "Ticket assigned and status updated",
        });
      }

      // Add assignment if ticket is assigned
      if (response.assigned_to) {
        historyItems.push({
          id: 3,
          date: new Date(response.updated_at).toLocaleDateString("en-US"),
          time: new Date(response.updated_at).toLocaleTimeString("en-US"),
          action: "Ticket Assigned",
          user: `${response.assigned_to?.first_name} ${response.assigned_to?.last_name}`,
          comments: `Assigned to ${response.assigned_to?.first_name} ${response.assigned_to?.last_name}`,
        });
      }

      // Fetch ticket replies to get internal notes
      try {
        const replies = await TicketService.getTicketReplies(ticketId);

        // Filter for internal notes only
        const internalNotes = replies.filter((reply) => reply.is_internal);

        // Add internal notes to history items
        internalNotes.forEach((note, index) => {
          historyItems.push({
            id: 4 + index,
            date: new Date(note.created_at).toLocaleDateString("en-US"),
            time: new Date(note.created_at).toLocaleTimeString("en-US"),
            action: "Internal Note",
            user: `${note.sender.first_name} ${note.sender.last_name}`,
            comments: removeHtmlTags(note.message),
            original_date: note.created_at,
          });
        });
      } catch (error) {
        console.error("Error fetching ticket replies:", error);
      }

      // Sort history items by date and time
      historyItems.sort((a, b) => {
        const dateA = a.original_date ? new Date(a.original_date) : new Date(`${a.date} ${a.time}`);
        const dateB = b.original_date ? new Date(b.original_date) : new Date(`${b.date} ${b.time}`);
        return dateA - dateB;
      });

      setHistory(historyItems);
    } catch (error) {
      console.error("Error fetching ticket history:", error);
      toast.error("Failed to fetch ticket history. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: "date",
      header: "Date",
      className: "date-column",
    },
    {
      key: "time",
      header: "Time",
      className: "time-column",
    },
    {
      key: "action",
      header: "Action",
      className: "action-column",
      render: (value) => (
        <div className={`action-cell ${value === "Internal Note" ? "internal-note-action" : ""}`}>
          {value}
        </div>
      ),
    },
    {
      key: "user",
      header: "User",
      className: "user-column",
    },
    {
      key: "comments",
      header: "Comments",
      className: "comments-column",
    },
  ];

  return (
    <div className="ticket-history-container">
      <div className="ticket-history-header">
        <button className="back-button" onClick={() => navigate(-1)}>
          <FaArrowLeft /> Back
        </button>
        <div className="header-title">
          <FaHistory className="header-icon" />
          <h1>Ticket History</h1>
        </div>
      </div>

      <div className="ticket-controls">
        <input
          type="text"
          placeholder="Search history..."
          className="search-input"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="loading-message">Loading ticket history...</div>
      ) : history.length > 0 ? (
        <DataTable
          data={history}
          columns={columns}
          searchTerm={searchTerm}
          itemsPerPage={10}
        />
      ) : (
        <div className="no-history-message">No history available for this ticket</div>
      )}
    </div>
  );
};

export default TicketHistory;
