import React, { useState, useRef, useEffect } from "react";
import "../styles/TopBar.css";
import { FaChevronDown } from "react-icons/fa";
import { BsPersonCircle } from "react-icons/bs";
import { useOutsideClick } from "../hooks/useOutsideClick";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import axios from "axios";

const TopBar = ({ role }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [userName, setUserName] = useState("");
  const [dataFetched, setDataFetched] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const { logout, getUserRole } = useAuth();

  // Fetch user data when component mounts
  useEffect(() => {
    // Only fetch if we haven't already
    if (!dataFetched) {
      const fetchUserData = async () => {
        try {
          // Using the getUserRole function from useAuth which ensures proper authentication
          const userData = await getUserRole();

          // Set the user's first name
          if (userData && userData.userData.first_name) {
            setUserName(userData.userData.first_name);
            setDataFetched(true);
          } else {
            // Fallback to direct API call if getUserRole doesn't provide first_name
            const token = localStorage.getItem("token");
            if (token) {
              const response = await axios.get("/auth/users/me/", {
                headers: {
                  Authorization: `JWT ${token}`,
                },
              });

              console.log("Direct API user data:", response.data);

              if (response.data && response.data.first_name) {
                setUserName(response.data.first_name);
                setDataFetched(true);
              } else {
                setUserName("User");
                setDataFetched(true);
              }
            }
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
          setUserName("User");
          setDataFetched(true);
        }
      };

      fetchUserData();
    }
  }, [dataFetched]); // Only depend on dataFetched flag, not getUserRole

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
    setIsOpen(false);
  };

  const handleNavigation = () => {
    let path = "/login";

    if (role === "user") {
      path = "/user/profile";
    } else if (role === "admin") {
      path = "/admin/profile";
    } else if (role === "support") {
      path = "/support/profile";
    } else if (role === "technician") {
      path = "/technician/profile";
    }

    navigate(path);
    setIsOpen(false);
  };

  useOutsideClick(containerRef, () => {
    if (isOpen) {
      setIsOpen(false);
    }
  });

  return (
    <div className="top-bar">
      <div ref={containerRef}>
        <div className="user-menu" onClick={toggleDropdown}>
          <BsPersonCircle className="profile-icon" />
          <span>{dataFetched ? userName : "Loading..."}</span>
          <FaChevronDown className="arrow-icon" />
        </div>

        {isOpen && (
          <div className="dropdown-menu">
            <ul>
              <li onClick={handleNavigation}>Profile</li>
              <li onClick={handleLogout}>Logout</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default TopBar;
