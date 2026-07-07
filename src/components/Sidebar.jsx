import React, { useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { BiSolidDashboard } from "react-icons/bi";
import { BsTicketFill, BsBellFill } from "react-icons/bs";
import { IoPersonOutline } from "react-icons/io5";
import { GrOrganization } from "react-icons/gr";
import { CgNotes } from "react-icons/cg";
import { IoMdCalendar } from "react-icons/io";
import { CgProfile } from "react-icons/cg";
import { MdManageAccounts } from "react-icons/md";
import { FaTimes } from "react-icons/fa";
import { FiMenu, FiLogOut } from "react-icons/fi";
import { useOutsideClick } from "../hooks/useOutsideClick";
import { useAuth } from "../hooks/useAuth";
import logo from "../assets/DIT-logo.png";
import "../styles/Sidebar.css";

const Sidebar = ({ role }) => {
  const menuRef = useRef(null);
  const sidebarRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { logout } = useAuth();

  const toggleMenu = () => {
    setMenuOpen(!menuOpen);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const menus = {
    support: [
      { name: "Dashboard", path: "/dashboard", icon: <BiSolidDashboard /> },
      { name: "Tickets", path: "/tickets", icon: <BsTicketFill /> },
      { name: "Contacts", path: "/contacts", icon: <IoPersonOutline /> },
      { name: "Organizations", path: "/organizations", icon: <GrOrganization /> },
      { name: "Documents", path: "/documents", icon: <CgNotes /> },
      { name: "Calendar", path: "/calendar", icon: <IoMdCalendar /> },
      { name: "Profile", path: "/profile", icon: <CgProfile /> },
    ],
    technician: [
      { name: "Dashboard", path: "/dashboard", icon: <BiSolidDashboard /> },
      { name: "Tickets", path: "/tickets", icon: <BsTicketFill /> },
      { name: "Contacts", path: "/contacts", icon: <IoPersonOutline /> },
      { name: "Organizations", path: "/organizations", icon: <GrOrganization /> },
      { name: "Documents", path: "/documents", icon: <CgNotes /> },
      { name: "Calendar", path: "/calendar", icon: <IoMdCalendar /> },
      { name: "Profile", path: "/profile", icon: <CgProfile /> },
    ],
    user: [
      { name: "Dashboard", path: "/dashboard", icon: <BiSolidDashboard /> },
      { name: "Tickets", path: "/tickets", icon: <BsTicketFill /> },
      { name: "Notifications", path: "/notifications", icon: <BsBellFill /> },
      { name: "Profile", path: "/profile", icon: <CgProfile /> },
    ],
    admin: [
      { name: "Dashboard", path: "/dashboard", icon: <BiSolidDashboard /> },
      { name: "Tickets", path: "/tickets", icon: <BsTicketFill /> },
      { name: "Contacts", path: "/contacts", icon: <IoPersonOutline /> },
      { name: "Organizations", path: "/organizations", icon: <GrOrganization /> },
      { name: "Documents", path: "/documents", icon: <CgNotes /> },
      { name: "Calendar", path: "/calendar", icon: <IoMdCalendar /> },
      { name: "Manage Users", path: "/settings", icon: <MdManageAccounts /> },
      { name: "Profile", path: "/profile", icon: <CgProfile /> },
    ],
  };

  const handleLinkClick = () => {
    if (window.innerWidth < 768) {
      setMenuOpen(false);
    }
  };

  useOutsideClick(sidebarRef, () => {
    if (menuOpen) {
      setMenuOpen(false);
    }
  });

  return (
    <div className="sidebar" ref={sidebarRef}>
      <div className="logo">
        <img src={logo} alt="University Logo" />
      </div>
      <div className="sidebar-heading">
        <p>DAR ES SALAAM INSTITUTE OF TECHNOLOGY</p>
        <p>HELP DESK PORTAL</p>
      </div>
      <ul ref={menuRef} className={menuOpen ? "open" : ""} id="navbar">
        <span className={`menu-icon ${menuOpen ? "open" : ""}`} onClick={toggleMenu}>
          <FiMenu />
        </span>
        <div className="navbar-icons">
          <span className="close-button" onClick={toggleMenu}>
            <FaTimes />
          </span>
          <img src={logo} alt="University Logo" />
        </div>

        {(menus[role] || []).map((item, index) => (
          <li key={index} onClick={handleLinkClick}>
            <NavLink
              to={`/${role}${item.path}`}
              className={({ isActive }) =>
                (item.path === "/tickets" &&
                  (isActive ||
                    window.location.pathname.includes(`/${role}/view-ticket`) ||
                    window.location.pathname.includes(`/${role}/create-ticket`) ||
                    window.location.pathname.includes(`/${role}/ticket-details`) ||
                    window.location.pathname.includes(`/${role}/ticket-history`))) ||
                (item.path === "/contacts" &&
                  (isActive || window.location.pathname.includes(`/${role}/add-contact`))) ||
                (item.path === "/organizations" &&
                  (isActive || window.location.pathname.includes(`/${role}/add-organization`))) ||
                (item.path === "/settings" &&
                  (isActive ||
                    window.location.pathname.includes(`/${role}/create-support`) ||
                    window.location.pathname.includes(`/${role}/edit-user`) ||
                    window.location.pathname.includes(`/${role}/create-user`))) ||
                isActive
                  ? "active-link"
                  : ""
              }
            >
              <span className="icon">{item.icon}</span>
              <span>{item.name}</span>
            </NavLink>
          </li>
        ))}

        <li className="logout" onClick={handleLinkClick}>
          <NavLink to="/logout">
            <span className="icon">
              <FiLogOut />
            </span>
            <span>Logout</span>
          </NavLink>
        </li>
      </ul>
    </div>
  );
};

export default Sidebar;
