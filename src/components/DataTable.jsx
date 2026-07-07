import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faEdit,
  faTrashAlt,
  faTicketAlt,
  faSortUp,
  faSortDown,
  faSort,
  faSearch,
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";

const DataTable = ({
  data,
  columns,
  onDelete,
  showTicketButton = false,
  onEdit,
  onRowClick,
  searchTerm = "",
  itemsPerPage = 10,
  showDeleteButton = () => true,
  renderCustomActions,
  emptyMessage = "No matching records found",
}) => {
  const [sortedData, setSortedData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [sortConfig, setSortConfig] = useState({
    key: null,
    direction: "none",
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(itemsPerPage);

  useEffect(() => {
    const processedData = data.map((item, index) => ({
      ...item,
      originalIndex: index,
    }));
    setSortedData(processedData);
    setFilteredData(processedData);
  }, [data]);

  useEffect(() => {
    if (!searchTerm || searchTerm.trim() === "") {
      setFilteredData(sortedData);
      return;
    }

    const filtered = sortedData.filter((item) => {
      return columns.some((column) => {
        if (column.render) return false;

        const value = item[column.key];
        if (value === null || value === undefined) return false;

        return String(value).toLowerCase().includes(searchTerm.toLowerCase());
      });
    });

    setFilteredData(filtered);
    setCurrentPage(1); // Reset to first page when search changes
  }, [searchTerm, sortedData, columns]);

  const handleRowClick = (item) => {
    if (onRowClick) {
      onRowClick(item);
    } else if (onEdit) {
      onEdit(item.originalIndex);
    }
  };

  const requestSort = (key) => {
    let direction = "ascending";

    if (sortConfig.key === key) {
      if (sortConfig.direction === "ascending") {
        direction = "descending";
      } else if (sortConfig.direction === "descending") {
        direction = "none";
      }
    }

    setSortConfig({ key, direction });

    if (direction === "none") {
      const resetData = data.map((item, index) => ({
        ...item,
        originalIndex: index,
      }));
      setSortedData(resetData);
      return;
    }

    const sortedItems = [...sortedData].sort((a, b) => {
      if (a[key] === null || a[key] === undefined) return 1;
      if (b[key] === null || b[key] === undefined) return -1;

      if (typeof a[key] === "string") {
        if (direction === "ascending") {
          return a[key].localeCompare(b[key]);
        } else {
          return b[key].localeCompare(a[key]);
        }
      } else if (typeof a[key] === "number") {
        if (direction === "ascending") {
          return a[key] - b[key];
        } else {
          return b[key] - a[key];
        }
      } else if (typeof a[key] === "boolean") {
        if (direction === "ascending") {
          return a[key] === b[key] ? 0 : a[key] ? -1 : 1;
        } else {
          return a[key] === b[key] ? 0 : a[key] ? 1 : -1;
        }
      }

      return 0;
    });

    setSortedData(sortedItems);
  };

  const getSortIcon = (columnKey) => {
    if (sortConfig.key !== columnKey) {
      return <FontAwesomeIcon icon={faSort} className="sort-icon" />;
    }

    if (sortConfig.direction === "ascending") {
      return <FontAwesomeIcon icon={faSortUp} className="sort-icon active" />;
    }

    if (sortConfig.direction === "descending") {
      return <FontAwesomeIcon icon={faSortDown} className="sort-icon active" />;
    }

    return <FontAwesomeIcon icon={faSort} className="sort-icon" />;
  };

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / rowsPerPage);
  const indexOfLastItem = currentPage * rowsPerPage;
  const indexOfFirstItem = indexOfLastItem - rowsPerPage;
  const currentItems = filteredData.slice(indexOfFirstItem, indexOfLastItem);

  const paginate = (pageNumber) => {
    if (pageNumber > 0 && pageNumber <= totalPages) {
      setCurrentPage(pageNumber);
    }
  };

  const handleRowsPerPageChange = (e) => {
    const value = parseInt(e.target.value);
    setRowsPerPage(value);
    setCurrentPage(1); // Reset to first page
  };

  return (
    <div className={`table-container ${filteredData.length === 0 ? "no-data-container" : ""}`}>
      <div className="table-responsive">
        {filteredData.length === 0 ? (
          <div className="no-data-message">
            <FontAwesomeIcon icon={faSearch} /> {emptyMessage}
          </div>
        ) : (
          <table className="ticket-table">
            <thead>
              <tr>
                {columns.map((column, index) => (
                  <th
                    key={index}
                    className={`${column.className || ""} sortable-header`}
                    onClick={() => requestSort(column.key)}
                  >
                    <div className="header-content">
                      <span>{column.header}</span>
                      <span className="sort-icon-container">{getSortIcon(column.key)}</span>
                    </div>
                  </th>
                ))}
                {(onEdit || onDelete || renderCustomActions) && (
                  <th className="actions-th">Actions</th>
                )}
              </tr>
            </thead>
            <tbody>
              {currentItems.map((item, rowIndex) => (
                <tr
                  key={rowIndex}
                  onClick={() => handleRowClick(item)}
                  style={{ cursor: "pointer" }}
                >
                  {columns.map((column, colIndex) => (
                    <td key={colIndex}>
                      {column.cell ? column.cell(item, item.originalIndex) : item[column.key]}
                    </td>
                  ))}
                  {(onEdit || onDelete || renderCustomActions) && (
                    <td className="actions-td">
                      {renderCustomActions ? (
                        renderCustomActions(item, item.originalIndex)
                      ) : (
                        <div className="action-btns">
                          {showTicketButton && (
                            <button className="action-btn ticket-btn">
                              <FontAwesomeIcon icon={faTicketAlt} />
                            </button>
                          )}
                          {onEdit && (
                            <button
                              className="action-btn edit-btn"
                              onClick={(event) => {
                                event.stopPropagation();
                                onEdit(item.originalIndex);
                              }}
                            >
                              <FontAwesomeIcon icon={faEdit} />
                            </button>
                          )}
                          {onDelete && showDeleteButton(item) && (
                            <button
                              className="action-btn delete-btn"
                              onClick={(event) => {
                                event.stopPropagation();
                                onDelete(item.originalIndex);
                              }}
                            >
                              <FontAwesomeIcon icon={faTrashAlt} />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {filteredData.length > 0 && (
        <div
          className="pagination-container"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 10px",
          }}
        >
          <div
            className="rows-per-page"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span>Rows:</span>
            <select
              value={rowsPerPage}
              onChange={handleRowsPerPageChange}
              style={{
                height: "30px",
                padding: "0 8px",
              }}
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="pagination-info" style={{ margin: "0 15px" }}>
            {filteredData.length > 0
              ? `${indexOfFirstItem + 1}-${Math.min(indexOfLastItem, filteredData.length)} of ${
                  filteredData.length
                }`
              : "0 records"}
          </div>

          <div
            className="pagination-controls"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <button
              className="pagination-button"
              onClick={() => paginate(currentPage - 1)}
              disabled={currentPage === 1}
              style={{
                height: "30px",
                width: "30px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FontAwesomeIcon icon={faChevronLeft} />
            </button>

            <div className="pagination-pages" style={{ display: "flex", gap: "4px" }}>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                // Show pages around current page
                let pageToShow;
                if (totalPages <= 5) {
                  pageToShow = i + 1;
                } else if (currentPage <= 3) {
                  pageToShow = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  pageToShow = totalPages - 4 + i;
                } else {
                  pageToShow = currentPage - 2 + i;
                }

                return (
                  <button
                    key={i}
                    className={`pagination-page-button ${
                      pageToShow === currentPage ? "active" : ""
                    }`}
                    onClick={() => paginate(pageToShow)}
                    style={{
                      height: "30px",
                      width: "30px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {pageToShow}
                  </button>
                );
              })}
            </div>

            <button
              className="pagination-button"
              onClick={() => paginate(currentPage + 1)}
              disabled={currentPage === totalPages}
              style={{
                height: "30px",
                width: "30px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <FontAwesomeIcon icon={faChevronRight} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataTable;
