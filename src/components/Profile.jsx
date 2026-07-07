import React, { useState, useEffect } from "react";
import { FaPencilAlt } from "react-icons/fa";
import placeholder from "../assets/placeholder.jpg";
import axios from "../utils/axiosConfig";
import "../styles/Profile.css";
import Loader from "./Loader";
import { useAuth } from "../hooks/useAuth";

const Profile = () => {
  const [userData, setUserData] = useState({
    email: "",
    phone_number: "",
    regno: "",
    first_name: "",
    last_name: "",
    department: "",
    status: "Active",
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { getUserRole } = useAuth();
  const [isAdmin, setIsAdmin] = useState(null);

  // Fetch user data when component mounts
  useEffect(() => {
    // Determine if the current user is an admin
    const checkUserRole = async () => {
      try {
        const { role } = await getUserRole();
        setIsAdmin(role === "admin");
      } catch (err) {
        console.error("Error checking user role:", err);
      }
    };

    checkUserRole();

    const fetchUserData = async () => {
      try {
        setLoading(true);

        // The interceptor will automatically add the token
        const response = await axios.get("/auth/users/me/");

        // Check if data exists and contains expected fields
        if (!response.data) {
          console.error("No data returned from user profile API");
          setError("Invalid user data received");
          setLoading(false);
          return;
        }

        setUserData({
          ...userData,
          email: response.data.email || "",
          phone_number: response.data.phone_number || "",
          regno: response.data.regno || "",
          first_name: response.data.first_name || "",
          last_name: response.data.last_name || "",
          department: response.data.department || "",
        });
        setLoading(false);
      } catch (err) {
        console.error("Error fetching user data:", err);
        setError(
          `Failed to load user data: ${
            err.response?.data?.detail || err.message
          }`
        );
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = new FormData();

    try {
      // The interceptor will automatically add the token
      const response = await axios.patch("/auth/users/me/", data, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      console.log("Success:", response.data);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  if (loading) {
    return (
      <div className="profile-section-container">
        <Loader />
      </div>
    );
  }

  if (error) {
    return <div className="profile-section-container">Error: {error}</div>;
  }

  return (
    <div className="profile-section-container">
      <h1>Profile</h1>
      <div className="profile-container">
        <div className="profile-left">
          <div className={`photo-container placeholder`}>
            <img
              src={placeholder}
              alt="Profile Placeholder"
              className="profile-image"
            />
          </div>
          <h3>
            {userData.first_name} {userData.last_name}
          </h3>
          <p>{userData.department}</p>
        </div>
        <form className="profile-right" onSubmit={handleSubmit}>
          <div className="profile-info-item">
            <span className="profile-label">Email:</span>
            <span className="profile-value">{userData.email}</span>
          </div>

          <div className="profile-info-item">
            <span className="profile-label">Phone:</span>
            <span className="profile-value">{userData.phone_number}</span>
          </div>

          {isAdmin === false && (
            <div className="profile-info-item">
              <span className="profile-label">Reg No:</span>
              <span className="profile-value">{userData.regno}</span>
            </div>
          )}

          <div className="profile-info-item">
            <span className="profile-label">Status:</span>
            <span className="profile-value profile-active">
              {userData.status}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;
