import React from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import TopBar from "../../components/TopBar";
import Dashboard from "../../components/Dashboard";
import Tickets from "../../components/Tickets";
import Organizations from "../../components/Organizations";
import Contacts from "../../components/Contacts";
import Documents from "../../components/Documents";
import Calendar from "./components/Calendar";
import AddOrganization from "../../components/AddOrganization";
import AddContact from "../../components/AddContact";
import OpenedTicket from "../../components/OpenedTicket";
import Profile from "../../components/Profile";
import TicketHistory from "../Admin/components/TicketHistory";

const Support = () => {
  return (
    <div className="page-container">
      <div className="left-section">
        <Sidebar role="support" />
      </div>
      <div className="right-section">
        <TopBar role="support" />
        <Routes>
          <Route path="/" element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<Dashboard role={"support"} />} />
          <Route path="tickets" element={<Tickets role={"support"} />} />
          <Route path="view-ticket/:ticketId" element={<OpenedTicket role={"support"} />} />
          <Route path="contacts" element={<Contacts role={"support"} />} />
          <Route path="add-contact" element={<AddContact />} />
          <Route path="contacts/:id/edit" element={<AddContact editMode={true} />} />
          <Route path="organizations" element={<Organizations role={"support"} />} />
          <Route path="add-organization" element={<AddOrganization />} />
          <Route path="edit-organization/:id" element={<AddOrganization />} />
          <Route path="documents" element={<Documents />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="profile" element={<Profile />} />
          <Route path="ticket-history/:ticketId" element={<TicketHistory />} />
        </Routes>
      </div>
    </div>
  );
};

export default Support;
