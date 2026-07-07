import React, { useState, useEffect } from "react";
import Header from "../components/Header";
import logo from "../assets/DIT-logo.png";
import "../styles/Login.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faEyeSlash,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-toastify";

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login, getUserRole, error, setError } = useAuth();
  const navigate = useNavigate();

  // Watch for changes in the error state from useAuth
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    // Clear any previous error
    if (setError) {
      setError("");
    }

    try {
      // Login to get the tokens
      const { isAuthenticated } = await login(email, password);

      if (!isAuthenticated) {
        toast.error("Login failed: authentication error");
        setIsLoading(false);
        return;
      }

      // Get the accurate user role BEFORE navigation
      try {
        const { role } = await getUserRole();

        // Navigate based on the accurate role from getUserRole
        switch (role.toLowerCase()) {
          case "admin":
            navigate("/admin/dashboard");
            break;
          case "support":
            navigate("/support/dashboard");
            break;
          case "technician":
            navigate("/technician/dashboard");
            break;
          case "user":
          default:
            navigate("/user/dashboard");
            break;
        }

        toast.success(`Welcome back!`);
      } catch (userDataError) {
        console.error("Error fetching user data:", userDataError);
        toast.error("Could not verify your account role. Please try again.");
        navigate("/login");
      }
    } catch (err) {
      // Error is now handled by the useEffect watching the error state
      console.error("Login error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const togglePass = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div>
      <Header />
      <div className="content">
        <form className="form-container login" onSubmit={handleLogin}>
          <img src={logo} alt="DIT Logo" className="DIT-logo" />
          <p className="login-text">Login to DIT Help Desk System</p>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <div className="password">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <FontAwesomeIcon
              icon={showPassword ? faEyeSlash : faEye}
              className="password-toggle login"
              onClick={togglePass}
            />
          </div>
          <Link to="/forgot-password" className="forgot-pass">
            Forgot Password?
          </Link>
          <button className="btn login" type="submit" disabled={isLoading}>
            {isLoading ? (
              <FontAwesomeIcon icon={faSpinner} className="spinner" />
            ) : (
              "Login"
            )}
          </button>
          <p className="register-text">
            Don't have an account? <Link to="/register">Register</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
