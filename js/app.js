import { initAuth, subscribe } from "./store.js";
import {
  updateUI,
  filterProducts,
  switchView,
  toggleSidebar,
  openModal,
  closeModal,
  handleSaveProduct,
  editProduct,
  openDeleteModal,
  closeDeleteModal,
  confirmDelete,
  exportProductsToCSV,
  exportLowStockReportToCSV,
} from "./ui.js";

function bindEvents() {
  document.getElementById("toggle-sidebar-btn").addEventListener("click", toggleSidebar);
  document.getElementById("mobile-overlay").addEventListener("click", toggleSidebar);

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.getElementById("export-low-stock-btn").addEventListener("click", exportLowStockReportToCSV);
  document.getElementById("export-products-btn").addEventListener("click", exportProductsToCSV);
  document.getElementById("new-product-header-btn").addEventListener("click", () => {
    switchView("inventory");
    setTimeout(openModal, 50);
  });

  document.getElementById("new-product-mobile-btn").addEventListener("click", openModal);
  document.getElementById("low-stock-card").addEventListener("click", () => {
    switchView("inventory");
    document.getElementById("filter-category").value = "low";
    filterProducts();
  });

  document.getElementById("mobile-export-btn").addEventListener("click", exportProductsToCSV);
  document.getElementById("mobile-low-stock-btn").addEventListener("click", exportLowStockReportToCSV);

  document.getElementById("search-input").addEventListener("input", filterProducts);
  document.getElementById("filter-category").addEventListener("change", filterProducts);

  document.getElementById("product-form").addEventListener("submit", handleSaveProduct);
  document.getElementById("close-modal-btn").addEventListener("click", closeModal);
  document.getElementById("cancel-modal-btn").addEventListener("click", closeModal);
  document.getElementById("modal-backdrop").addEventListener("click", closeModal);

  document.getElementById("cancel-delete-btn").addEventListener("click", closeDeleteModal);
  document.getElementById("confirm-delete-btn").addEventListener("click", confirmDelete);
  document.getElementById("delete-backdrop").addEventListener("click", closeDeleteModal);

  document.getElementById("inventory-table-body").addEventListener("click", (event) => {
    const editBtn = event.target.closest(".edit-btn");
    const deleteBtn = event.target.closest(".delete-btn");

    if (editBtn) {
      editProduct(editBtn.dataset.id);
    }

    if (deleteBtn) {
      openDeleteModal(deleteBtn.dataset.id);
    }
  });

  window.addEventListener("resize", () => {
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("mobile-overlay");

    if (window.innerWidth >= 768) {
      sidebar.classList.remove("-translate-x-full");
      overlay.classList.add("hidden");
    } else {
      sidebar.classList.add("-translate-x-full");
    }
  });
}

function init() {
  bindEvents();

  subscribe("onInventoryChange", () => {
    updateUI();
    filterProducts();
  });

  initAuth();
  updateUI();
}

document.addEventListener("DOMContentLoaded", init);