import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "../utils/axiosConfig";
import { toast } from "react-toastify";
import Header from "../components/Header";
import "../styles/ActivateAccount.css";
import logo from "../assets/DIT-logo.png";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSpinner, faCircleCheck, faCircleXmark } from "@fortawesome/free-solid-svg-icons";

const ActivateAccount = () => {
  const { uid, token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("verifying");
  const toastShown = useRef(false);

  useEffect(() => {
    const activateAccount = async () => {
      try {
        await axios.post("/accounts/users/activation/", {
          uid,
          token,
        });
        setStatus("success");

        // Only show toast once
        if (!toastShown.current) {
          toast.success("Account verified successfully! Please wait for admin approval.");
          toastShown.current = true;
        }

        setTimeout(() => navigate("/login"), 9000);
      } catch (error) {
        setStatus("error");

        // Only show toast once
        if (!toastShown.current) {
          toast.error(error.response?.data?.detail || "Activation failed");
          toastShown.current = true;
        }
      }
    };

    activateAccount();
  }, [uid, token, navigate]);

  const getStatusIcon = () => {
    switch (status) {
      case "success":
        return <FontAwesomeIcon icon={faCircleCheck} className="activation-icon success-icon" />;
      case "error":
        return <FontAwesomeIcon icon={faCircleXmark} className="activation-icon error-icon" />;
      default:
        return (
          <FontAwesomeIcon icon={faSpinner} className="activation-icon loading-icon spinner" />
        );
    }
  };

  const getStatusMessageClass = () => {
    switch (status) {
      case "success":
        return "status-message status-success";
      case "error":
        return "status-message status-error";
      default:
        return "status-message status-loading";
    }
  };

  return (
    <div>
      <Header />
      <div className="content">
        <div className="activation-container">
          <img src={logo} alt="UDSM Logo" className="udsm-logo-activation" />
          <div className="activation-status">
            <h2>Account Activation</h2>

            {getStatusIcon()}

            <div className={getStatusMessageClass()}>
              {status === "verifying" && <p>Verifying your account...</p>}
              {status === "success" && (
                <>
                  <p>Your account has been verified successfully!</p>
                  <p>
                    Please wait for admin approval. You will receive an email once your account is
                    approved.
                  </p>
                  <p>Redirecting to login page...</p>
                </>
              )}
              {status === "error" && (
                <>
                  <p>There was an error activating your account.</p>
                  <p>Please try again or contact support.</p>
                </>
              )}
            </div>

            {status === "error" && (
              <button className="btn-activation" onClick={() => navigate("/login")}>
                Go to Login
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ActivateAccount;
