import { useState, useEffect } from "react";
import * as AuthService from "../services/AuthService";

export const useAuth = () => {
  const [userRole, setUserRole] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Check authentication status on mount
  useEffect(() => {
    const checkAuth = async () => {
      setIsLoading(true);
      try {
        const { isAuthenticated, userRole } = await AuthService.checkAuthStatus();
        setIsAuthenticated(isAuthenticated);
        setUserRole(userRole);
      } catch (err) {
        console.error("Auth check failed:", err);
        setIsAuthenticated(false);
        setUserRole(null);
      }
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const { isAuthenticated, userRole } = await AuthService.login(email, password);
      setIsAuthenticated(isAuthenticated);
      setUserRole(userRole);
      return { isAuthenticated, userRole };
    } catch (err) {
      setError(err.message || "Login failed");
      throw err;
    }
  };

  const register = async (formData) => {
    try {
      return await AuthService.register(formData);
    } catch (err) {
      setError(err.message || "Registration failed");
      throw err;
    }
  };

  const adminRegister = async (formData) => {
    try {
      return await AuthService.adminRegister(formData);
    } catch (err) {
      setError(err.message || "Admin registration failed");
      throw err;
    }
  };

  const requestPasswordReset = async (email) => {
    try {
      return await AuthService.requestPasswordReset(email);
    } catch (err) {
      setError(err.message || "Failed to send password reset email");
      throw err;
    }
  };

  const confirmPasswordReset = async (uid, token, new_password) => {
    try {
      return await AuthService.confirmPasswordReset(uid, token, new_password);
    } catch (err) {
      setError(err.message || "Failed to reset password");
      throw err;
    }
  };

  const getUserRole = async () => {
    try {
      const { userData, role } = await AuthService.getUserRole();
      setUserRole(role);
      setIsAuthenticated(true);
      return { userData, role };
    } catch (err) {
      setIsAuthenticated(false);
      setUserRole(null);
      throw err;
    }
  };

  const logout = () => {
    const { isAuthenticated, userRole } = AuthService.logout();
    setIsAuthenticated(isAuthenticated);
    setUserRole(userRole);
  };

  return {
    login,
    register,
    adminRegister,
    requestPasswordReset,
    confirmPasswordReset,
    getUserRole,
    logout,
    userRole,
    isAuthenticated,
    isLoading,
    error,
    setError,
  };
};
