import { useState } from "react";

const useEventForm = (initial = {}) => {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.title) newErrors.title = "Title is required";
    if (!form.datetime) newErrors.datetime = "Date & time required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  return {
    form,
    errors,
    handleChange,
    validate,
  };
};

export default useEventForm;
