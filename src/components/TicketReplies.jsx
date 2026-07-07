import React, { useState, useEffect, useRef } from "react";
import ReactQuill from "react-quill-new";
import { FaFileAlt, FaImage, FaPaperclip, FaDownload } from "react-icons/fa";
import { toast } from "react-toastify";
import TicketService from "../services/TicketService";
import "../styles/TicketReplies.css";

const TicketReplies = ({ ticketId, role, currentUser }) => {
  const [message, setMessage] = useState("");
  const [activeTab, setActiveTab] = useState("replyCustomer");
  const [loading, setLoading] = useState(true);
  const [replies, setReplies] = useState([]);
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const repliesEndRef = useRef(null);

  // Fetch replies on component mount and when ticketId changes
  useEffect(() => {
    fetchReplies();
  }, [ticketId]);

  // Only scroll to bottom when new replies are added and not on initial load
  useEffect(() => {
    // Keep track of if this is the initial load or an update
    if (replies.length > 0 && !loading && submitting) {
      if (repliesEndRef.current) {
        repliesEndRef.current.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [replies, loading, submitting]);

  const fetchReplies = async () => {
    try {
      setLoading(true);
      const replyData = await TicketService.getTicketReplies(ticketId);
      setReplies(replyData);
    } catch (error) {
      console.error("Error fetching replies:", error);
      toast.error("Failed to load replies. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() && !attachment) {
      toast.warning("Please enter a message or attach a file");
      return;
    }

    try {
      setSubmitting(true);
      const replyData = {
        message,
        attachment,
        is_internal: activeTab === "internalNote",
      };

      await TicketService.createTicketReply(ticketId, replyData);
      toast.success(
        activeTab === "internalNote"
          ? "Internal note added successfully"
          : "Reply sent successfully"
      );

      // Reset form
      setMessage("");
      setAttachment(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Refresh replies
      fetchReplies();
    } catch (error) {
      console.error("Error submitting reply:", error);
      toast.error("Failed to send reply. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file type and size
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/jpg",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      ];
      const maxSize = 5 * 1024 * 1024; // 5MB

      if (!allowedTypes.includes(file.type)) {
        toast.error(
          "Invalid file type. Please upload an image, PDF, or Word document."
        );
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        return;
      }

      if (file.size > maxSize) {
        toast.error("File is too large. Maximum size allowed is 5MB.");
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        return;
      }

      setAttachment(file);
    }
  };

  const handleDownloadAttachment = async (replyId) => {
    try {
      const blob = await TicketService.downloadReplyAttachment(replyId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = "attachment"; // You might want to get the actual filename
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading attachment:", error);
      toast.error("Failed to download attachment. Please try again.");
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Determine if a file is an image
  const isImageFile = (attachmentUrl) => {
    if (!attachmentUrl) return false;
    const extension = attachmentUrl.split(".").pop().toLowerCase();
    return ["jpg", "jpeg", "png", "gif", "bmp"].includes(extension);
  };

  return (
    <div className="ticket-replies-container">
      {/* Previous Replies */}
      <div className="replies-section">
        <h3>Conversation</h3>
        {loading ? (
          <div className="loading-replies">Loading replies...</div>
        ) : replies.length === 0 ? (
          <div className="no-replies">No replies yet</div>
        ) : (
          <div className="replies-list">
            {replies.map((reply) => (
              <div
                key={reply.id}
                className={`reply-item ${
                  reply.is_internal ? "internal-note" : ""
                } ${
                  reply.sender.user_id === currentUser?.user_id
                    ? "own-reply"
                    : ""
                }`}
              >
                <div className="reply-header">
                  <span className="reply-sender">
                    {reply.is_internal && (
                      <span className="internal-badge">Internal</span>
                    )}
                    {reply.sender.first_name} {reply.sender.last_name}
                    {reply.sender.role && (
                      <span className="sender-role">({reply.sender.role})</span>
                    )}
                  </span>
                  <span className="reply-date">
                    {formatDate(reply.created_at)}
                  </span>
                </div>
                <div className="reply-content">
                  <div dangerouslySetInnerHTML={{ __html: reply.message }} />

                  {reply.attachment_url && (
                    <div className="reply-attachment">
                      {isImageFile(reply.attachment_url) ? (
                        <div className="attachment-preview">
                          <img
                            src={reply.attachment_url}
                            alt="Attachment preview"
                          />
                        </div>
                      ) : (
                        <FaFileAlt className="file-icon" />
                      )}
                      <div className="attachment-actions">
                        <button
                          className="download-btn"
                          onClick={() => handleDownloadAttachment(reply.id)}
                        >
                          <FaDownload /> Download Attachment
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={repliesEndRef} />
          </div>
        )}
      </div>

      {/* New Reply Form */}
      <div className="reply-form">
        {(role === "admin" || role === "support" || role === "technician") && (
          <div className="reply-tabs">
            <button
              className={activeTab === "replyCustomer" ? "active" : ""}
              onClick={() => setActiveTab("replyCustomer")}
            >
              Reply to Customer
            </button>
            <button
              className={activeTab === "internalNote" ? "active" : ""}
              onClick={() => setActiveTab("internalNote")}
            >
              Add Internal Note
            </button>
          </div>
        )}

        <div className="editor-container">
          <ReactQuill
            theme="snow"
            value={message}
            onChange={setMessage}
            placeholder={
              activeTab === "internalNote"
                ? "Enter internal note..."
                : "Type your reply..."
            }
            modules={{
              toolbar: [
                [{ list: "ordered" }, { list: "bullet" }],
                ["bold", "italic", "underline"],
                ["link"],
              ],
            }}
          />
        </div>

        <div className="reply-actions">
          <div className="file-upload-section">
            <input
              type="file"
              id="attachment"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
              style={{ display: "none" }}
            />
            <button
              type="button"
              className="attach-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <FaPaperclip /> Attach File
            </button>
            {attachment && (
              <div className="selected-file">
                {isImageFile(URL.createObjectURL(attachment)) ? (
                  <FaImage />
                ) : (
                  <FaFileAlt />
                )}{" "}
                {attachment.name}
              </div>
            )}
          </div>

          <button
            type="button"
            className="send-btn"
            onClick={handleSubmit}
            disabled={submitting || (!message.trim() && !attachment)}
          >
            {submitting
              ? "Sending..."
              : activeTab === "internalNote"
              ? "Save Note"
              : "Send Reply"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TicketReplies;
