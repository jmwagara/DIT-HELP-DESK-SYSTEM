import React, { useState, useRef, useEffect } from "react";
import { Search, X, Users, ChevronDown } from "lucide-react";
import { useOutsideClick } from "../../../hooks/useOutsideClick";
import "../styles/AttendeeSelector.css";

const AttendeeSelector = ({ options = [], value = [], onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef(null);

  useOutsideClick(dropdownRef, () => setIsOpen(false));

  // Filter options based on search term
  const filteredOptions = options.filter(
    (user) =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Get selected users for display
  const selectedUsers = options.filter((user) => value.includes(user.id));

  const handleToggleUser = (userId) => {
    const newValue = value.includes(userId)
      ? value.filter((id) => id !== userId)
      : [...value, userId];
    onChange(newValue);
  };

  const handleRemoveUser = (userId) => {
    onChange(value.filter((id) => id !== userId));
  };

  const clearSearch = () => {
    setSearchTerm("");
  };

  const clearAll = () => {
    onChange([]);
  };

  const getRoleColor = (role) => {
    const colors = {
      admin: "#dc3545",
      support: "#28a745",
      technician: "#fd7e14",
      user: "#6c757d",
    };
    return colors[role?.toLowerCase()] || colors.user;
  };

  const getRoleIcon = (role) => {
    switch (role?.toLowerCase()) {
      case "admin":
        return "👑";
      case "support":
        return "🎧";
      case "technician":
        return "🔧";
      default:
        return "👤";
    }
  };

  return (
    <div className="attendee-selector" ref={dropdownRef}>
      {/* Selected attendees display */}
      <div className="selected-attendees">
        {selectedUsers.length === 0 ? (
          <div className="no-selection">
            <Users size={16} />
            <span>Select attendees...</span>
          </div>
        ) : (
          <div className="attendee-chips">
            {selectedUsers.map((user) => (
              <div key={user.id} className="attendee-chip">
                <span className="attendee-icon">{getRoleIcon(user.role)}</span>
                <span className="attendee-name">{user.name}</span>
                <button
                  className="remove-attendee"
                  onClick={() => handleRemoveUser(user.id)}
                  type="button"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            {selectedUsers.length > 0 && (
              <button className="clear-all-btn" onClick={clearAll} type="button">
                Clear all
              </button>
            )}
          </div>
        )}
      </div>

      {/* Dropdown trigger */}
      <button
        className={`dropdown-trigger ${isOpen ? "open" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
        type="button"
      >
        <span>
          {selectedUsers.length === 0 ? "Add attendees" : `${selectedUsers.length} selected`}
        </span>
        <ChevronDown size={16} className={`dropdown-arrow ${isOpen ? "rotated" : ""}`} />
      </button>

      {/* Dropdown content */}
      {isOpen && (
        <div className="dropdown-content">
          {/* Search input */}
          <div className="search-container">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Search users..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
              autoFocus
            />
            {searchTerm && (
              <button className="clear-search" onClick={clearSearch} type="button">
                <X size={14} />
              </button>
            )}
          </div>

          {/* Options list */}
          <div className="options-list">
            {filteredOptions.length === 0 ? (
              <div className="no-options">
                {searchTerm ? "No users found" : "No users available"}
              </div>
            ) : (
              filteredOptions.map((user) => (
                <div
                  key={user.id}
                  className={`option-item ${value.includes(user.id) ? "selected" : ""}`}
                  onClick={() => handleToggleUser(user.id)}
                >
                  <div className="option-checkbox">{value.includes(user.id) && <span>✓</span>}</div>
                  <div className="user-info">
                    <div className="user-main">
                      <span className="user-icon">{getRoleIcon(user.role)}</span>
                      <span className="user-name">{user.name}</span>
                      <span
                        className="user-role"
                        style={{ backgroundColor: getRoleColor(user.role) }}
                      >
                        {user.role}
                      </span>
                    </div>
                    <div className="user-email">{user.email}</div>
                    {user.department && <div className="user-department">{user.department}</div>}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {filteredOptions.length > 0 && (
            <div className="dropdown-footer">
              <span className="result-count">
                {filteredOptions.length} user{filteredOptions.length !== 1 ? "s" : ""} found
              </span>
              {selectedUsers.length > 0 && (
                <button className="clear-selection" onClick={clearAll} type="button">
                  Clear selection
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AttendeeSelector;
