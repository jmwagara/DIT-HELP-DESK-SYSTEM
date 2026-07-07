import axios from "../utils/axiosConfig";
import { jwtDecode } from "jwt-decode";
import { saveTokens, getAccessToken } from "../utils/auth";
import { toast } from "react-toastify";

export const login = async (email, password) => {
  try {
    const response = await axios.post("/accounts/login/", {
      email,
      password,
    });

    // Extract tokens from response
    const { access, refresh } = response.data;

    if (!access || !refresh) {
      console.error("Login response missing tokens:", response.data);
      throw new Error("Invalid response format: missing tokens");
    }

    // Store tokens using the utility function
    saveTokens(access, refresh);

    // Get the user role from the token
    try {
      const decoded = jwtDecode(access);

      // Check for groups in token
      let role = "user";
      if (decoded.groups && Array.isArray(decoded.groups) && decoded.groups.length > 0) {
        role = decoded.groups[0];
      }

      return { isAuthenticated: true, userRole: role };
    } catch (decodeError) {
      console.error("Token decode error:", decodeError);
      throw decodeError;
    }
  } catch (err) {
    console.error("Login request failed:", err);
    const errorMessage = err.response?.data?.detail || "Invalid username or password";
    throw new Error(errorMessage);
  }
};

export const register = async (formData) => {
  try {
    const userData = {
      email: formData.emailaddress,
      password: formData.pass,
      re_password: formData.pass,
      first_name: formData.fname,
      last_name: formData.lname,
      phone_number: formData.pnum,
      department: formData.department,
      regno: formData.regno,
      user_group: formData.user_group || "user",
    };

    await axios.post("/auth/users/", userData);

    toast.success(
      "Registration successful! Please check your email for verification instructions.",
      {
        autoClose: 5000,
      }
    );

    return true; // Return success to allow navigation in the component
  } catch (err) {
    console.error("Registration error:", err);
    console.error("Error response data:", err.response?.data);

    let errorMessage = "Registration failed. Please try again.";

    // Check for SSL certificate error
    if (err.message && err.message.includes("certificate")) {
      errorMessage =
        "Connection error: SSL certificate verification failed. This may still create your account, but email verification might not work.";
    } else if (err.response?.data) {
      const errorData = err.response.data;

      // Handle specific error cases with user-friendly messages
      if (
        errorData.phone_number &&
        Array.isArray(errorData.phone_number) &&
        errorData.phone_number.length > 0
      ) {
        if (errorData.phone_number[0].includes("app user with this phone number already exists")) {
          errorMessage = "Phone number already exists. Please try another phone number.";
        } else {
          errorMessage = errorData.phone_number[0];
        }
      } else if (errorData.email && Array.isArray(errorData.email) && errorData.email.length > 0) {
        if (errorData.email[0].includes("user with this email already exists")) {
          errorMessage =
            "Email address already exists. Please use another email or try logging in.";
        } else {
          errorMessage = errorData.email[0];
        }
      } else if (typeof errorData === "object") {
        // If it's an object with multiple fields
        if (Array.isArray(errorData)) {
          // If it's an array of errors
          errorMessage = errorData[0];
        } else {
          const firstError = Object.values(errorData)[0];
          errorMessage = Array.isArray(firstError) ? firstError[0] : firstError;
        }
      } else {
        errorMessage = errorData;
      }
    }

    // If it's an SSL error but the user was created, we can still allow login redirection
    if (err.message && err.message.includes("certificate")) {
      return true;
    }

    throw new Error(errorMessage);
  }
};

// Function for admin-created users (automatically verified and approved)
export const adminRegister = async (formData) => {
  try {
    const userData = {
      email: formData.emailaddress,
      password: formData.pass,
      re_password: formData.pass,
      first_name: formData.fname,
      last_name: formData.lname,
      phone_number: formData.pnum,
      department: formData.department,
      regno: formData.regno,
      user_group: formData.user_group || "user",
      is_active: true, // User is automatically verified
      is_approved: true, // User is automatically approved
    };

    // Use a custom endpoint that doesn't send activation emails
    await axios.post("/accounts/admin-create-user/", userData);

    toast.success("User created successfully!", {
      autoClose: 3000,
    });

    return true;
  } catch (err) {
    console.error("Admin registration error:", err);
    console.error("Error response data:", err.response?.data);

    let errorMessage = "User creation failed. Please try again.";

    if (err.response?.data) {
      const errorData = err.response.data;

      // Handle specific error cases with user-friendly messages
      if (
        errorData.phone_number &&
        Array.isArray(errorData.phone_number) &&
        errorData.phone_number.length > 0
      ) {
        if (errorData.phone_number[0].includes("app user with this phone number already exists")) {
          errorMessage = "Phone number already exists. Please try another phone number.";
        } else {
          errorMessage = errorData.phone_number[0];
        }
      } else if (errorData.email && Array.isArray(errorData.email) && errorData.email.length > 0) {
        if (errorData.email[0].includes("user with this email already exists")) {
          errorMessage =
            "Email address already exists. Please use another email or try a different account.";
        } else {
          errorMessage = errorData.email[0];
        }
      } else if (typeof errorData === "object") {
        if (Array.isArray(errorData)) {
          errorMessage = errorData[0];
        } else {
          const firstError = Object.values(errorData)[0];
          errorMessage = Array.isArray(firstError) ? firstError[0] : firstError;
        }
      } else {
        errorMessage = errorData;
      }
    }

    throw new Error(errorMessage);
  }
};

// Request a password reset email
export const requestPasswordReset = async (email) => {
  try {
    const response = await axios.post("/auth/users/reset_password/", {
      email,
    });
    toast.success("Password reset instructions have been sent to your email.");
    return response.data;
  } catch (err) {
    const errorMessage = err.response?.data?.detail || "Failed to send password reset email.";
    throw new Error(errorMessage);
  }
};

// Confirm password reset with the token from email
export const confirmPasswordReset = async (uid, token, new_password) => {
  try {
    const response = await axios.post("/auth/users/reset_password_confirm/", {
      uid,
      token,
      new_password,
      re_new_password: new_password,
    });
    toast.success("Password has been reset successfully.");
    return response.data;
  } catch (err) {
    console.error("Password reset error:", err.response?.data);
    // Instead of just extracting the detail field, we pass the full error response
    // so the component can handle specific validation errors
    if (err.response && err.response.data) {
      throw err; // Just throw the error as is, response is already attached
    }

    // Fallback for network errors or other exceptions
    const errorMessage = err.message || "Failed to reset password.";
    throw new Error(errorMessage);
  }
};

export const getUserRole = async () => {
  try {
    // Verify token first
    const token = getAccessToken();
    if (!token) {
      console.error("No access token available");
      throw new Error("Not authenticated");
    }

    let response;
    try {
      response = await axios.get("/auth/users/me/");
    } catch (err) {
      console.error("Error fetching user role:", err);
      throw err;
    }

    const userData = response.data;

    let role = "user"; // Default role if no groups

    if (userData.groups && Array.isArray(userData.groups) && userData.groups.length > 0) {
      // Use the first group as the role
      role = userData.groups[0];
    }

    return { userData, role };
  } catch (err) {
    console.error("Error fetching user role:", err);
    throw err;
  }
};

export const checkAuthStatus = async () => {
  const token = getAccessToken();

  if (token) {
    try {
      // Verify token is valid by getting user data
      const { role } = await getUserRole();
      return { isAuthenticated: true, userRole: role };
    } catch (err) {
      console.error("Auth check failed:", err);
      return { isAuthenticated: false, userRole: null };
    }
  } else {
    return { isAuthenticated: false, userRole: null };
  }
};

export const logout = () => {
  // Clear cookies
  document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
  document.cookie = "refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";

  return { isAuthenticated: false, userRole: null };
};
