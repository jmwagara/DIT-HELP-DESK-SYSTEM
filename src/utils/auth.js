/**
 * Gets the authentication token from cookies
 * @returns {string|null} The authentication token or null if not found
 */
export const getAuthToken = () => {
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("access_token="))
      ?.split("=")[1] || null
  );
};

/**
 * Gets the access token from cookies
 * @returns {string|null} The access token or null if not found
 */
export const getAccessToken = () => {
  // Only get from cookie
  return getAuthToken();
};

/**
 * Gets the refresh token from cookies
 * @returns {string|null} The refresh token or null if not found
 */
export const getRefreshToken = () => {
  return (
    document.cookie
      .split("; ")
      .find((row) => row.startsWith("refresh_token="))
      ?.split("=")[1] || null
  );
};

/**
 * Creates authorization headers with the JWT token
 * @returns {Object} Headers object with Authorization
 */
export const getAuthHeaders = () => {
  const token = getAccessToken();
  return token ? { Authorization: `JWT ${token}` } : {};
};

/**
 * Save tokens to cookies
 * @param {string} accessToken - The JWT access token
 * @param {string} refreshToken - The JWT refresh token
 */
export const saveTokens = (accessToken, refreshToken) => {
  // Set secure cookie options - no SameSite for cross-domain requests
  // Note: In production, you would want SameSite=Lax and Secure=true
  const options = "; path=/";

  // Save to cookies
  document.cookie = `access_token=${accessToken}${options}`;
  document.cookie = `refresh_token=${refreshToken}${options}`;

  // Verify token storage
  setTimeout(() => {
    const storedToken = getAccessToken();
  }, 100);
};

/**
 * Sets up axios interceptors to include auth token in all requests
 * @param {Object} axiosInstance - The axios instance to configure
 */
export const setupAxiosInterceptors = (axiosInstance) => {
  // Store the original axios instance
  const originalAxios = axiosInstance;

  axiosInstance.interceptors.request.use(
    (config) => {
      const token = getAccessToken();
      if (token) {
        // Use JWT format since that's what was in the original request headers
        config.headers["Authorization"] = `JWT ${token}`;
      } else {
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // Add a response interceptor to handle token refresh
  axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      // If the error is 401 and not already retried
      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;

        try {
          // Try to refresh the token
          const refreshToken = getRefreshToken();

          if (!refreshToken) {
            return Promise.reject(error);
          }

          // Call the refresh endpoint
          const response = await originalAxios.post("/auth/jwt/refresh/", {
            refresh: refreshToken,
          });

          const { access } = response.data;

          // Save the new access token with secure options
          const options = "; path=/; SameSite=Strict";
          document.cookie = `access_token=${access}${options}`;

          // Update the failed request with the new token
          originalRequest.headers["Authorization"] = `JWT ${access}`;

          // Retry the original request
          return originalAxios(originalRequest);
        } catch (refreshError) {
          console.error("Token refresh failed:", refreshError);

          // Clear tokens as they're no longer valid
          document.cookie = "access_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
          document.cookie = "refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";

          // Redirect to login page
          window.location.href = "/login";

          return Promise.reject(refreshError);
        }
      }

      // Log error details for debugging
      if (error.response) {
        console.log("Response error data:", error.response.data);
        console.log("Response error status:", error.response.status);
      } else if (error.request) {
        console.log("Request error:", error.request);
      } else {
        console.log("Error message:", error.message);
      }

      return Promise.reject(error);
    }
  );
};
