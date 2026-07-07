import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUpload, faTimes } from "@fortawesome/free-solid-svg-icons";
import { FaFileAlt } from "react-icons/fa";
import ReactQuill from "react-quill-new";
import "../styles/CreateTicket.css";
import { toast } from "react-toastify";
import TicketService from "../services/TicketService";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const CreateTicket = () => {
  const navigate = useNavigate();
  const { getUserRole } = useAuth();
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("MEDIUM");
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkUserRole();
  }, []);

  const checkUserRole = async () => {
    try {
      const { userRole } = await getUserRole();
      setIsAdmin(userRole === "admin");
    } catch (error) {
      console.error("Error checking user role:", error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!category || !title || !description) {
      toast.error("Please fill in all required fields.", {
        position: "top-right",
        autoClose: 3000,
      });
      return;
    }

    try {
      setIsSubmitting(true);
      const ticketData = {
        title,
        description,
        category,
        attachment: selectedFile,
      };

      // Only include priority if user is admin
      if (isAdmin) {
        ticketData.priority = priority;
      }

      await TicketService.createTicket(ticketData);

      toast.success("Ticket created successfully!", {
        position: "top-right",
        autoClose: 3000,
      });

      // Reset form
      setCategory("");
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      setSelectedFile(null);

      // Navigate to tickets list based on current URL path
      const currentPath = window.location.pathname;
      if (currentPath.includes("/admin/")) {
        navigate("/admin/tickets");
      } else {
        navigate("/user/tickets");
      }
    } catch (error) {
      console.error("Error creating ticket:", error);
      toast.error(error.message || "Failed to create ticket. Please try again.", {
        position: "top-right",
        autoClose: 5000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const allowedTypes = [
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/jpg",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];
      if (!allowedTypes.includes(file.type)) {
        toast.error("Invalid file type. Please upload PDF, PNG, JPG, or DOC files only.", {
          position: "top-right",
          autoClose: 3000,
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) {
      const allowedTypes = [
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/jpg",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];
      if (!allowedTypes.includes(file.type)) {
        toast.error("Invalid file type. Please upload PDF, PNG, JPG, or DOC files only.", {
          position: "top-right",
          autoClose: 3000,
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleClick = () => {
    document.getElementById("fileInput").click();
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    document.getElementById("fileInput").value = "";
  };

  return (
    <div className="create-ticket-container">
      <h1>Create Ticket</h1>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="category">Category</label>
          <select
            id="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="">Select Category</option>
            <option value="TECH">Technical</option>
            <option value="HR">Human Resources</option>
            <option value="FIN">Finance</option>
            <option value="GEN">General</option>
            <option value="OTH">Other</option>
          </select>
        </div>

        {isAdmin && (
          <div className="form-group">
            <label htmlFor="priority">Priority</label>
            <select id="priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="LOW">Low Priority</option>
              <option value="MEDIUM">Medium Priority</option>
              <option value="HIGH">High Priority</option>
            </select>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="title">Title</label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter Title"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <ReactQuill
            theme="snow"
            value={description}
            onChange={setDescription}
            placeholder="Enter Problem Description"
            modules={{
              toolbar: [
                [{ list: "ordered" }, { list: "bullet" }],
                ["bold", "italic", "underline"],
                ["link"],
              ],
            }}
          />
        </div>

        <div className="form-group">
          <label htmlFor="upload">Upload File / Screenshot</label>
          <div
            className="file-upload-area"
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleClick}
          >
            <FontAwesomeIcon icon={faUpload} />
            <p>Drag and drop file here or click to upload</p>
          </div>
          <input
            type="file"
            id="fileInput"
            style={{ display: "none" }}
            onChange={handleFileChange}
            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
          />
          {selectedFile && (
            <div className="selected-file">
              <FaFileAlt className="ticket-file-icon" />
              <span>{selectedFile.name}</span>
              <button
                type="button"
                onClick={handleRemoveFile}
                className="remove-file-btn"
                aria-label="Remove file"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
          )}
        </div>

        <button type="submit" className="submit-button" disabled={isSubmitting}>
          {isSubmitting ? "Creating Ticket..." : "Create Ticket"}
        </button>
      </form>
    </div>
  );
};

export default CreateTicket;
