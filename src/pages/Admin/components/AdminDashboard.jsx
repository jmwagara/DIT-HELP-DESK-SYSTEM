import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTicketAlt, faCheck, faClock, faList } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import TicketCard from "../../../components/TicketCard";
import TicketService from "../../../services/TicketService";

const AdminDashboard = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ticketStats, setTicketStats] = useState({
    total: 0,
    open: 0,
    closed: 0,
    inProgress: 0,
  });

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        setLoading(true);
        const response = await TicketService.getTickets();
        setTickets(response);

        // Calculate ticket statistics
        const stats = {
          total: response.length,
          open: response.filter((ticket) => ticket.status === "Open").length,
          closed: response.filter((ticket) => ticket.status === "Closed").length,
          inProgress: response.filter((ticket) => ticket.status === "In Progress").length,
        };
        setTicketStats(stats);
      } catch (err) {
        setError(err.message || "Failed to fetch tickets");
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, []);

  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const filteredTickets = tickets.filter(
    (ticket) => {
      if (!ticket) return false;
      
      const titleMatch = ticket.title ? ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) : false;
      const usernameMatch = ticket.user?.username ? ticket.user.username.toLowerCase().includes(searchTerm.toLowerCase()) : false;
      const createdAtMatch = typeof ticket.created_at === 'string' ? ticket.created_at.toLowerCase().includes(searchTerm.toLowerCase()) : false;
      const statusMatch = ticket.status ? ticket.status.toLowerCase().includes(searchTerm.toLowerCase()) : false;
      
      return titleMatch || usernameMatch || createdAtMatch || statusMatch;
    }
  );


  if (loading) {
    return (
      <div className="support-dashboard-container">
        <div className="loading-spinner">
          <FontAwesomeIcon icon={faClock} spin size="3x" />
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="support-dashboard-container">
        <div className="error-message">
          <p>Error loading dashboard: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="support-dashboard-container">
      <h1 className="ticket-summary">Your Ticket Summary</h1>
      <div className="support-dashboard-cards">
        <div className="dashboard-card support">
          <FontAwesomeIcon icon={faList} size="2x" color="#4B0082" />
          <div className="card-content">
            <p>Total Tickets</p>
            <h3>{ticketStats.total}</h3>
          </div>
        </div>
        <div className="dashboard-card support">
          <FontAwesomeIcon icon={faTicketAlt} size="2x" color="#007BFF" />
          <div className="card-content">
            <p>Open Tickets</p>
            <h3>{ticketStats.open}</h3>
          </div>
        </div>
        <div className="dashboard-card support">
          <FontAwesomeIcon icon={faClock} size="2x" color="#FFA500" />
          <div className="card-content">
            <p>In Progress</p>
            <h3>{ticketStats.inProgress}</h3>
          </div>
        </div>
        <div className="dashboard-card support">
          <FontAwesomeIcon icon={faCheck} size="2x" color="green" />
          <div className="card-content">
            <p>Closed Tickets</p>
            <h3>{ticketStats.closed}</h3>
          </div>
        </div>
      </div>
      <div className="support-search">
        <input
          type="text"
          placeholder="Search For a Ticket..."
          value={searchTerm}
          onChange={handleSearchChange}
          className="dashboard-search-input"
        />
        <button onClick={() => setSearchTerm(searchTerm)}>Search</button>
      </div>
      <h2 className="recent-tickets">Recent Tickets</h2>
      <div className="ticket-cards">
        {filteredTickets.map((ticket) => (

          <Link 
            key={ticket.id} 
            to={`/admin/view-ticket/${ticket.id}`} 
            className="ticket-link"
          >
            <div className="dashboard-box">
              <div>
                <h3>{ticket.title || 'Untitled Ticket'}</h3>
                <span>Created by: {ticket.creator || 'Unknown'}</span>
                <span>Submitted: {ticket.created_at ? new Date(ticket.created_at).toLocaleString() : 'Unknown date'}</span>
                {ticket.assignee && <span>Assigned to: {ticket.assignee}</span>}
              </div>

            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
