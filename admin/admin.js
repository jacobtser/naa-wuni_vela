// admin/admin.js
let allOrders = [];
let currentPage = 1;
const ordersPerPage = 20;

// Initialize admin dashboard
document.addEventListener("DOMContentLoaded", function () {
  loadOrders();

  // Event listeners
  document.getElementById("refreshBtn").addEventListener("click", loadOrders);
  document
    .getElementById("searchInput")
    .addEventListener("input", filterOrders);
  document
    .getElementById("statusFilter")
    .addEventListener("change", filterOrders);

  // Pagination
  document
    .getElementById("prevPage")
    .addEventListener("click", () => changePage(-1));
  document
    .getElementById("nextPage")
    .addEventListener("click", () => changePage(1));
});

// Load orders from API
async function loadOrders() {
  try {
    showLoading(true);

    const response = await fetch("/.netlify/functions/get-orders", {
      method: "GET",
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.success) {
      allOrders = data.orders || [];
      console.log(`📊 Loaded ${allOrders.length} orders`);
      displayOrders();
      updateStats();
    } else {
      throw new Error(data.message || "Failed to load orders");
    }
  } catch (error) {
    console.error("Error loading orders:", error);
    showError(`Failed to load orders: ${error.message}`);
  } finally {
    showLoading(false);
  }
}

// Display orders in table
function displayOrders() {
  const tbody = document.getElementById("ordersTable");
  const filteredOrders = getFilteredOrders();
  const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);

  // Ensure current page is valid
  if (currentPage > totalPages && totalPages > 0) {
    currentPage = totalPages;
  } else if (currentPage < 1) {
    currentPage = 1;
  }

  // Get orders for current page
  const startIndex = (currentPage - 1) * ordersPerPage;
  const endIndex = startIndex + ordersPerPage;
  const pageOrders = filteredOrders.slice(startIndex, endIndex);

  if (pageOrders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="empty-state">
          <i class="fas fa-shopping-cart fa-2x"></i>
          <h3>No orders found</h3>
          <p>${allOrders.length === 0 ? "No orders have been placed yet." : "No orders match your search/filter."}</p>
        </td>
      </tr>`;
  } else {
    tbody.innerHTML = pageOrders
      .map(
        (order) => `
      <tr>
        <td><strong>${order.order_id}</strong></td>
        <td>${formatDate(order.order_date)}</td>
        <td>
          <div><strong>${order.customer_name}</strong></div>
          <small>${order.customer_email}</small>
        </td>
        <td>${order.customer_phone}</td>
        <td>${truncateText(order.customer_location, 30)}</td>
        <td>GHc ${order.total_amount.toFixed(2)}</td>
        <td>
          <span class="status-badge status-${order.status}">
            <i class="fas fa-circle"></i> ${order.status}
          </span>
          <select class="status-select" data-order-id="${order.order_id}" 
                  onchange="updateOrderStatus('${order.order_id}', this.value)">
            <option value="pending" ${order.status === "pending" ? "selected" : ""}>Pending</option>
            <option value="confirmed" ${order.status === "confirmed" ? "selected" : ""}>Confirmed</option>
            <option value="processing" ${order.status === "processing" ? "selected" : ""}>Processing</option>
            <option value="shipped" ${order.status === "shipped" ? "selected" : ""}>Shipped</option>
            <option value="delivered" ${order.status === "delivered" ? "selected" : ""}>Delivered</option>
            <option value="cancelled" ${order.status === "cancelled" ? "selected" : ""}>Cancelled</option>
          </select>
        </td>
        <td>
          <div class="action-buttons">
            <button class="btn-view" onclick="viewOrderDetails('${order.order_id}')" 
                    title="View Details">
              <i class="fas fa-eye"></i>
            </button>
            <button class="btn-delete" onclick="deleteOrder('${order.order_id}')" 
                    title="Delete Order">
              <i class="fas fa-trash"></i>
            </button>
            <button class="btn-print" onclick="printOrder('${order.order_id}')" 
                    title="Print Order">
              <i class="fas fa-print"></i>
            </button>
          </div>
        </td>
      </tr>
    `,
      )
      .join("");
  }

  // Update pagination
  updatePagination(filteredOrders.length, totalPages);
}

// Get filtered orders based on search and status filter
function getFilteredOrders() {
  const searchTerm = document.getElementById("searchInput").value.toLowerCase();
  const statusFilter = document.getElementById("statusFilter").value;

  return allOrders.filter((order) => {
    const matchesSearch =
      order.order_id.toLowerCase().includes(searchTerm) ||
      order.customer_name.toLowerCase().includes(searchTerm) ||
      order.customer_email.toLowerCase().includes(searchTerm) ||
      order.customer_phone.toLowerCase().includes(searchTerm);

    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });
}

// Filter orders
function filterOrders() {
  currentPage = 1;
  displayOrders();
}

// Change page
function changePage(direction) {
  const filteredOrders = getFilteredOrders();
  const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);

  currentPage += direction;

  if (currentPage < 1) currentPage = 1;
  if (currentPage > totalPages) currentPage = totalPages;

  displayOrders();
}

// Update pagination display
function updatePagination(totalOrders, totalPages) {
  document.getElementById("pageInfo").textContent =
    `Page ${currentPage} of ${totalPages || 1} (${totalOrders} orders)`;

  document.getElementById("prevPage").disabled = currentPage === 1;
  document.getElementById("nextPage").disabled =
    currentPage === totalPages || totalPages === 0;
}

// Update order status
async function updateOrderStatus(orderId, newStatus) {
  if (!confirm(`Change order ${orderId} status to "${newStatus}"?`)) {
    return;
  }

  try {
    const response = await fetch("/.netlify/functions/update-order-status", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        orderId: orderId,
        newStatus: newStatus,
      }),
    });

    const data = await response.json();

    if (data.success) {
      showNotification(`Order status updated to "${newStatus}"`, "success");
      loadOrders(); // Reload orders
    } else {
      throw new Error(data.message);
    }
  } catch (error) {
    console.error("Error updating status:", error);
    showNotification(`Failed to update status: ${error.message}`, "error");
  }
}

// Delete order
async function deleteOrder(orderId) {
  if (
    !confirm(
      `Are you sure you want to delete order ${orderId}? This cannot be undone.`,
    )
  ) {
    return;
  }

  try {
    const response = await fetch("/.netlify/functions/delete-order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        orderId: orderId,
      }),
    });

    const data = await response.json();

    if (data.success) {
      showNotification(`Order ${orderId} deleted successfully`, "success");
      loadOrders(); // Reload orders
    } else {
      throw new Error(data.message);
    }
  } catch (error) {
    console.error("Error deleting order:", error);
    showNotification(`Failed to delete order: ${error.message}`, "error");
  }
}

// View order details
function viewOrderDetails(orderId) {
  const order = allOrders.find((o) => o.order_id === orderId);

  if (!order) {
    showNotification("Order not found", "error");
    return;
  }

  // Create modal with order details
  const modalHTML = `
    <div class="modal-overlay" id="orderModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>Order Details: ${order.order_id}</h3>
          <button class="modal-close" onclick="closeModal()">&times;</button>
        </div>
        <div class="modal-body">
          <div class="order-details-grid">
            <div class="detail-section">
              <h4><i class="fas fa-user"></i> Customer Information</h4>
              <p><strong>Name:</strong> ${order.customer_name}</p>
              <p><strong>Email:</strong> ${order.customer_email}</p>
              <p><strong>Phone:</strong> ${order.customer_phone}</p>
            </div>
            
            <div class="detail-section">
              <h4><i class="fas fa-map-marker-alt"></i> Delivery Address</h4>
              <p>${order.customer_location.replace(/\n/g, "<br>")}</p>
            </div>
            
            <div class="detail-section">
              <h4><i class="fas fa-info-circle"></i> Order Information</h4>
              <p><strong>Order Date:</strong> ${formatDate(order.order_date)}</p>
              <p><strong>Status:</strong> <span class="status-badge status-${order.status}">${order.status}</span></p>
              <p><strong>Total Amount:</strong> GHc ${order.total_amount.toFixed(2)}</p>
            </div>
            
            ${
              order.special_instructions
                ? `
            <div class="detail-section">
              <h4><i class="fas fa-comment"></i> Special Instructions</h4>
              <p>${order.special_instructions}</p>
            </div>`
                : ""
            }
          </div>
          
          <div class="order-items">
            <h4><i class="fas fa-shopping-bag"></i> Order Items</h4>
            <table class="items-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Price</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                ${order.items
                  .map(
                    (item) => `
                  <tr>
                    <td>${item.productName || item.product}</td>
                    <td>${item.quantity}</td>
                    <td>GHc ${item.price.toFixed(2)}</td>
                    <td>GHc ${item.subtotal.toFixed(2)}</td>
                  </tr>
                `,
                  )
                  .join("")}
              </tbody>
              <tfoot>
                <tr>
                  <td colspan="3" style="text-align: right;"><strong>Total:</strong></td>
                  <td><strong>GHc ${order.total_amount.toFixed(2)}</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn" onclick="printOrder('${order.order_id}')">
            <i class="fas fa-print"></i> Print Order
          </button>
          <button class="btn btn-secondary" onclick="closeModal()">
            Close
          </button>
        </div>
      </div>
    </div>
  `;

  // Add modal to page
  document.body.insertAdjacentHTML("beforeend", modalHTML);
}

// Close modal
function closeModal() {
  const modal = document.getElementById("orderModal");
  if (modal) modal.remove();
}

// Print order
function printOrder(orderId) {
  const order = allOrders.find((o) => o.order_id === orderId);

  if (!order) {
    showNotification("Order not found", "error");
    return;
  }

  const printWindow = window.open("", "_blank");
  printWindow.document.write(`
    <html>
      <head>
        <title>Order ${order.order_id} - Naa-Wuni Vela</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #D4AF37; padding-bottom: 10px; margin-bottom: 20px; }
          .section { margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin: 10px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f5f5f5; }
          .total { font-weight: bold; font-size: 1.2em; }
          .footer { margin-top: 30px; text-align: center; color: #666; font-size: 0.9em; }
        </style>
      </head>
      <body>
        <div class="header">
          <h2>Naa-Wuni Vela</h2>
          <h3>Order Invoice: ${order.order_id}</h3>
          <p>Date: ${formatDate(order.order_date)} | Status: ${order.status}</p>
        </div>
        
        <div class="section">
          <h4>Customer Information</h4>
          <p><strong>Name:</strong> ${order.customer_name}</p>
          <p><strong>Email:</strong> ${order.customer_email}</p>
          <p><strong>Phone:</strong> ${order.customer_phone}</p>
          <p><strong>Address:</strong> ${order.customer_location}</p>
        </div>
        
        <div class="section">
          <h4>Order Items</h4>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Quantity</th>
                <th>Price</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              ${order.items
                .map(
                  (item) => `
                <tr>
                  <td>${item.productName || item.product}</td>
                  <td>${item.quantity}</td>
                  <td>GHc ${item.price.toFixed(2)}</td>
                  <td>GHc ${item.subtotal.toFixed(2)}</td>
                </tr>
              `,
                )
                .join("")}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="3" style="text-align: right;"><strong>Total Amount:</strong></td>
                <td class="total">GHc ${order.total_amount.toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        
        ${
          order.special_instructions
            ? `
        <div class="section">
          <h4>Special Instructions</h4>
          <p>${order.special_instructions}</p>
        </div>`
            : ""
        }
        
        <div class="footer">
          <p>Printed on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}</p>
          <p>Naa-Wuni Vela &copy; ${new Date().getFullYear()}</p>
        </div>
      </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.print();
}

// Update statistics
function updateStats() {
  const stats = {
    total: allOrders.length,
    pending: allOrders.filter((o) => o.status === "pending").length,
    confirmed: allOrders.filter((o) => o.status === "confirmed").length,
    processing: allOrders.filter((o) => o.status === "processing").length,
    shipped: allOrders.filter((o) => o.status === "shipped").length,
    delivered: allOrders.filter((o) => o.status === "delivered").length,
    cancelled: allOrders.filter((o) => o.status === "cancelled").length,
    totalRevenue: allOrders.reduce((sum, order) => sum + order.total_amount, 0),
  };

  document.getElementById("totalOrders").textContent = stats.total;
  document.getElementById("pendingOrders").textContent = stats.pending;
  document.getElementById("totalRevenue").textContent =
    `GHc ${stats.totalRevenue.toFixed(2)}`;
}

// Helper functions
function formatDate(dateString) {
  const date = new Date(dateString);
  return (
    date.toLocaleDateString() +
    " " +
    date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
}

function truncateText(text, maxLength) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + "...";
}

function showLoading(show) {
  const loading = document.getElementById("loading");
  const table = document.getElementById("ordersTable");

  if (show) {
    loading.style.display = "block";
    if (table)
      table.innerHTML =
        '<tr><td colspan="8" class="loading">Loading orders...</td></tr>';
  } else {
    loading.style.display = "none";
  }
}

function showError(message) {
  const tbody = document.getElementById("ordersTable");
  if (tbody) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="error-state">
          <i class="fas fa-exclamation-triangle fa-2x"></i>
          <h3>Error Loading Orders</h3>
          <p>${message}</p>
          <button class="btn-retry" onclick="loadOrders()">
            <i class="fas fa-redo"></i> Try Again
          </button>
        </td>
      </tr>`;
  }
}

function showNotification(message, type = "info") {
  // Remove existing notification
  const existing = document.querySelector(".notification");
  if (existing) existing.remove();

  // Create new notification
  const notification = document.createElement("div");
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <i class="fas fa-${type === "success" ? "check-circle" : type === "error" ? "exclamation-circle" : "info-circle"}"></i>
      <span>${message}</span>
    </div>
    <button class="notification-close" onclick="this.parentElement.remove()">&times;</button>
  `;

  document.body.appendChild(notification);

  // Auto-remove after 5 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 5000);
}
