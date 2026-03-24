import {
  getInventory,
  getProductById,
  saveProduct,
  removeProduct,
  setProductToDelete,
  getProductToDelete,
  clearProductToDelete,
} from "./store.js";

const el = {
  sidebar: () => document.getElementById("sidebar"),
  mobileOverlay: () => document.getElementById("mobile-overlay"),
  headerTitle: () => document.getElementById("header-title"),

  dashTotalProducts: () => document.getElementById("dash-total-products"),
  dashTotalQty: () => document.getElementById("dash-total-qty"),
  dashTotalCategories: () => document.getElementById("dash-total-categories"),
  dashLowStock: () => document.getElementById("dash-low-stock"),
  dashAlertsList: () => document.getElementById("dash-alerts-list"),

  searchInput: () => document.getElementById("search-input"),
  filterCategory: () => document.getElementById("filter-category"),
  tableBody: () => document.getElementById("inventory-table-body"),
  emptyState: () => document.getElementById("empty-state"),

  productModal: () => document.getElementById("product-modal"),
  modalBackdrop: () => document.getElementById("modal-backdrop"),
  modalPanel: () => document.getElementById("modal-panel"),
  modalTitle: () => document.getElementById("modal-title"),
  productForm: () => document.getElementById("product-form"),

  formId: () => document.getElementById("form-id"),
  formName: () => document.getElementById("form-name"),
  formCode: () => document.getElementById("form-code"),
  formCategory: () => document.getElementById("form-category"),
  formQty: () => document.getElementById("form-qty"),
  formUnit: () => document.getElementById("form-unit"),
  formMin: () => document.getElementById("form-min"),
  formDate: () => document.getElementById("form-date"),
  formNotes: () => document.getElementById("form-notes"),
  categoryList: () => document.getElementById("category-list"),

  deleteModal: () => document.getElementById("delete-modal"),
};

export function updateUI() {
  renderDashboard();
  renderTable();
  updateCategoryDatalist();
  updateFilterOptions();
}

export function renderDashboard() {
  const inventory = getInventory();
  const totalProducts = inventory.length;
  const totalQty = inventory.reduce((sum, item) => sum + Number(item.quantity), 0);
  const categories = new Set(inventory.map((item) => item.category)).size;
  const lowStockItems = inventory.filter(
    (item) => Number(item.quantity) <= Number(item.minStock)
  );

  el.dashTotalProducts().innerText = totalProducts;
  el.dashTotalQty().innerText = totalQty.toLocaleString("pt-BR");
  el.dashTotalCategories().innerText = categories;
  el.dashLowStock().innerText = lowStockItems.length;

  if (lowStockItems.length === 0) {
    el.dashAlertsList().innerHTML = `
      <li class="px-6 py-8 text-center text-stone-500 text-sm">
        <div class="w-12 h-12 rounded-full bg-stone-50 flex items-center justify-center mx-auto mb-3 text-stone-300">
          <i class="fa-regular fa-face-smile text-xl"></i>
        </div>
        Estoque saudável. Nenhum alerta no momento.
      </li>
    `;
    return;
  }

  el.dashAlertsList().innerHTML = lowStockItems
    .slice(0, 5)
    .map(
      (item) => `
      <li class="px-6 py-4 flex items-center justify-between hover:bg-stone-50 transition-colors">
        <div class="flex items-center">
          <div class="w-2 h-2 rounded-full bg-rose-500 mr-3 alert-pulse"></div>
          <div>
            <p class="text-sm font-medium text-stone-800">${item.name}</p>
            <p class="text-xs text-stone-500">Mínimo ideal: ${item.minStock} ${item.unit}</p>
          </div>
        </div>
        <div class="text-right">
          <p class="text-sm font-bold text-rose-600">${item.quantity} ${item.unit}</p>
        </div>
      </li>
    `
    )
    .join("");
}

export function renderTable(dataToRender = null) {
  const inventory = getInventory();
  const data = dataToRender || inventory;

  if (data.length === 0) {
    el.tableBody().innerHTML = "";
    el.emptyState().classList.remove("hidden");
    el.emptyState().classList.add("flex");
    return;
  }

  el.emptyState().classList.add("hidden");
  el.emptyState().classList.remove("flex");

  el.tableBody().innerHTML = data
    .map((item) => {
      const isLowStock = Number(item.quantity) <= Number(item.minStock);

      return `
      <tr class="hover:bg-stone-50/80 transition-colors group">
        <td class="px-6 py-4">
          <div class="font-medium text-stone-800">${item.name}</div>
          <div class="text-xs text-stone-400 font-mono mt-0.5">${item.code || "Sem código"}</div>
        </td>
        <td class="px-6 py-4">
          <span class="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-stone-100 text-stone-600 border border-stone-200">
            ${item.category}
          </span>
        </td>
        <td class="px-6 py-4 text-right">
          <div class="text-sm font-bold ${isLowStock ? "text-rose-600" : "text-stone-700"}">${item.quantity}</div>
          <div class="text-[11px] text-stone-400">${item.unit}</div>
        </td>
        <td class="px-6 py-4 text-center">
          ${
            isLowStock
              ? `<span class="inline-flex items-center text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-1 rounded border border-rose-100"><i class="fa-solid fa-circle-exclamation mr-1.5"></i> Baixo</span>`
              : `<span class="inline-flex items-center text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-100"><i class="fa-solid fa-check mr-1.5"></i> Normal</span>`
          }
        </td>
        <td class="px-6 py-4 text-right">
          <div class="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button class="edit-btn w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-brand-600 hover:bg-brand-50 transition-colors" data-id="${item.id}" title="Editar">
              <i class="fa-regular fa-pen-to-square"></i>
            </button>
            <button class="delete-btn w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition-colors" data-id="${item.id}" title="Excluir">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
    })
    .join("");
}

export function filterProducts() {
  const inventory = getInventory();
  const searchTerm = el.searchInput().value.toLowerCase();
  const categoryFilter = el.filterCategory().value;

  const filtered = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm) ||
      (item.code && item.code.toLowerCase().includes(searchTerm));

    let matchesCategory = true;

    if (categoryFilter === "low") {
      matchesCategory = Number(item.quantity) <= Number(item.minStock);
    } else if (categoryFilter !== "all") {
      matchesCategory = item.category === categoryFilter;
    }

    return matchesSearch && matchesCategory;
  });

  renderTable(filtered);
}

export function updateCategoryDatalist() {
  const inventory = getInventory();
  const categories = [...new Set(inventory.map((item) => item.category))].sort();

  el.categoryList().innerHTML = categories
    .map((cat) => `<option value="${cat}">`)
    .join("");
}

export function updateFilterOptions() {
  const inventory = getInventory();
  const select = el.filterCategory();
  const currentVal = select.value;
  const categories = [...new Set(inventory.map((item) => item.category))].sort();

  let html = `
    <option value="all">Todas as Categorias</option>
    <option value="low" class="text-rose-600 font-medium">⚠️ Estoque Baixo</option>
    <optgroup label="Categorias">
  `;

  html += categories.map((cat) => `<option value="${cat}">${cat}</option>`).join("");
  html += `</optgroup>`;

  select.innerHTML = html;

  if ([...select.options].some((opt) => opt.value === currentVal)) {
    select.value = currentVal;
  } else {
    select.value = "all";
  }
}

export function switchView(viewName) {
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.remove("bg-brand-50", "text-brand-700");
    btn.classList.add("text-stone-500");
  });

  const activeBtn = document.getElementById(`nav-${viewName}`);
  if (activeBtn) {
    activeBtn.classList.add("bg-brand-50", "text-brand-700");
    activeBtn.classList.remove("text-stone-500");
  }

  document.querySelectorAll(".view-section").forEach((view) => {
    view.classList.remove("active");
  });

  document.getElementById(`view-${viewName}`).classList.add("active");

  const titles = {
    dashboard: "Visão Geral",
    inventory: "Gerenciar Produtos",
  };

  el.headerTitle().innerText = titles[viewName];

  if (window.innerWidth < 768) {
    const sidebar = el.sidebar();
    if (!sidebar.classList.contains("-translate-x-full")) {
      toggleSidebar();
    }
  }

  if (viewName === "inventory") {
    if (el.filterCategory().value !== "low") {
      el.searchInput().value = "";
      el.filterCategory().value = "all";
      filterProducts();
    }
  }
}

export function toggleSidebar() {
  const sidebar = el.sidebar();
  const overlay = el.mobileOverlay();

  sidebar.classList.toggle("-translate-x-full");

  if (sidebar.classList.contains("-translate-x-full")) {
    overlay.classList.add("hidden");
    overlay.classList.remove("opacity-100");
    overlay.classList.add("opacity-0");
  } else {
    overlay.classList.remove("hidden");
    setTimeout(() => {
      overlay.classList.remove("opacity-0");
      overlay.classList.add("opacity-100");
    }, 10);
  }
}

export function openModal() {
  if (!el.formDate().value) {
    el.formDate().value = new Date().toISOString().split("T")[0];
  }

  el.productModal().classList.remove("hidden");

  setTimeout(() => {
    el.modalBackdrop().classList.remove("opacity-0");
    el.modalBackdrop().classList.add("opacity-100");
    el.modalPanel().classList.remove("opacity-0", "scale-95");
    el.modalPanel().classList.add("opacity-100", "scale-100");
  }, 10);
}

export function closeModal() {
  el.modalBackdrop().classList.remove("opacity-100");
  el.modalBackdrop().classList.add("opacity-0");
  el.modalPanel().classList.remove("opacity-100", "scale-100");
  el.modalPanel().classList.add("opacity-0", "scale-95");

  setTimeout(() => {
    el.productModal().classList.add("hidden");
    el.productForm().reset();
    el.formId().value = "";
    el.modalTitle().innerText = "Cadastrar Produto";
  }, 300);
}

export async function handleSaveProduct(event) {
  event.preventDefault();

  const id = el.formId().value;

  const product = {
    name: el.formName().value.trim(),
    code: el.formCode().value.trim(),
    category: el.formCategory().value.trim() || "Geral",
    quantity: Number(el.formQty().value),
    unit: el.formUnit().value,
    minStock: Number(el.formMin().value),
    date: el.formDate().value,
    notes: el.formNotes().value.trim(),
  };

  await saveProduct(product, id);
  closeModal();
}

export function editProduct(id) {
  const product = getProductById(id);
  if (!product) return;

  el.formId().value = product.id;
  el.formName().value = product.name;
  el.formCode().value = product.code;
  el.formCategory().value = product.category;
  el.formQty().value = product.quantity;
  el.formUnit().value = product.unit;
  el.formMin().value = product.minStock;
  el.formDate().value = product.date;
  el.formNotes().value = product.notes;

  el.modalTitle().innerText = "Editar Produto";
  openModal();
}

export function openDeleteModal(id) {
  setProductToDelete(id);
  el.deleteModal().classList.remove("hidden");
}

export function closeDeleteModal() {
  clearProductToDelete();
  el.deleteModal().classList.add("hidden");
}

export async function confirmDelete() {
  const id = getProductToDelete();
  if (!id) return;

  await removeProduct(id);
  closeDeleteModal();
}

export function exportProductsToCSV() {
  const inventory = getInventory();

  if (!inventory.length) {
    alert("Não há produtos para exportar.");
    return;
  }

  const headers = [
    "Nome",
    "Codigo",
    "Categoria",
    "Quantidade",
    "Unidade",
    "Estoque Minimo",
    "Data de Entrada",
    "Observacoes"
  ];

  const rows = inventory.map((item) => [
    item.name ?? "",
    item.code ?? "",
    item.category ?? "",
    item.quantity ?? "",
    item.unit ?? "",
    item.minStock ?? "",
    item.date ?? "",
    item.notes ?? ""
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(";")
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = new Date().toISOString().split("T")[0];

  link.href = url;
  link.download = `stokos-estoque-${date}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportLowStockReportToCSV() {
  const inventory = getInventory();

  const lowStockItems = inventory
    .filter((item) => Number(item.quantity) < Number(item.minStock))
    .map((item) => {
      const currentQty = Number(item.quantity) || 0;
      const acceptableQty = Number(item.minStock) || 0;
      const neededQty = acceptableQty - currentQty;

      return {
        name: item.name ?? "",
        code: item.code ?? "",
        category: item.category ?? "",
        currentQty,
        acceptableQty,
        neededQty,
        unit: item.unit ?? "",
        date: item.date ?? "",
        notes: item.notes ?? ""
      };
    });

  if (!lowStockItems.length) {
    alert("Não há itens em falta ou abaixo do estoque mínimo.");
    return;
  }

  const headers = [
    "Produto",
    "Codigo",
    "Categoria",
    "Quantidade Atual",
    "Quantidade Aceitavel",
    "Quantidade para Repor",
    "Unidade",
    "Data de Entrada",
    "Observacoes"
  ];

  const rows = lowStockItems.map((item) => [
    item.name,
    item.code,
    item.category,
    item.currentQty,
    item.acceptableQty,
    item.neededQty,
    item.unit,
    item.date,
    item.notes
  ]);

  const csvContent = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(";")
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = new Date().toISOString().split("T")[0];

  link.href = url;
  link.download = `stokos-relatorio-falta-${date}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}