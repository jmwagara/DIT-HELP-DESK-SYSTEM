import React from "react";

const DateTimePicker = ({ value, onChange, label }) => {
  return (
    <div className="form-group">
      <label>{label}</label>
      <input
        type="datetime-local"
        className="input-field"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
};

export default DateTimePicker;