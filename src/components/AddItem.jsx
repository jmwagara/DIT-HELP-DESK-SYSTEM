import React, { useState, useEffect } from "react";
import "../styles/AddItem.css";

const setNestedValue = (obj, path, value) => {
  const keys = path.split(".");
  let current = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    if (!current[keys[i]]) current[keys[i]] = {};
    current = current[keys[i]];
  }
  current[keys[keys.length - 1]] = value;
};

const getNestedValue = (obj, path) => {
  const keys = path.split(".");
  let current = obj;
  for (let i = 0; i < keys.length; i++) {
    if (!current) return "";
    current = current[keys[i]];
  }
  return current || "";
};

const AddItem = ({
  title,
  fields,
  onSubmit,
  initialData = {},
  isSubmitting = false,
  submitButtonText = "Submit",
}) => {
  const [formData, setFormData] = useState(initialData);

  // Only set formData from initialData on mount
  useEffect(() => {
    setFormData(initialData);
    // eslint-disable-next-line
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes(".")) {
      // For nested fields like social_links.facebook
      setFormData((prev) => {
        const updated = { ...prev };
        setNestedValue(updated, name, value);
        return updated;
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="add-item-container">
      <div className="item-form-container">
        <h2>{title}</h2>
        <form onSubmit={handleSubmit}>
          {fields.map((field) => (
            <div className="form-group" key={field.name}>
              <label>{field.label}</label>
              {field.type === "select" ? (
                <select
                  name={field.name}
                  value={formData[field.name] || ""}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  required={field.required}
                  style={{ marginBottom: "0px", marginLeft: "10px" }}
                >
                  <option value="">Select {field.label}</option>
                  {field.options &&
                    field.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                </select>
              ) : (
                <div className="input-with-icon">
                  {field.icon && <span className="field-icon">{field.icon}</span>}
                  <input
                    type={field.type}
                    name={field.name}
                    placeholder={field.placeholder}
                    value={
                      field.name.includes(".")
                        ? getNestedValue(formData, field.name)
                        : formData[field.name] || ""
                    }
                    onChange={handleChange}
                    disabled={isSubmitting}
                    required={field.required}
                    className={field.icon ? "has-icon" : ""}
                  />
                </div>
              )}
            </div>
          ))}
          <div className="button-container">
            <button type="submit" className="submit-button" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : submitButtonText}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddItem;
