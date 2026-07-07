import React, { useState } from "react";
import { FaSearch } from "react-icons/fa";
import { BsBellFill } from "react-icons/bs";
import { FaCheck, FaTrash } from "react-icons/fa";
import "../styles/Notifications.css";

const Notifications = () => {
  const [selectedTab, setSelectedTab] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [notifications, setNotifications] = useState([
    { id: 1, title: "Mrs Msingi", content: "replied to your ticket ID: #22", date: "Today" },
    { id: 2, title: "You", content: "created a new ticket ID:#22", date: "Yesterday" },
    { id: 3, title: "System", content: "Your request has been received successfully. ID: #22", date: "This Week" },
  ]);

  const handleMarkAllAsRead = () => {
    setNotifications([]);
  };

  const handleSelect = (tab) => {
    setSelectedTab(tab);
  };

  const handleDelete = (id) => {
    const updatedNotifications = notifications.filter((notification) => notification.id !== id);
    setNotifications(updatedNotifications);
  };

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
  };

  const searchedNotifications = notifications.filter(
    (notification) =>
      notification.title.toLowerCase().includes(searchTerm.toLowerCase()) || notification.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="notification-container">
      <h1>Notifications</h1>
      <div className="search-container">
        <div className="search-box">
          <input type="text" placeholder="Search..." value={searchTerm} onChange={handleSearch} />
          <FaSearch size={15} color="rgb(170,170,170)" className="search-icon" />
        </div>
      </div>
      <div className="notification-alert-container">
        {searchedNotifications.length > 0 ? (
          searchedNotifications.map((notification) => (
            <div className="notification-alert" key={notification.id}>
              <h3>{notification.date}</h3>
              <div className="notification-alert-box">
                <div className="notification-left">
                  <BsBellFill className="bell-icon" />
                  <div className="notification-left-text">
                    <h4>{notification.title}</h4>
                    <span>{notification.content}</span>
                  </div>
                </div>
                <div className="notification-right">
                  <FaTrash size={20} className="notification-right-icon delete" onClick={() => handleDelete(notification.id)} />{" "}
                </div>
              </div>
            </div>
          ))
        ) : (
          <p>No notifications found</p>
        )}
      </div>
      <div className="read-btns">
        <button className="read-btn" onClick={handleMarkAllAsRead}>
          <FaCheck size={16} color="rgb(230,230,230)" />
          Mark all as Read
        </button>
      </div>
    </div>
  );
};

export default Notifications;
