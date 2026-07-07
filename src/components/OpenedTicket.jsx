import React from "react";
import "../styles/OpenedTicket.css";
import SupportTicket from "../pages/Support/components/SupportTicket";
import AdminTicket from "../pages/Admin/components/AdminTicket";
import UserTicket from "../pages/User/components/UserTicket";
import TechnicianTicket from "../pages/Technician/components/TechnicianTicket";

const OpenedTicket = ({ role }) => {
  return (
    <>
      {role === "support" ? (
        <SupportTicket />
      ) : role === "admin" ? (
        <AdminTicket />
      ) : role === "technician" ? (
        <TechnicianTicket />
      ) : role === "user" ? (
        <UserTicket />
      ) : (
        <div>Page Doesnt Exist</div>
      )}
    </>
  );
};

export default OpenedTicket;
