import { useState, useEffect } from "react";
import TicketService from "../services/TicketService";

export const useDashboard = (role) => {
  const [dashboardData, setDashboardData] = useState({
    totalTickets: 0,
    ticketsDone: 0,
    ticketsInProgress: 0,
    ticketsOpen: 0,
    recentEvents: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        // Fetch tickets
        const tickets = await TicketService.getTickets();

        // Calculate dashboard metrics based on role
        const totalTickets = tickets.length;
        const ticketsDone = tickets.filter((ticket) => ticket.status === "Closed").length;
        const ticketsInProgress = tickets.filter(
          (ticket) => ticket.status === "In Progress"
        ).length;
        const ticketsOpen = tickets.filter((ticket) => ticket.status === "Open").length;

        // Create recent events from tickets
        const recentEvents = tickets
          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
          .slice(0, 5)
          .map((ticket) => ({
            id: ticket.id,
            title: ticket.title,
            status: ticket.status,
            createdAt: ticket.created_at,
            user: ticket.user.username,
            assignedTo: ticket.assigned_to?.username,
          }));

        // Set different metrics based on role
        if (role === "admin") {
          setDashboardData({
            ticketsOpen,
            ticketsInProgress,
            ticketsDone,
            recentEvents,
          });
        } else {
          setDashboardData({
            totalTickets,
            ticketsInProgress,
            recentEvents,
          });
        }
      } catch (err) {
        setError(err.message || "Failed to fetch dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [role]);

  return { dashboardData, loading, error };
};
