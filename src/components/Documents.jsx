import React, { useState, useEffect, useCallback, useRef } from "react";
import { Download } from "lucide-react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSync, faTimes, faUpload } from "@fortawesome/free-solid-svg-icons";
import { FaFileAlt } from "react-icons/fa";
import DataTable from "./DataTable";
import "../styles/Documents.css";
import TicketService from "../services/TicketService";
import { toast } from "react-toastify";
import { useAuth } from "../hooks/useAuth";
import axios from "../utils/axiosConfig";

const Documents = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentUserData, setCurrentUserData] = useState(null);
  const { userRole, isAuthenticated, isLoading } = useAuth();
  const [hasInitialized, setHasInitialized] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [documentTitle, setDocumentTitle] = useState("");
  const [documentNotes, setDocumentNotes] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  // One-time fetch for user data
  const fetchUserData = useCallback(async () => {
    try {
      const response = await axios.get("/auth/users/me/");
      const userData = response.data;
      setCurrentUserData(userData);
      return userData;
    } catch (error) {
      console.error("Error fetching user data:", error);
      toast.error("Failed to load user data. Please try again.");
      return null;
    }
  }, []);

  // Filter tickets based on user role and department
  const filterTicketsByUserRole = useCallback(
    (tickets, userData) => {
      // Use the passed userData parameter or fallback to state
      const user = userData || currentUserData;

      if (!user) return [];

      // Admin can see all tickets
      if (userRole === "admin") {
        return tickets;
      }

      // Support and Technician can only see tickets from their department
      if (userRole === "support" || userRole === "technician") {
        const userDepartment = user.department;

        if (!userDepartment) {
          return [];
        }

        return tickets.filter((ticket) => {
          // Check if ticket is assigned to someone in the same department
          const assigneeDepartment = ticket.assigned_to?.department;
          const creatorDepartment = ticket.user?.department;

          // Include if assignee or creator is in the same department
          return assigneeDepartment === userDepartment || creatorDepartment === userDepartment;
        });
      }

      // Regular users shouldn't see documents
      return [];
    },
    [userRole, currentUserData]
  );

  const fetchDocuments = useCallback(
    async (userData) => {
      setLoading(true);
      try {
        if (!userData) {
          setLoading(false);
          return;
        }

        // Collect documents from various sources
        const allDocuments = [];
        let docId = 1;

        // 1. Fetch all tickets using the TicketService
        const tickets = await TicketService.getTickets();

        // Filter tickets based on user role and department
        const filteredTickets = filterTicketsByUserRole(tickets, userData);

        // Process ticket attachments
        for (const ticket of filteredTickets) {
          if (ticket.attachment) {
            const attachmentPath = ticket.attachment_url || ticket.attachment;
            const filename = extractFilenameFromUrl(attachmentPath);

            allDocuments.push({
              id: docId++,
              ticketTitle: ticket.title,
              documentTitle: filename,
              fileUrl: attachmentPath,
              assignedTo: ticket.assigned_to
                ? `${ticket.assigned_to.first_name} ${ticket.assigned_to.last_name}`
                : "Unassigned",
              sourceType: "ticket",
              sourceId: ticket.id,
              createdAt: new Date(ticket.created_at),
              fileType: getFileTypeFromUrl(ticket.attachment),
              department: ticket.assigned_to?.department || ticket.user?.department || "Unknown",
            });
          }

          // Process ticket replies attachments
          if (ticket.replies && ticket.replies.length > 0) {
            for (const reply of ticket.replies) {
              if (reply.attachment) {
                const attachmentPath = reply.attachment_url || reply.attachment;
                const filename = extractFilenameFromUrl(attachmentPath);

                allDocuments.push({
                  id: docId++,
                  ticketTitle: `Reply to: ${ticket.title}`,
                  documentTitle: filename,
                  fileUrl: attachmentPath,
                  assignedTo: reply.sender
                    ? `${reply.sender.first_name} ${reply.sender.last_name}`
                    : "Unknown",
                  sourceType: "reply",
                  sourceId: reply.id,
                  createdAt: new Date(reply.created_at),
                  fileType: getFileTypeFromUrl(reply.attachment),
                  department:
                    reply.sender?.department || ticket.assigned_to?.department || "Unknown",
                });
              }
            }
          }
        }

        // 2. Fetch standalone documents
        try {
          const standaloneDocuments = await TicketService.getDocuments();

          // Add standalone documents to the collection
          for (const doc of standaloneDocuments) {
            allDocuments.push({
              id: docId++,
              ticketTitle: "Standalone Document", // No associated ticket
              documentTitle: doc.title,
              fileUrl: null, // We'll use the API for download
              assignedTo: doc.user_details
                ? `${doc.user_details.first_name} ${doc.user_details.last_name}`
                : "Unknown",
              sourceType: "standalone",
              sourceId: doc.id,
              createdAt: new Date(doc.created_at),
              fileType: getFileTypeFromUrl(doc.file),
              department: doc.user_details?.department || "Unknown",
              notes: doc.notes,
            });
          }
        } catch (error) {
          console.error("Error fetching standalone documents:", error);
          // Continue with ticket documents if standalone docs fail
        }

        // Sort documents by date (newest first)
        allDocuments.sort((a, b) => b.createdAt - a.createdAt);

        setDocuments(allDocuments);
      } catch (error) {
        console.error("Error fetching documents:", error);
        let errorMessage = "Failed to load documents. Please try again.";

        if (typeof error === "object" && error !== null) {
          errorMessage = error.message || errorMessage;
        } else if (typeof error === "string") {
          errorMessage = error;
        }

        toast.error(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [filterTicketsByUserRole]
  ); // Only depend on filterTicketsByUserRole

  // Helper to extract filename from URL
  const extractFilenameFromUrl = (url) => {
    if (!url) return "download";

    // Split on '/' and get the last part
    const parts = url.split("/");
    const filenameWithQuery = parts[parts.length - 1];

    // Remove any query parameters
    return filenameWithQuery.split("?")[0];
  };

  // Helper function to get file type from URL
  const getFileTypeFromUrl = (url) => {
    if (!url) return "unknown";

    const extension = url.split(".").pop().toLowerCase();

    // Map extensions to more readable formats
    const extensionMap = {
      pdf: "PDF",
      doc: "DOC",
      docx: "DOCX",
      jpg: "Image",
      jpeg: "Image",
      png: "Image",
    };

    return extensionMap[extension] || extension.toUpperCase();
  };

  // Main effect to load data when component mounts - only run once
  useEffect(() => {
    const loadDocuments = async () => {
      if (isAuthenticated && !isLoading && !hasInitialized) {
        setHasInitialized(true);

        try {
          const userData = await fetchUserData();
          if (userData) {
            await fetchDocuments(userData);
          }
        } catch (error) {
          console.error("Error in document loading flow:", error);
        }
      }
    };

    loadDocuments();
  }, [isAuthenticated, isLoading, hasInitialized, fetchUserData, fetchDocuments]);

  const handleSearch = (e) => {
    setSearchTerm(e.target.value.toLowerCase());
  };

  const downloadFile = async (document) => {
    try {
      if (!document) {
        toast.error("Invalid document information.");
        return;
      }

      // If we have a direct URL, use it for a simple download
      if (
        document.fileUrl &&
        (document.fileUrl.startsWith("http://") || document.fileUrl.startsWith("https://"))
      ) {
        window.open(document.fileUrl, "_blank");
        return;
      }

      // Otherwise, use the API-based download
      if (!document.sourceType || !document.sourceId) {
        toast.error("Missing document information for download.");
        return;
      }

      let blob;
      try {
        if (document.sourceType === "ticket") {
          blob = await TicketService.downloadAttachment(document.sourceId);
        } else if (document.sourceType === "reply") {
          blob = await TicketService.downloadReplyAttachment(document.sourceId);
        } else if (document.sourceType === "standalone") {
          blob = await TicketService.downloadDocument(document.sourceId);
        } else {
          toast.error("Unknown document type.");
          return;
        }
      } catch (downloadError) {
        console.error("API download failed, trying direct URL:", downloadError);

        // Fallback to direct URL if API fails
        if (document.fileUrl) {
          window.open(document.fileUrl, "_blank");
          return;
        } else {
          throw downloadError; // re-throw if we have no fallback
        }
      }

      // Create a blob URL and initiate download
      const url = window.URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = url;
      link.download =
        document.documentTitle ||
        extractFilenameFromUrl(document.fileUrl || `file-${document.sourceId}`);
      window.document.body.appendChild(link);
      link.click();

      // Clean up
      window.URL.revokeObjectURL(url);
      window.document.body.removeChild(link);
    } catch (error) {
      console.error("Error downloading file:", error);
      toast.error("Failed to download file. Please try again.");
    }
  };

  const handleRefresh = async () => {
    try {
      const userData = await fetchUserData();
      if (userData) {
        await fetchDocuments(userData);
      }
      toast.success("Documents refreshed successfully");
    } catch (error) {
      console.error("Error refreshing documents:", error);
      toast.error("Failed to refresh documents");
    }
  };

  // Function to open a file
  const openFile = (document) => {
    if (document.fileUrl) {
      window.open(document.fileUrl, "_blank");
    } else {
      downloadFile(document);
    }
  };

  // Define columns for DataTable
  const columns = [
    {
      header: "Ticket",
      key: "ticketTitle",
    },
    {
      header: "Document",
      key: "documentTitle",
    },
    {
      header: "Assigned To",
      key: "assignedTo",
    },
    {
      header: "File Type",
      key: "fileType",
    },
    {
      header: "Date Added",
      key: "formattedDate",
      render: (value) => value,
    },
  ];

  // Format the date for each document
  const documentsWithFormattedDate = documents.map((doc) => ({
    ...doc,
    formattedDate: doc.createdAt.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));

  // Custom action renderer for DataTable
  const renderCustomActions = (item) => {
    return (
      <div className="action-btns">
        <button
          className="action-btn download-btn"
          onClick={(e) => {
            e.stopPropagation();
            downloadFile(item);
          }}
          title="Download file"
        >
          <Download size={18} />
        </button>
      </div>
    );
  };

  // Filter documents based on search term
  const filteredDocuments = documentsWithFormattedDate.filter(
    (doc) =>
      (doc.ticketTitle?.toLowerCase() || "").includes(searchTerm) ||
      (doc.documentTitle?.toLowerCase() || "").includes(searchTerm) ||
      (doc.assignedTo?.toLowerCase() || "").includes(searchTerm) ||
      (doc.fileType?.toLowerCase() || "").includes(searchTerm)
  );

  // Handle document upload
  const handleAddFile = () => {
    setShowUploadModal(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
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
        toast.error("Invalid file type. Please upload an image, PDF, or Word document.");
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

      setSelectedFile(file);

      // Auto-fill title with filename if empty
      if (!documentTitle) {
        const fileName = file.name.split(".")[0]; // Remove extension
        setDocumentTitle(fileName);
      }
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      // Use the same file validation as handleFileChange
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
        toast.error("Invalid file type. Please upload an image, PDF, or Word document.");
        return;
      }

      if (file.size > maxSize) {
        toast.error("File is too large. Maximum size allowed is 5MB.");
        return;
      }

      setSelectedFile(file);

      // Auto-fill title with filename if empty
      if (!documentTitle) {
        const fileName = file.name.split(".")[0]; // Remove extension
        setDocumentTitle(fileName);
      }
    }
  };

  const handleClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleSubmitDocument = async (e) => {
    e.preventDefault();

    if (!selectedFile) {
      toast.error("Please select a file to upload");
      return;
    }

    try {
      setIsUploading(true);

      const documentData = {
        title: documentTitle || selectedFile.name.split(".")[0],
        notes: documentNotes,
        file: selectedFile,
      };

      await TicketService.uploadDocument(documentData);

      toast.success("Document uploaded successfully");

      // Close modal and reset form
      setShowUploadModal(false);
      setSelectedFile(null);
      setDocumentTitle("");
      setDocumentNotes("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      // Refresh document list
      const userData = await fetchUserData();
      if (userData) {
        await fetchDocuments(userData);
      }
    } catch (error) {
      console.error("Error uploading document:", error);
      toast.error("Failed to upload document. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const closeModal = () => {
    setShowUploadModal(false);
    setSelectedFile(null);
    setDocumentTitle("");
    setDocumentNotes("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // If still loading authentication, show loading
  if (isLoading) {
    return <div className="loading-message">Loading...</div>;
  }

  // If user doesn't have permission to view documents
  if (
    !isAuthenticated ||
    (userRole !== "admin" && userRole !== "support" && userRole !== "technician")
  ) {
    return <div className="no-access-message">You don't have permission to view documents.</div>;
  }

  return (
    <div className="documents-container">
      <h1>Documents</h1>
      <div className="documents-table-container">
        <div className="ticket-controls-container">
          <div className="ticket-controls-top">
            <input
              type="text"
              placeholder="Search"
              className="search-input"
              onChange={handleSearch}
              value={searchTerm}
            />
            <div className="ticket-buttons">
              <button className="documents-add-btn" onClick={handleAddFile}>
                + Add File
              </button>
              <button className="refresh-button" onClick={handleRefresh} title="Refresh documents">
                <FontAwesomeIcon icon={faSync} />
              </button>
            </div>
          </div>
        </div>
        <div className="table-responsive">
          {loading ? (
            <div className="loading-message">Loading documents...</div>
          ) : documents.length === 0 ? (
            <div className="no-documents-message">
              No documents found. Create a ticket with attachments or upload a document to add
              documents.
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={filteredDocuments}
              onDelete={() => {}} // No delete functionality for now
              onEdit={(index) => {
                const doc = filteredDocuments[index];
                if (doc) {
                  openFile(doc);
                }
              }}
              searchTerm={searchTerm}
              itemsPerPage={10}
              showDeleteButton={false}
              showTicketButton={false}
              renderCustomActions={renderCustomActions}
            />
          )}
        </div>
      </div>

      {/* Upload Document Modal */}
      {showUploadModal && (
        <div className="documents-modal-overlay">
          <div className="documents-modal">
            <div className="documents-modal-header">
              <h2>Upload Document</h2>
              <button className="documents-close-modal" onClick={closeModal}>
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
            <div className="documents-modal-body">
              <form onSubmit={handleSubmitDocument}>
                <div className="documents-form-group">
                  <label htmlFor="documentTitle">Document Title</label>
                  <input
                    type="text"
                    id="documentTitle"
                    value={documentTitle}
                    onChange={(e) => setDocumentTitle(e.target.value)}
                    placeholder="Enter document title"
                    className="documents-input"
                  />
                </div>

                <div className="documents-form-group">
                  <label htmlFor="documentNotes">Notes (Optional)</label>
                  <textarea
                    id="documentNotes"
                    value={documentNotes}
                    onChange={(e) => setDocumentNotes(e.target.value)}
                    placeholder="Enter any notes about this document"
                    className="documents-textarea"
                    rows={3}
                  />
                </div>

                <div className="documents-form-group">
                  <label>File</label>
                  <div
                    className="documents-file-upload-area"
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={handleClick}
                  >
                    <FontAwesomeIcon icon={faUpload} />
                    <p>Drag and drop file here or click to upload</p>
                    <p className="documents-file-types">
                      Allowed file types: PDF, PNG, JPG, JPEG, DOC, DOCX
                    </p>
                  </div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: "none" }}
                    onChange={handleFileChange}
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                  />
                  {selectedFile && (
                    <div className="documents-selected-file">
                      <FaFileAlt className="documents-file-icon" />
                      <span>{selectedFile.name}</span>
                      <button
                        type="button"
                        onClick={handleRemoveFile}
                        className="documents-remove-file-btn"
                        aria-label="Remove file"
                      >
                        <FontAwesomeIcon icon={faTimes} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="documents-modal-footer">
                  <button type="button" className="documents-cancel-btn" onClick={closeModal}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="documents-upload-btn"
                    disabled={!selectedFile || isUploading}
                  >
                    {isUploading ? "Uploading..." : "Upload Document"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Documents;
