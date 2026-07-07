import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";
import { useAuth } from "./hooks/useAuth";
import Admin from "./pages/Admin/Admin";
import User from "./pages/User/User";
import Technician from "./pages/Technician/Technician";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import ScrollToTop from "./components/ScrollToTop";
import Support from "./pages/Support/Support";
import Logout from "./components/Logout";
import ActivateAccount from "./pages/ActivateAccount";
import "./utils/axiosConfig";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import React from "react";
import Loader from "./components/Loader";

// Protected route component
const ProtectedRoute = ({ element, allowedRoles, redirectPath = "/login" }) => {
  const { userRole, isAuthenticated, isLoading } = useAuth();

  // Show loading state if still checking authentication
  if (isLoading) {
    return <Loader />;
  }

  // If not authenticated at all, redirect to login
  if (!isAuthenticated) {
    return <Navigate to={redirectPath} replace />;
  }

  // Check if the user's role is in the list of allowed roles
  const isAuthorized = allowedRoles.some(
    (role) =>
      userRole && typeof userRole === "string" && role.toLowerCase() === userRole.toLowerCase()
  );

  // If authorized, render the element, otherwise redirect
  return isAuthorized ? element : <Navigate to="/dashboard" replace />;
};

function App() {
  const { userRole, getUserRole, isLoading } = useAuth();

  // Fetch user role on initial load
  React.useEffect(() => {
    const fetchUserRole = async () => {
      try {
        await getUserRole();
      } catch (err) {}
    };

    fetchUserRole();
  }, [getUserRole]);

  return (
    <Router>
      <ScrollToTop />
      <ToastContainer
        position="top-right"
        autoClose={2000}
        hideProgressBar={false}
        closeOnClick={true}
        pauseOnHover={false}
        pauseOnFocusLoss={false}
        toastClassName="custom-toast"
      />
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/password/reset/confirm/:uid/:token" element={<ResetPassword />} />
        <Route path="/logout" element={<Logout />} />
        <Route path="/activate/:uid/:token" element={<ActivateAccount />} />

        {/* Common dashboard redirect - handles where to send the user based on role */}
        <Route
          path="/dashboard"
          element={
            isLoading ? (
              <Loader />
            ) : userRole === "admin" ? (
              <Navigate to="/admin/dashboard" />
            ) : userRole === "support" ? (
              <Navigate to="/support/dashboard" />
            ) : userRole === "technician" ? (
              <Navigate to="/technician/dashboard" />
            ) : userRole === "user" ? (
              <Navigate to="/user/dashboard" />
            ) : (
              // Default to user dashboard if role is not recognized
              <Navigate to="/user/dashboard" />
            )
          }
        />

        {/* Protected role-based routes */}
        <Route
          path="/admin/*"
          element={<ProtectedRoute element={<Admin />} allowedRoles={["admin"]} />}
        />

        <Route
          path="/support/*"
          element={<ProtectedRoute element={<Support />} allowedRoles={["support"]} />}
        />

        <Route
          path="/user/*"
          element={<ProtectedRoute element={<User />} allowedRoles={["user"]} />}
        />

        <Route
          path="/technician/*"
          element={<ProtectedRoute element={<Technician />} allowedRoles={["technician"]} />}
        />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
