// 

import React, { useEffect, useState } from "react";
import AddEvent from "./AddEvent";

const EditEvent = ({ event, onUpdate, onDelete, onCancel }) => {
  const [initialData, setInitialData] = useState(null);

  useEffect(() => {
    if (event) {
      const formEvent = {
        title: event.title,
        datetime: new Date(event.start_datetime).toISOString().slice(0, 16),
        priority: event.priority,
        duration: (new Date(event.end_datetime) - new Date(event.start_datetime)) / 60000,
        note: event.description,
        selectedAttendees: event.attendees.map((a) => a.id),
      };
      setInitialData(formEvent);
    }
  }, [event]);

  const handleSubmit = async (formData, isFormData) => {
    await onUpdate(event.id, formData, isFormData);
  };

  const handleDelete = () => {
    if (window.confirm("Are you sure you want to delete this event?")) {
      onDelete(event.id);
    }
  };

  if (!initialData) return null;

  return (
    <div className="event-container">
      <h1 className="add-event-title">Edit Event</h1>
      <AddEvent
        {...initialData}
        onAdd={handleSubmit}
        onCancel={onCancel}
        mode="edit"
      />
      <button onClick={handleDelete} className="delete-btn">Delete Event</button>
    </div>
  );
};

export default EditEvent;