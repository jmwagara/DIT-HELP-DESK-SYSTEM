import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import logo from "../assets/DIT-logo.png";
import "../styles/Login.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-toastify";

const ResetPassword = () => {
  const { uid, token } = useParams();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { confirmPasswordReset } = useAuth();

  const togglePassword = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPassword = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setIsLoading(true);

    try {
      await confirmPasswordReset(uid, token, password);
      toast.success("Password reset successful!");
      // Redirect to login page after a delay
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (error) {
      // Handle specific error responses from the server
      if (error.response && error.response.data) {
        const errorData = error.response.data;

        // Handle password validation errors
        if (errorData.new_password && Array.isArray(errorData.new_password)) {
          errorData.new_password.forEach((msg) => toast.error(msg));
        }

        // Handle token/uid validation errors
        if (errorData.uid) toast.error("Invalid user ID");
        if (errorData.token) toast.error("Invalid or expired token");

        // Handle non-field errors
        if (errorData.non_field_errors) {
          errorData.non_field_errors.forEach((msg) => toast.error(msg));
        }

        // If no specific errors were found, show a generic message
        if (
          !errorData.new_password &&
          !errorData.uid &&
          !errorData.token &&
          !errorData.non_field_errors
        ) {
          toast.error("Failed to reset password. Please try again.");
        }
      } else {
        // Handle network errors or other exceptions
        toast.error(error.message || "Failed to reset password. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <Header />
      <div className="content">
        <form className="form-container" onSubmit={handleSubmit}>
          <img src={logo} alt="UDSM Logo" className="udsm-logo" />
          <p className="login-text">Set New Password</p>

          <div className="password">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="New Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <FontAwesomeIcon
              icon={showPassword ? faEyeSlash : faEye}
              className="password-toggle login"
              onClick={togglePassword}
            />
          </div>

          <div className="password">
            <input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <FontAwesomeIcon
              icon={showConfirmPassword ? faEyeSlash : faEye}
              className="password-toggle login"
              onClick={toggleConfirmPassword}
            />
          </div>

          <button className="btn login" type="submit" disabled={isLoading}>
            {isLoading ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;
