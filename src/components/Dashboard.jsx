import React from "react";
import "../styles/Dashboard.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUser, faTicketAlt, faCheck, faSpinner, faClock } from "@fortawesome/free-solid-svg-icons";
import { Link } from "react-router-dom";
import { useDashboard } from "../hooks/useDashboard";
import { useAuth } from "../hooks/useAuth";
import AdminDashboard from "../pages/Admin/components/AdminDashboard";
import SupportDashboard from "../pages/Support/components/SupportDashboard";
import TechnicianDashboard from "../pages/Technician/components/TechnicianDashboard";

const Dashboard = ({ role }) => {
  const { dashboardData, loading, error } = useDashboard(role);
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

  if (!["user", "support", "admin", "technician"].includes(role)) {
    return (
      <div className="dashboard-error">
        <h2>Dashboard not available for this role</h2>
        <p>Please contact your administrator for assistance.</p>
      </div>
    );
  }

  // Return role-specific dashboards
  if (role === "admin") {
    return <AdminDashboard />;
  }

  if (role === "support") {
    return <SupportDashboard />;
  }

  if (role === "technician") {
    return <TechnicianDashboard />;
  }

  // User dashboard
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-left">
        <FontAwesomeIcon icon={faUser} size="3x" className="dashboard-icon" />
        <Link to="/user/profile">View Profile</Link>
      </div>
      <div className="dashboard-right">
        <h1 className="dashboard-title">Your Ticket Summary</h1>
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <FontAwesomeIcon icon={faTicketAlt} size="2x" color="#007BFF" />
            <div className="card-content">
              <p>Total Tickets</p>
              <h3>{dashboardData.totalTickets || 0}</h3>
            </div>
          </div>
          <div className="dashboard-card">
            <FontAwesomeIcon icon={faClock} size="2x" color="#FFA500" />
            <div className="card-content">
              <p>In Progress</p>
              <h3>{dashboardData.ticketsInProgress || 0}</h3>
            </div>
          </div>
        </div>
        <h2 className="recent-tickets">Recent Tickets</h2>
        {dashboardData.recentEvents && dashboardData.recentEvents.length > 0 ? (
          dashboardData.recentEvents.map((event) => (
            <div key={event.id} className="dashboard-box">
              <div>
                <h3>{event.title}</h3>
                <span>Created at: {formatDate(event.createdAt)}</span>
                <span>Status: {event.status}</span>
                {event.assignedTo && <span>Assigned to: {event.assignedTo}</span>}
              </div>
            </div>
          ))
        ) : (
          <p>No recent tickets</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
