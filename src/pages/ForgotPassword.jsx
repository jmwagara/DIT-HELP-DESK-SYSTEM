import React, { useState } from "react";
import Header from "../components/Header";
import logo from "../assets/DIT-logo.png";
import "../styles/Login.css";
import { Link } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { requestPasswordReset } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setMessage("");
    setIsError(false);

    try {
      await requestPasswordReset(email);
      setMessage("Password reset email sent. Please check your inbox.");
      setIsError(false);
    } catch (error) {
      setMessage(error.message || "Failed to send reset email. Please try again.");
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <Header />
      <div className="content">
        <form className="form-container login" onSubmit={handleSubmit}>
          <img src={logo} alt="UDSM Logo" className="udsm-logo" />
          <p className="login-text">Reset Your Password</p>
          <p className="reset-instructions">
            Enter your email address and we'll send you instructions to reset your password.
          </p>

          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {message && (
            <div
              className={`message ${isError ? "error-message" : "success-message"}`}
              style={{ marginBottom: "5px", padding: "0px" }}
            >
              {message}
            </div>
          )}

          <button className="btn login" type="submit" disabled={isLoading}>
            {isLoading ? "Sending..." : "Send Reset Instructions"}
          </button>

          <p className="register-text">
            <Link to="/login">Back to Login</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default ForgotPassword;
