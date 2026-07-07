import React from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import TopBar from "../../components/TopBar";
import AdminDashboard from "./components/AdminDashboard";
import ManageUsers from "./components/ManageUsers";
import ViewAllUsers from "./components/ViewAllUsers";
import OpenedTicket from "../../components/OpenedTicket";
import Tickets from "../../components/Tickets";
import Organizations from "../../components/Organizations";
import Contacts from "../../components/Contacts";
import Documents from "../../components/Documents";
import AddOrganization from "../../components/AddOrganization";
import AddContact from "../../components/AddContact";
import CreateTicket from "../../components/CreateTicket";
import Profile from "../../components/Profile";
import TicketHistory from "./components/TicketHistory";
import EditUser from "./components/EditUser";
import Register from "../Register";
import Calendar from "../Support/components/Calendar";

const Admin = () => {
  return (
    <div className="page-container">
      <div className="left-section">
        <Sidebar role="admin" />
      </div>
      <div className="right-section">
        <TopBar role="admin" />
        <Routes>
          <Route path="/" element={<Navigate to="dashboard" />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="tickets" element={<Tickets role={"admin"} />} />
          <Route path="create-ticket" element={<CreateTicket />} />
          <Route path="view-ticket/:ticketId" element={<OpenedTicket role={"admin"} />} />
          <Route path="contacts" element={<Contacts role={"admin"} />} />
          <Route path="add-contact" element={<AddContact />} />
          <Route path="contacts/:id/edit" element={<AddContact editMode={true} />} />
          <Route path="organizations" element={<Organizations role={"admin"} />} />
          <Route path="add-organization" element={<AddOrganization />} />
          <Route path="edit-organization/:id" element={<AddOrganization />} />
          <Route path="documents" element={<Documents />} />
          <Route path="calendar" element={<Calendar />} />
          <Route path="edit-user" element={<EditUser />} />
          <Route path="settings" element={<ManageUsers />} />
          <Route path="settings/view-all-users" element={<ViewAllUsers />} />
          <Route
            path="settings/register-admin"
            element={<Register role={"admin"} redirectToLogin={false} />}
          />
          <Route
            path="settings/register-user"
            element={<Register role={"user"} redirectToLogin={false} />}
          />
          <Route
            path="settings/register-support"
            element={<Register role={"support"} redirectToLogin={false} />}
          />
          <Route
            path="settings/register-technician"
            element={<Register role={"technician"} redirectToLogin={false} />}
          />
          <Route path="profile" element={<Profile />} />
          <Route path="ticket-history/:ticketId" element={<TicketHistory />} />
        </Routes>
      </div>
    </div>
  );
};

export default Admin;
