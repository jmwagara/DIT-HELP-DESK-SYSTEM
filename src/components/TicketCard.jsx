import React from "react";
import "../styles/TicketCard.css";

const TicketCard = ({ title, name, submitted, status }) => {
  return (
    <div className="ticket-card">
      <h2>{title}</h2>
      <div className="ticket-details">
        <h4>Name: </h4>
        <span>{name}</span>
      </div>
      <div className="ticket-details">
        <h4>Submitted: </h4>
        <span>{submitted}</span>
      </div>
      <div className="ticket-details">
        <h4>Status: </h4>
        <span>{status}</span>
      </div>
      <button>View Ticket</button>
    </div>
  );
};

export default TicketCard;
