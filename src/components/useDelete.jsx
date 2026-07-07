import { useState } from "react";
import { toast } from "react-toastify";
import axios from "axios";

export const useDelete = (
  data,
  setData,
  setFilteredData,
  successMessage,
  customDeleteFn = null
) => {
  const [itemToDelete, setItemToDelete] = useState(null);
  const [modalActive, setModalActive] = useState(false);
  const [customConfirmFn, setCustomConfirmFn] = useState(null);

  const openDeleteModal = (identifier, customFn = null) => {
    // Check if identifier is a number (index) or a string/number (ID)
    if (typeof identifier === "number" && identifier >= 0 && identifier < data.length) {
      // It's an index
      const item = data[identifier];
      if (item) {
        setItemToDelete(item.id);
      } else {
        console.error("Item not found at index:", identifier);
        toast.error("Failed to delete item: Item not found");
        return;
      }
    } else {
      // It's an ID
      setItemToDelete(identifier);
    }

    setCustomConfirmFn(customFn || null);
    setModalActive(true);
  };

  const closeDeleteModal = () => {
    setItemToDelete(null);
    setCustomConfirmFn(null);
    setModalActive(false);
  };

  const confirmDelete = async () => {
    if (itemToDelete !== null) {
      try {
        // If a custom confirm function was provided, use it
        if (customConfirmFn) {
          await customConfirmFn();
          closeDeleteModal();
          return;
        }

        // If a custom delete function was provided, use it
        if (customDeleteFn) {
          try {
            const success = await customDeleteFn(itemToDelete);
            if (!success) {
              return; // Don't update state if deletion failed
            }

            // Update local state by filtering out the deleted item
            const updatedData = data.filter((item) => item.id !== itemToDelete);
            setData(updatedData);

            if (setFilteredData && setFilteredData !== setData) {
              setFilteredData(updatedData);
            }

            toast.success(successMessage || "Item deleted successfully");
            closeDeleteModal();
          } catch (error) {
            console.error("Error in custom delete function:", error);
            toast.error(error.message || "Failed to delete item");
            closeDeleteModal();
          }
        } else {
          // Otherwise, use the default behavior
          // Find the item by ID
          const item = data.find((item) => item.id === itemToDelete);

          // If the item has a userId, call the API to delete it
          if (item && item.userId) {
            await axios.delete(`/accounts/users/${item.userId}/`);
          }

          // Update local state by filtering out the deleted item
          const updatedData = data.filter((item) => item.id !== itemToDelete);
          setData(updatedData);

          if (setFilteredData && setFilteredData !== setData) {
            setFilteredData(updatedData);
          }

          toast.success(successMessage || "Item deleted successfully");
          closeDeleteModal();
        }
      } catch (error) {
        console.error("Error deleting item:", error);
        toast.error(error.response?.data?.error || "Failed to delete item");
        closeDeleteModal();
      }
    }
  };

  return { openDeleteModal, closeDeleteModal, confirmDelete, modalActive };
};
