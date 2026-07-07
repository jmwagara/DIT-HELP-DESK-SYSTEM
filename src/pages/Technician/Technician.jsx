import React from "react";
import Sidebar from "../../components/Sidebar";
import TopBar from "../../components/TopBar";
import Dashboard from "../../components/Dashboard";
import Tickets from "../../components/Tickets";
import Organizations from "../../components/Organizations";
import Contacts from "../../components/Contacts";
import Documents from "../../components/Documents";
import AddOrganization from "../../components/AddOrganization";
import AddContact from "../../components/AddContact";
import OpenedTicket from "../../components/OpenedTicket";
import { Route, Routes, Navigate } from "react-router-dom";
import Profile from "../../components/Profile";
import Calendar from "../Support/components/Calendar";
import TicketHistory from "../Admin/components/TicketHistory";

const Technician = () => {
  return (
    <div className="page-container">
      <div className="left-section">
        <Sidebar role="technician" />
      </div>
      <div className="right-section">
        <TopBar role="technician" />
        <Routes>
          <Route path="/" element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<Dashboard role={"technician"} />} />
          <Route path="tickets" element={<Tickets role={"technician"} />} />
          <Route path="view-ticket/:ticketId" element={<OpenedTicket role={"technician"} />} />
          <Route path="contacts" element={<Contacts role={"technician"} />} />
          <Route path="add-contact" element={<AddContact />} />
          <Route path="organizations" element={<Organizations role={"technician"} />} />
          <Route path="add-organization" element={<AddOrganization />} />
          <Route path="documents" element={<Documents />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="profile" element={<Profile />} />
          <Route path="ticket-history/:ticketId" element={<TicketHistory />} />
        </Routes>
      </div>
    </div>
  );
};

export default Technician;
