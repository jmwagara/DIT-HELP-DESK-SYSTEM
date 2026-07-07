import axios from "axios";
import { setupAxiosInterceptors, getAccessToken } from "./auth";

// Configure axios defaults
axios.defaults.withCredentials = true; // Enable sending cookies with requests
axios.defaults.baseURL = "http://127.0.0.1:8000"; // Set base URL for all requests

// Set default headers
axios.defaults.headers.common["Content-Type"] = "application/json";

// Add the token to headers if it exists
const token = getAccessToken();
if (token) {
  axios.defaults.headers.common["Authorization"] = `JWT ${token}`;
} else {
  console.log("No token found for default headers");
}

// Setup interceptors
setupAxiosInterceptors(axios);

export default axios;
