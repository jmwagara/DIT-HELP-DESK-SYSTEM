import React from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import Sidebar from "../../components/Sidebar";
import TopBar from "../../components/TopBar";
import Dashboard from "../../components/Dashboard";
import Profile from "../../components/Profile";
import Notifications from "./components/Notifications";
import Tickets from "../../components/Tickets";
import CreateTicket from "../../components/CreateTicket";
import OpenedTicket from "../../components/OpenedTicket";

const User = () => {
  return (
    <div className="page-container">
      <div className="left-section">
        <Sidebar role="user" />
      </div>
      <div className="right-section">
        <TopBar role="user" />
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="dashboard" element={<Dashboard role={"user"} />} />
          <Route path="tickets" element={<Tickets role={"user"} />} />
          <Route path="view-ticket/:ticketId" element={<OpenedTicket role={"user"} />} />
          <Route path="create-ticket" element={<CreateTicket />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
        </Routes>
      </div>
    </div>
  );
};

export default User;
