import React, { useState, useEffect } from "react";
import { FaTrash } from "react-icons/fa";
import "../styles/DeleteModal.css";

const DeleteModal = ({ item, confirmAction, cancelAction, modalRef }) => {
  const [isActive, setIsActive] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    setTimeout(() => setIsActive(true), 10);
    return () => setIsActive(false);
  }, []);

  const handleClose = (action) => {
    setIsClosing(true);
    setTimeout(() => {
      setIsActive(false);
      action();
    }, 300); 
  };

  return (
    <div className={`modal-overlay ${isActive ? "active" : ""} ${isClosing ? "closing" : ""}`}>
      <form className={`modal-content`} ref={modalRef}>
        <div className="top-content">
          <div className="delete-icon-circle">
            <FaTrash className="delete-icon" />
          </div>
          <h3>Delete {item}</h3>
        </div>
        Are you sure you want to delete this {item}?
        <div className="modal-buttons">
          <button type="button" className="modal-delete-button" onClick={() => handleClose(confirmAction)}>
            Delete
          </button>
          <button type="button" onClick={() => handleClose(cancelAction)} className="cancel-button">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default DeleteModal;
