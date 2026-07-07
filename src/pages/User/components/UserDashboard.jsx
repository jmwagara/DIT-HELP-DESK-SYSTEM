import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faTicketAlt, faCheck, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import { useDashboard } from "../../../hooks/useDashboard";
import { useAuth } from "../../../hooks/useAuth";

const UserDashboard = () => {
  const { dashboardData, loading, error } = useDashboard("user");
  const { userRole } = useAuth();

  if (loading) {
    return (
      <div className="dashboard-container">
        <div className="loading-spinner">
          <FontAwesomeIcon icon={faSpinner} spin size="3x" />
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-container">
        <div className="error-message">
          <p>Error loading dashboard: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-left">
        <div className="dashboard-icon">
          <FontAwesomeIcon icon={faUser} size="6x" />
        </div>
        <h3>{userRole?.toUpperCase()}</h3>
        <Link to="/user/profile">Your Profile</Link>
      </div>
      <div className="dashboard-right">
        <h1 className="dashboard-title">DASHBOARD</h1>
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <FontAwesomeIcon icon={faTicketAlt} size="2x" color="#007BFF" />
            <div className="card-content">
              <p>Total Tickets</p>
              <h3>{dashboardData.totalTickets}</h3>
            </div>
          </div>
          <div className="dashboard-card">
            <FontAwesomeIcon icon={faCheck} size="2x" color="green" />
            <div className="card-content">
              <p>Tickets Done</p>
              <h3>{dashboardData.ticketsDone}</h3>
            </div>
          </div>
        </div>
        <h2>Recent Events</h2>
        {dashboardData.recentEvents.map((event) => (
          <div key={`${event.id}-${event.updatedAt}`} className="dashboard-box">
            <div>
              <h3>{event.user}</h3>
              <span>
                {event.status === "Closed" && "closed"}
                {event.status === "Open" && "opened"}
                {event.status === "In Progress" && "updated"}
                {" ticket "}
                <Link to={`/user/view-ticket/${event.id}`}>
                  #{event.id} - {event.title}
                </Link>
                {event.assignedTo && ` (Assigned to: ${event.assignedTo})`}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default UserDashboard;
