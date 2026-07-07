import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import DataTable from "./DataTable";
import { utils as XLSXUtils, write as XLSXWrite } from "xlsx";
import { saveAs } from "file-saver";
import "../styles/Tickets.css";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faReply,
  faTrashAlt,
  faPlus,
  faSync,
  faTicketAlt,
} from "@fortawesome/free-solid-svg-icons";
import DeleteModal from "./DeleteModal";
import { useOutsideClick } from "../hooks/useOutsideClick";
import { useDelete } from "../hooks/useDelete";
import TicketService from "../services/TicketService";
import { toast } from "react-toastify";

const Tickets = ({ role }) => {
  const navigate = useNavigate();
  const modalRef = useRef(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTab, setSelectedTab] = useState("");

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const response = await TicketService.getTickets();
      setTickets(response);
    } catch (error) {
      console.error("Error fetching tickets:", error);
      toast.error("Failed to fetch tickets. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  const filterTickets = useCallback((ticketsToFilter, term, tab) => {
    let filteredTickets = ticketsToFilter;
    if (tab) {
      if (tab === "open") {
        filteredTickets = filteredTickets.filter((ticket) => ticket.status === "Open");
      } else if (tab === "in progress") {
        filteredTickets = filteredTickets.filter((ticket) => ticket.status === "In Progress");
      } else if (tab === "closed") {
        filteredTickets = filteredTickets.filter((ticket) => ticket.status === "Closed");
      }
    }
    if (term.trim() !== "") {
      filteredTickets = filteredTickets.filter((ticket) =>
        Object.values(ticket).some(
          (value) => typeof value === "string" && value.toLowerCase().includes(term.toLowerCase())
        )
      );
    }
    return filteredTickets;
  }, []);

  const handleCreateTicket = () => {
    role === "user" ? navigate("/user/create-ticket") : navigate("/admin/create-ticket");
  };

  const handleOpenTicket = (row) => {
    if (role === "support") {
      navigate(`/support/view-ticket/${row.id}`);
    } else if (role === "admin") {
      navigate(`/admin/view-ticket/${row.id}`);
    } else if (role === "technician") {
      navigate(`/technician/view-ticket/${row.id}`);
    } else if (role === "user") {
      navigate(`/user/view-ticket/${row.id}`);
    }
  };

  const handleSearchInputChange = (event) => {
    setSearchTerm(event.target.value);
  };

  const handleFilterSelect = (tab) => {
    setSelectedTab(selectedTab === tab ? "" : tab);
  };

  const handleRefresh = async () => {
    try {
      await fetchTickets();
      toast.success("Tickets refreshed successfully");
    } catch (error) {
      console.error("Error refreshing tickets:", error);
      toast.error("Failed to refresh tickets. Please try again.");
    }
  };

  // Define columns for DataTable
  const columns = useMemo(() => {
    const baseColumns = [
      {
        header: "Title",
        key: "title",
      },
    ];

    // Modified columns logic to include assignedTo for all roles
    baseColumns.push({
      header: "Assigned To",
      key: "assigned_to_name",
      render: (value) => value || "Not Assigned",
    });

    baseColumns.push({
      header: "Status",
      key: "status",
    });

    // Add Priority column for staff roles only (not for users)
    if (role === "admin" || role === "support" || role === "technician") {
      baseColumns.push({
        header: "Priority",
        key: "priority",
        render: (value) => (
          <span
            className={`priority-badge priority-${value?.toLowerCase()}`}
            style={{
              padding: "4px 8px",
              borderRadius: "12px",
              fontSize: "12px",
              fontWeight: "bold",
              color: "white",
              backgroundColor:
                value === "HIGH"
                  ? "#dc3545"
                  : value === "MEDIUM"
                  ? "#ffc107"
                  : value === "LOW"
                  ? "#28a745"
                  : "#6c757d",
            }}
          >
            {value}
          </span>
        ),
      });
    }

    // Keep category only for support and admin
    if (role === "support" || role === "admin") {
      baseColumns.push({
        header: "Category",
        key: "category",
      });
    }

    baseColumns.push({
      header: "Created",
      key: "created_at_formatted",
    });

    return baseColumns;
  }, [role]);

  // Transform ticket data to match expected format
  const transformedTickets = useMemo(() => {
    return tickets.map((ticket) => ({
      ...ticket,
      assigned_to_name: ticket.assigned_to
        ? `${ticket.assigned_to.first_name} ${ticket.assigned_to.last_name}`
        : "Not Assigned",
      created_at_formatted: new Date(ticket.created_at).toLocaleString("en-US", {
        timeZone: "Africa/Nairobi",
      }),
    }));
  }, [tickets]);

  // Filter the transformed tickets data
  const filteredTickets = useMemo(() => {
    return filterTickets(transformedTickets, searchTerm, selectedTab);
  }, [transformedTickets, searchTerm, selectedTab, filterTickets]);

  const updateDisplayedTickets = useCallback((updatedTickets) => {
    setTickets(updatedTickets);
  }, []);

  const { openDeleteModal, closeDeleteModal, confirmDelete, modalActive } = useDelete(
    tickets,
    setTickets,
    updateDisplayedTickets,
    "Ticket deleted successfully!",
    async (ticketId) => {
      try {
        await TicketService.deleteTicket(ticketId);
        return true;
      } catch (error) {
        console.error("Error deleting ticket:", error);
        toast.error(error.message || "Failed to delete ticket");
        return false;
      }
    }
  );

  // Add this after the useDelete hook
  useOutsideClick(modalRef, closeDeleteModal);

  // Export functions
  const exportToExcel = () => {
    // Export all filtered tickets, not just the currently displayed page
    const exportData = filteredTickets.map((ticket) => {
      const { id, title, status, assigned_to, category, created_at } = ticket;
      return {
        Id: id,
        Title: title,
        Status: status,
        "Assigned To": assigned_to
          ? `${assigned_to.first_name} ${assigned_to.last_name}`
          : "Not Assigned",
        ...(role === "support" || role === "admin" ? { Category: category } : {}),
        Created: new Date(created_at).toLocaleString("en-US", {
          timeZone: "Africa/Nairobi",
        }),
      };
    });

    const ws = XLSXUtils.json_to_sheet(exportData);
    const wb = XLSXUtils.book_new();
    XLSXUtils.book_append_sheet(wb, ws, "Tickets");
    const excelBuffer = XLSXWrite(wb, { bookType: "xlsx", type: "array" });
    const data = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    saveAs(data, "tickets.xlsx");
  };

  const renderFilters = () => (
    <div className="ticket-filters">
      <span>Filter</span>
      <div className="ticket-filter-controls">
        <button
          className={selectedTab === "open" ? "ticket-filter-btn active" : "ticket-filter-btn"}
          onClick={() => handleFilterSelect("open")}
        >
          Open
        </button>
        <button
          className={
            selectedTab === "in progress" ? "ticket-filter-btn active" : "ticket-filter-btn"
          }
          onClick={() => handleFilterSelect("in progress")}
        >
          In&nbsp;Progress
        </button>
        <button
          className={selectedTab === "closed" ? "ticket-filter-btn active" : "ticket-filter-btn"}
          onClick={() => handleFilterSelect("closed")}
        >
          Closed
        </button>
      </div>
    </div>
  );

  return (
    <div className="ticket-dashboard">
      <h1>Ticket Dashboard</h1>
      <div className="ticket-controls-container">
        <div className="ticket-controls-top">
          <input
            type="text"
            placeholder="Search For a Ticket"
            className={`${role === "user" ? "search-input" : "search-input support"}`}
            value={searchTerm}
            onChange={handleSearchInputChange}
          />
          <div className="ticket-buttons">
            {role === "user" && (
              <button className="create-ticket-btn" onClick={handleCreateTicket}>
                <FontAwesomeIcon icon={faPlus} /> Create Ticket
              </button>
            )}
            {role === "admin" && (
              <button className="create-ticket-btn admin" onClick={handleCreateTicket}>
                <FontAwesomeIcon icon={faPlus} /> Create Ticket
              </button>
            )}
            <button className="export-btn" onClick={exportToExcel}>
              Export to Excel
            </button>
            <button className="refresh-button" onClick={handleRefresh} title="Refresh tickets">
              <FontAwesomeIcon icon={faSync} />
            </button>
          </div>
        </div>
        {(role === "support" || role === "admin") && (
          <div className="ticket-controls-bottom">{renderFilters()}</div>
        )}
      </div>
      <div className="table-responsive">
        {loading ? (
          <div className="loading-message">Loading tickets...</div>
        ) : (
          <DataTable
            columns={columns}
            data={filteredTickets}
            onDelete={(index) => {
              const ticket = filteredTickets[index];
              if (role === "admin" || (role === "user" && ticket && ticket.status === "Open")) {
                openDeleteModal(ticket.id);
              } else {
                toast.error("You don't have permission to delete tickets");
              }
            }}
            onEdit={(index) => {
              const ticket = filteredTickets[index];
              if (ticket) {
                handleOpenTicket(ticket);
              }
            }}
            searchTerm={searchTerm}
            showTicketButton={false}
            itemsPerPage={10}
            showDeleteButton={(item) =>
              role === "admin" || (role === "user" && item.status === "Open")
            }
          />
        )}
      </div>
      {modalActive && (
        <DeleteModal
          item="Ticket"
          confirmAction={confirmDelete}
          cancelAction={closeDeleteModal}
          modalRef={modalRef}
        />
      )}
    </div>
  );
};

export default Tickets;
