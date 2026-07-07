export const validateEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

// Validate Tanzanian phone numbers
export const validateTanzanianPhone = (phone) => {
  if (!phone || typeof phone !== "string") {
    return false;
  }

  // Remove all spaces, hyphens, and other non-digit characters
  const cleanPhone = phone.replace(/\D/g, "");

  // Check if it's exactly 10 digits and starts with 07 or 06
  if (cleanPhone.length !== 10) {
    return false;
  }

  // Must start with 07 (Vodacom, Airtel, Tigo, etc.) or 06 (some operators)
  if (!cleanPhone.startsWith("07") && !cleanPhone.startsWith("06")) {
    return false;
  }

  return true;
};

// Legacy phone validation - keeping for backward compatibility
export const validatePhone = (phone) => {
  return validateTanzanianPhone(phone);
};

export const validatePassword = (password) => {
  const regex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;
  return regex.test(password);
};

// Validate that a name contains only letters, spaces, hyphens, and apostrophes
export const validateName = (name) => {
  if (!name || typeof name !== "string") {
    return false;
  }

  // Remove whitespace and check if empty
  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    return false;
  }

  // Check length limits (2-50 characters)
  if (trimmedName.length < 2 || trimmedName.length > 50) {
    return false;
  }

  // Check if name contains only letters, spaces, hyphens, and apostrophes
  const nameRegex = /^[a-zA-Z\s'-]+$/;
  if (!nameRegex.test(trimmedName)) {
    return false;
  }

  // Prevent excessive repetition of characters
  if (/(.)\1{4,}/.test(trimmedName)) {
    return false;
  }

  // Prevent names with only spaces and special characters
  if (!/[a-zA-Z]/.test(trimmedName)) {
    return false;
  }

  return true;
};

// Validate organization name (allows letters, spaces, hyphens, apostrophes, and some special characters)
export const validateOrganizationName = (name) => {
  if (!name || typeof name !== "string") {
    return false;
  }

  // Remove whitespace and check if empty
  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    return false;
  }

  // Check length limits (2-100 characters)
  if (trimmedName.length < 2 || trimmedName.length > 100) {
    return false;
  }

  // Check if name starts with a number or is entirely numeric
  if (/^\d/.test(trimmedName) || /^\d+$/.test(trimmedName.replace(/\s/g, ""))) {
    return false;
  }

  // Allow letters, spaces, hyphens, apostrophes, dots, and ampersands for organization names
  const orgNameRegex = /^[a-zA-Z0-9\s'.&-]+$/;
  if (!orgNameRegex.test(trimmedName)) {
    return false;
  }

  // Prevent excessive repetition of characters
  if (/(.)\1{4,}/.test(trimmedName)) {
    return false;
  }

  // Prevent names with only spaces and special characters
  if (!/[a-zA-Z]/.test(trimmedName)) {
    return false;
  }

  return true;
};

// Validate department/college names
export const validateDepartment = (department) => {
  if (!department || typeof department !== "string") {
    return false;
  }

  const trimmedDept = department.trim();
  if (trimmedDept.length === 0) {
    return false;
  }

  // Check length limits
  if (trimmedDept.length < 2 || trimmedDept.length > 50) {
    return false;
  }

  return true;
};

// Validate registration number
export const validateRegNo = (regno) => {
  if (!regno || typeof regno !== "string") {
    return false;
  }

  const trimmedRegno = regno.trim();
  if (trimmedRegno.length === 0) {
    return false;
  }

  // Check length limits (4-20 characters)
  if (trimmedRegno.length < 4 || trimmedRegno.length > 20) {
    return false;
  }

  // Allow letters, numbers, and some special characters
  const regnoRegex = /^[a-zA-Z0-9\-/]+$/;
  if (!regnoRegex.test(trimmedRegno)) {
    return false;
  }

  return true;
};

// Validate city names
export const validateCity = (city) => {
  if (!city || typeof city !== "string") {
    return false;
  }

  const trimmedCity = city.trim();
  if (trimmedCity.length === 0) {
    return false;
  }

  // Check length limits (2-50 characters)
  if (trimmedCity.length < 2 || trimmedCity.length > 50) {
    return false;
  }

  // Allow letters, spaces, hyphens, and apostrophes
  const cityRegex = /^[a-zA-Z\s'-]+$/;
  if (!cityRegex.test(trimmedCity)) {
    return false;
  }

  // Prevent excessive repetition of characters
  if (/(.)\1{4,}/.test(trimmedCity)) {
    return false;
  }

  return true;
};

// Validate website URLs
export const validateWebsite = (website) => {
  if (!website || typeof website !== "string") {
    return true; // Website is optional
  }

  const trimmedWebsite = website.trim();
  if (trimmedWebsite.length === 0) {
    return true; // Empty is valid (optional field)
  }

  // Check length limits
  if (trimmedWebsite.length > 200) {
    return false;
  }

  // Basic URL validation - allow with or without protocol
  const urlRegex =
    /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
  return urlRegex.test(trimmedWebsite);
};

// Get validation error messages
export const getNameValidationError = (fieldName) => {
  return `${fieldName} should only contain letters, spaces, hyphens, and apostrophes. It must be between 2-50 characters and cannot have excessive repetition.`;
};

export const getOrganizationNameValidationError = () => {
  return "Organization name should not start with numbers or contain only numbers. It must be between 2-100 characters and cannot have excessive repetition.";
};

export const getPhoneValidationError = () => {
  return "Please enter a valid Tanzanian phone number (10 digits starting with 07 or 06, e.g., 0752270987).";
};

export const getDepartmentValidationError = () => {
  return "Department name must be between 2-50 characters.";
};

export const getRegNoValidationError = () => {
  return "Registration number must be between 4-20 characters and contain only letters, numbers, hyphens, and slashes.";
};

export const getCityValidationError = () => {
  return "City name should only contain letters, spaces, hyphens, and apostrophes. It must be between 2-50 characters.";
};

export const getWebsiteValidationError = () => {
  return "Please enter a valid website URL (e.g., example.com or https://example.com).";
};
