import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import logo from "../assets/DIT-logo.png";
import { Link } from "react-router-dom";
import "../styles/Register.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEye,
  faEyeSlash,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "../hooks/useAuth";
import { toast } from "react-toastify";
import {
  validateName,
  getNameValidationError,
  validateTanzanianPhone,
  getPhoneValidationError,
  validateEmail,
  validateRegNo,
  getRegNoValidationError,
  validateDepartment,
  getDepartmentValidationError,
  validatePassword,
} from "../utils/Validation";

const Register = ({ role, redirectToLogin = true }) => {
  const navigate = useNavigate();

  // Determine the user_group based on role
  const getUserGroup = () => {
    switch (role) {
      case "support":
        return "support";
      case "technician":
        return "technician";
      case "admin":
        return "admin";
      default:
        return "user";
    }
  };

  const [formData, setFormData] = useState({
    fname: "",
    lname: "",
    pass: "",
    confirmpass: "",
    pnum: "",
    regno: "",
    emailaddress: "",
    department: "",
    user_group: getUserGroup(),
  });
  const { register, adminRegister, error } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Watch for changes in the error state from useAuth
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  // Update user_group when role changes
  useEffect(() => {
    setFormData((prevData) => ({
      ...prevData,
      user_group: getUserGroup(),
    }));
  }, [role]);

  const togglePass = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPass = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const [captcha, setCaptcha] = useState({
    question: "",
    answer: "",
  });

  const [captchaInput, setCaptchaInput] = useState("");

  // Generate a new captcha question
  const generateCaptcha = () => {
    const num1 = Math.floor(Math.random() * 10);
    const num2 = Math.floor(Math.random() * 10);
    setCaptcha({
      question: `What is ${num1} + ${num2}?`,
      answer: (num1 + num2).toString(),
    });
    setCaptchaInput(""); // Reset user input
  };

  React.useEffect(() => {
    generateCaptcha();
  }, []);

  const handleCaptchaChange = (e) => {
    setCaptchaInput(e.target.value);
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    // Validate names before other validations
    if (!validateName(formData.fname)) {
      toast.error(getNameValidationError("First name"));
      return;
    }

    if (!validateName(formData.lname)) {
      toast.error(getNameValidationError("Last name"));
      return;
    }

    // Validate password strength
    if (!validatePassword(formData.pass)) {
      toast.error(
        "Password must be at least 8 characters long and contain at least one uppercase letter, one number, and one special character (!@#$%^&*)."
      );
      return;
    }

    if (formData.pass !== formData.confirmpass) {
      toast.error("Passwords do not match.");
      return;
    }

    // Validate phone number
    if (!validateTanzanianPhone(formData.pnum)) {
      toast.error(getPhoneValidationError());
      return;
    }

    // Validate email
    if (!validateEmail(formData.emailaddress)) {
      toast.error("Please enter a valid email address.");
      return;
    }

    // Validate registration number
    if (!validateRegNo(formData.regno)) {
      toast.error(getRegNoValidationError());
      return;
    }

    // Validate department
    if (!validateDepartment(formData.department)) {
      toast.error(getDepartmentValidationError());
      return;
    }

    if (captchaInput !== captcha.answer) {
      toast.error("Captcha answer is incorrect. Please try again.");
      generateCaptcha();
      return;
    }

    // Log the user_group value to verify it's being set correctly
    console.log("Registering with user_group:", formData.user_group);

    try {
      setIsLoading(true);

      // Trim all string fields before submission
      const trimmedFormData = {
        ...formData,
        fname: formData.fname.trim(),
        lname: formData.lname.trim(),
        pnum: formData.pnum.trim(),
        regno: formData.regno.trim(),
        emailaddress: formData.emailaddress.trim(),
        department: formData.department.trim(),
      };

      // Use adminRegister for admin-created users, which will auto-approve them
      const isAdminCreation =
        !redirectToLogin &&
        (role === "admin" ||
          role === "user" ||
          role === "support" ||
          role === "technician");
      const success = isAdminCreation
        ? await adminRegister(trimmedFormData)
        : await register(trimmedFormData);

      if (success) {
        // Success message is handled in the register function
        // Only redirect to login if redirectToLogin is true
        if (redirectToLogin) {
          setTimeout(() => {
            navigate("/login");
          }, 2000);
        } else {
          // Reset form data after successful registration
          setFormData({
            fname: "",
            lname: "",
            pass: "",
            confirmpass: "",
            pnum: "",
            regno: "",
            emailaddress: "",
            department: "",
            user_group: getUserGroup(),
          });
          // Generate a new captcha
          generateCaptcha();
        }
      }
    } catch (err) {
      // Error is already handled in useAuth hook via the useEffect
      console.error("Registration error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      {role !== "admin" &&
        role !== "user" &&
        role !== "support" &&
        role !== "technician" && <Header />}
      <div
        className="content admin"
        style={
          role === "admin" ||
          role === "user" ||
          role === "support" ||
          role === "technician"
            ? { marginTop: "-20px" }
            : {}
        }
      >
        <div
          className={`form-container register ${
            role === "admin" ||
            role === "user" ||
            role === "support" ||
            role === "technician"
              ? "admin"
              : ""
          }`}
        >
          <div className="register-title">
            <h2>
              {role === "admin"
                ? "Register a New Admin User"
                : role === "support"
                ? "Register a Support Staff"
                : role === "technician"
                ? "Register a Technician"
                : "Register an Account to access DIT Help Desk System"}
            </h2>
            <img src={logo} alt="DIT Logo" className="DIT-logo register" />
          </div>
          <form className="register-form" onSubmit={handleRegister}>
            {/* Form Inputs */}
            <div className="form-input">
              <input
                type="text"
                name="fname"
                placeholder="First Name"
                value={formData.fname}
                onChange={handleInputChange}
                required
              />
              <input
                type="text"
                name="lname"
                placeholder="Last Name"
                value={formData.lname}
                onChange={handleInputChange}
                required
              />
            </div>
            <div className="form-input">
              <div className="password-box">
                <input
                  type={showPassword ? "text" : "password"}
                  name="pass"
                  placeholder="Password"
                  value={formData.pass}
                  onChange={handleInputChange}
                  required
                />
                <FontAwesomeIcon
                  icon={showPassword ? faEyeSlash : faEye}
                  className="password-toggle register"
                  onClick={togglePass}
                />
              </div>
              <div className="password-box">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmpass"
                  placeholder="Confirm Password"
                  value={formData.confirmpass}
                  onChange={handleInputChange}
                  required
                />
                <FontAwesomeIcon
                  icon={showConfirmPassword ? faEyeSlash : faEye}
                  className="password-toggle register"
                  onClick={toggleConfirmPass}
                />
              </div>
            </div>
            <input
              type="text"
              name="pnum"
              placeholder="Phone Number (e.g., 0752270987)"
              value={formData.pnum}
              onChange={handleInputChange}
              required
            />
            <input
              type="email"
              className="email-input"
              name="emailaddress"
              placeholder="Email Address"
              value={formData.emailaddress}
              onChange={handleInputChange}
              required
            />
            <input
              type="text"
              className="email-input"
              name="regno"
              placeholder="RegNo / CheckNo"
              value={formData.regno}
              onChange={handleInputChange}
              required
            />
            <select
              name="department"
              value={formData.department}
              onChange={handleInputChange}
              required
            >
              <option value="" disabled>
                Department/College/Directorate
              </option>
              <option value="CS">Computer Studies Department</option>
              <option value="ETE">Electronics and Telecommunication Department</option>
              <option value="ELE">Electrical Department</option>
              <option value="CIV">CIVIL Department</option>
              <option value="LAB">Labaratory Science Department</option>
            </select>

            {/* CAPTCHA Test */}
            <div className="form-input captcha">
              <label>{captcha.question}</label>
              <input
                type="text"
                value={captchaInput}
                onChange={handleCaptchaChange}
                placeholder="Your answer"
                required
              />
            </div>

            <button
              className="btn register"
              type="submit"
              disabled={isLoading}
              style={
                isLoading
                  ? { backgroundColor: "#888", cursor: "not-allowed" }
                  : {}
              }
            >
              {isLoading ? (
                <FontAwesomeIcon icon={faSpinner} className="spinner" />
              ) : (
                "Register"
              )}
            </button>
          </form>
          {role !== "admin" &&
            role !== "user" &&
            role !== "support" &&
            role !== "technician" && (
              <p className="register-text">
                Already have an account? <Link to="/">Login</Link>
              </p>
            )}
        </div>
      </div>
    </div>
  );
};

export default Register;
