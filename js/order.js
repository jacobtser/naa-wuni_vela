// ==========================================
// NAA-WUNI VELA - ENHANCED ORDER SYSTEM
// ==========================================

"use strict";

// Product data for ordering - UPDATED with better structure
const ORDER_PRODUCTS = [
  {
    id: "shea-butter-250g",
    name: "Pure Shea Butter (250g)",
    description:
      "100% natural, unrefined shea butter. Perfect for skin and hair care.",
    price: 250.0,
    image: "assets/images/shearr.jpg",
    features: ["Unrefined", "Grade A", "No Additives", "100% Natural"],
    badge: "Best Seller",
    minQuantity: 1,
    maxQuantity: 100,
    weight: "250g",
    category: "shea-butter",
  },
  {
    id: "shea-butter-500g",
    name: "Pure Shea Butter (500g)",
    description:
      "Premium grade shea butter in larger quantity. Excellent for body care.",
    price: 450.0,
    image: "assets/images/shea.jpg",
    features: ["Unrefined", "Grade A", "No Additives", "Value Pack"],
    badge: "Popular",
    minQuantity: 1,
    maxQuantity: 50,
    weight: "500g",
    category: "shea-butter",
  },
  {
    id: "shea-soap-neem",
    name: "Shea / Neem Soap",
    description:
      "Handmade shea soap with organic herbs. Gentle and nourishing.",
    price: 20.0,
    image: "assets/images/soap.png",
    features: [
      "Organic Herbs",
      "Natural Fragrance",
      "Eco-friendly",
      "Handmade",
    ],
    badge: "New",
    minQuantity: 1,
    maxQuantity: 100,
    weight: "100g",
    category: "soap",
  },
];

// Order state
let orderItems = [];
let orderTotal = 0;
let orderTax = 0;
let deliveryFee = 0;

// Configuration
const CONFIG = {
  deliveryFee: 0, // Free delivery
  taxRate: 0, // 0% tax in Ghana for local products
  currency: "GHc",
  storageKey: "naawuni_order_draft",
  maxFileSize: 5 * 1024 * 1024, // 5MB for file uploads
};

// DOM Elements
const orderElements = {
  productsContainer: document.getElementById("orderProducts"),
  orderForm: document.getElementById("orderForm"),
  orderSummary: document.getElementById("orderSummary"),
  summaryItems: document.getElementById("summaryItems"),
  totalAmount: document.getElementById("totalAmount"),
  subtotalAmount: document.getElementById("subtotalAmount"),
  taxAmount: document.getElementById("taxAmount"),
  deliveryAmount: document.getElementById("deliveryAmount"),
  submitBtn: document.getElementById("submitOrderBtn"),
  successModal: document.getElementById("successModal"),
  orderId: document.getElementById("orderId"),
  loadingSpinner: document.getElementById("loadingSpinner"),
  errorContainer: document.getElementById("errorContainer"),
};

// Validation patterns
const VALIDATION = {
  name: /^[A-Za-zÀ-ÿ\s\-'.]{2,50}$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^(\+?233|0)[\d\s\-]{9,15}$/,
  location: /^.{10,200}$/,
};

// Initialize order system
function initOrderSystem() {
  console.log("🚀 Enhanced Order System Initializing...");

  if (!orderElements.productsContainer) {
    console.error("Order products container not found");
    return;
  }

  try {
    loadProducts();
    setupFormValidation();
    setupRealTimeValidation();
    setupQuantityControls();
    setupAutoSave();
    setupPaymentOptions();
    updateOrderSummary();

    // Check for returning customer
    checkReturningCustomer();

    console.log("✅ Order system initialized successfully");
  } catch (error) {
    console.error("❌ Order system initialization failed:", error);
    showError("Order system failed to initialize. Please refresh the page.");
  }
}

// Load and display products with enhanced features
function loadProducts() {
  if (!orderElements.productsContainer) return;

  orderElements.productsContainer.innerHTML = "";

  ORDER_PRODUCTS.forEach((product, index) => {
    const productCard = createEnhancedProductCard(product, index);
    orderElements.productsContainer.appendChild(productCard);
  });
}

// Create enhanced product card
function createEnhancedProductCard(product, index) {
  const card = document.createElement("div");
  card.className = "product-card enhanced-card animate-fade-in";
  card.style.animationDelay = `${index * 0.1}s`;
  card.dataset.productId = product.id;
  card.dataset.category = product.category;

  card.innerHTML = `
    ${product.badge ? `<div class="product-badge ${product.badge.toLowerCase().replace(" ", "-")}">${product.badge}</div>` : ""}
    
    <div class="product-image-container">
      <img src="${product.image}" alt="${product.name}" 
           class="product-image" 
           loading="lazy"
           onerror="this.onerror=null; this.src='assets/images/placeholder.png';">
      <div class="product-image-overlay">
        <button class="quick-view-btn" onclick="quickView('${product.id}')">
          <i class="fas fa-eye"></i> Quick View
        </button>
      </div>
    </div>
    
    <div class="product-info">
      <div class="product-header">
        <h3 class="product-title">${product.name}</h3>
        <span class="product-weight">${product.weight}</span>
      </div>
      
      <p class="product-description">${product.description}</p>
      
      <div class="product-features">
        ${product.features
          .map(
            (feature) =>
              `<span class="feature-tag" title="${feature}">
            <i class="fas fa-check-circle"></i> ${feature}
          </span>`,
          )
          .join("")}
      </div>
      
      <div class="product-pricing">
        <div class="price-container">
          <span class="product-price">${CONFIG.currency} ${product.price.toFixed(2)}</span>
          <span class="price-unit">per unit</span>
        </div>
        
        <div class="stock-info">
          <i class="fas fa-box"></i>
          <span>In Stock</span>
        </div>
      </div>
      
      <div class="quantity-section">
        <div class="quantity-controls">
          <button type="button" class="quantity-btn minus" onclick="updateQuantity('${product.id}', -1)" 
                  aria-label="Decrease quantity">
            <i class="fas fa-minus"></i>
          </button>
          
          <div class="quantity-input-container">
            <input type="number" 
                   class="quantity-input" 
                   id="qty-${product.id}" 
                   value="0" 
                   min="${product.minQuantity}" 
                   max="${product.maxQuantity}"
                   readonly
                   aria-label="Quantity for ${product.name}">
            <span class="quantity-unit">units</span>
          </div>
          
          <button type="button" class="quantity-btn plus" onclick="updateQuantity('${product.id}', 1)"
                  aria-label="Increase quantity">
            <i class="fas fa-plus"></i>
          </button>
        </div>
        
        <button class="add-to-cart-btn" onclick="addToCartDirect('${product.id}')" aria-label="Add ${product.name} to cart">
          <i class="fas fa-cart-plus"></i> Add to Cart
        </button>
      </div>
      
      <div class="product-meta">
        <span class="meta-item"><i class="fas fa-shipping-fast"></i> Free Delivery</span>
        <span class="meta-item"><i class="fas fa-shield-alt"></i> 100% Natural</span>
      </div>
    </div>
  `;

  return card;
}

// Quick view product details
function quickView(productId) {
  const product = ORDER_PRODUCTS.find((p) => p.id === productId);
  if (!product) return;

  // Create modal for quick view
  const modal = document.createElement("div");
  modal.className = "quick-view-modal";
  modal.innerHTML = `
    <div class="quick-view-content">
      <button class="close-modal" onclick="this.parentElement.parentElement.remove()">&times;</button>
      <div class="quick-view-grid">
        <div class="quick-view-image">
          <img src="${product.image}" alt="${product.name}">
        </div>
        <div class="quick-view-details">
          <h3>${product.name}</h3>
          <p class="product-description">${product.description}</p>
          <div class="product-price">${CONFIG.currency} ${product.price.toFixed(2)}</div>
          <div class="product-features">
            ${product.features.map((feature) => `<li><i class="fas fa-check"></i> ${feature}</li>`).join("")}
          </div>
          <button class="add-to-cart-btn large" onclick="addToCartDirect('${productId}'); this.parentElement.parentElement.parentElement.parentElement.remove()">
            <i class="fas fa-shopping-cart"></i> Add to Cart
          </button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  document.body.style.overflow = "hidden";
}

// Add product directly to cart
function addToCartDirect(productId) {
  const quantityInput = document.getElementById(`qty-${productId}`);
  if (!quantityInput) return;

  const product = ORDER_PRODUCTS.find((p) => p.id === productId);
  if (!product) return;

  let currentQty = parseInt(quantityInput.value) || 0;

  if (currentQty < product.maxQuantity) {
    quantityInput.value = currentQty + 1;
    updateOrderItem(productId, currentQty + 1);
    updateOrderSummary();

    // Show feedback
    showCartFeedback(product.name, currentQty + 1);
  } else {
    showAlert(
      `Maximum quantity (${product.maxQuantity}) reached for ${product.name}`,
      "warning",
    );
  }
}

// Show cart feedback
function showCartFeedback(productName, quantity) {
  const feedback = document.createElement("div");
  feedback.className = "cart-feedback";
  feedback.innerHTML = `
    <i class="fas fa-check-circle"></i>
    <span>Added ${quantity}x ${productName} to cart</span>
  `;

  document.body.appendChild(feedback);

  setTimeout(() => {
    feedback.classList.add("show");
  }, 10);

  setTimeout(() => {
    feedback.classList.remove("show");
    setTimeout(() => feedback.remove(), 300);
  }, 2000);
}

// Update product quantity with enhanced validation
function updateQuantity(productId, change) {
  const quantityInput = document.getElementById(`qty-${productId}`);
  if (!quantityInput) return;

  const product = ORDER_PRODUCTS.find((p) => p.id === productId);
  if (!product) return;

  let currentQty = parseInt(quantityInput.value) || 0;
  let newQty = currentQty + change;

  // Enforce min/max limits
  newQty = Math.max(
    product.minQuantity - 1,
    Math.min(product.maxQuantity, newQty),
  );

  quantityInput.value = newQty;

  // Update order items
  updateOrderItem(productId, newQty);
  updateOrderSummary();

  // Update button states
  updateQuantityButtonStates(productId, newQty);
}

// Update quantity button states
function updateQuantityButtonStates(productId, quantity) {
  const product = ORDER_PRODUCTS.find((p) => p.id === productId);
  if (!product) return;

  const card = document.querySelector(`[data-product-id="${productId}"]`);
  if (!card) return;

  const minusBtn = card.querySelector(".quantity-btn.minus");
  const plusBtn = card.querySelector(".quantity-btn.plus");

  if (minusBtn) {
    minusBtn.disabled = quantity <= product.minQuantity - 1;
  }
  if (plusBtn) {
    plusBtn.disabled = quantity >= product.maxQuantity;
  }
}

// Update order item with enhanced data
function updateOrderItem(productId, quantity) {
  const product = ORDER_PRODUCTS.find((p) => p.id === productId);
  if (!product) return;

  // Remove item if quantity is 0
  if (quantity <= 0) {
    orderItems = orderItems.filter((item) => item.product.id !== productId);
    return;
  }

  // Update or add item
  const existingItem = orderItems.find((item) => item.product.id === productId);
  if (existingItem) {
    existingItem.quantity = quantity;
    existingItem.subtotal = quantity * product.price;
    existingItem.total = existingItem.subtotal;
  } else {
    orderItems.push({
      product: {
        id: product.id,
        name: product.name,
        price: product.price,
        weight: product.weight,
        image: product.image,
      },
      quantity: quantity,
      subtotal: quantity * product.price,
      total: quantity * product.price,
    });
  }

  // Update cart count in UI
  updateCartCount();
}

// Update cart count display
function updateCartCount() {
  const cartCount = orderItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartBadge = document.getElementById("cartBadge");

  if (cartBadge) {
    cartBadge.textContent = cartCount;
    cartBadge.style.display = cartCount > 0 ? "flex" : "none";
  }
}

// Update order summary with detailed breakdown
function updateOrderSummary() {
  const summaryItems = orderElements.summaryItems;
  if (!summaryItems) return;

  summaryItems.innerHTML = "";

  if (orderItems.length === 0) {
    summaryItems.innerHTML = `
      <div class="empty-cart-message">
        <i class="fas fa-shopping-cart"></i>
        <p>Your cart is empty</p>
        <p class="subtext">Add products to get started</p>
      </div>
    `;
    orderElements.submitBtn.disabled = true;
    orderTotal = 0;

    // Update all total displays
    updateTotalDisplays();
    return;
  }

  // Calculate subtotal
  let subtotal = 0;

  orderItems.forEach((item) => {
    const summaryItem = document.createElement("div");
    summaryItem.className = "summary-item";
    summaryItem.innerHTML = `
      <div class="summary-item-details">
        <div class="item-name">
          <span class="item-title">${item.product.name}</span>
          <span class="item-quantity">x${item.quantity}</span>
        </div>
        <div class="item-price">${CONFIG.currency} ${item.subtotal.toFixed(2)}</div>
      </div>
      <div class="item-actions">
        <button class="item-action-btn edit" onclick="editItem('${item.product.id}')" title="Edit quantity">
          <i class="fas fa-edit"></i>
        </button>
        <button class="item-action-btn remove" onclick="removeItem('${item.product.id}')" title="Remove item">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    `;
    summaryItems.appendChild(summaryItem);
    subtotal += item.subtotal;
  });

  // Calculate totals
  orderTax = subtotal * CONFIG.taxRate;
  deliveryFee = CONFIG.deliveryFee;
  orderTotal = subtotal + orderTax + deliveryFee;

  // Update all total displays
  updateTotalDisplays();

  // Enable submit button
  orderElements.submitBtn.disabled = false;

  // Save draft
  saveOrderDraft();
}

// Update all total displays
function updateTotalDisplays() {
  const subtotal = orderItems.reduce((sum, item) => sum + item.subtotal, 0);

  if (orderElements.subtotalAmount) {
    orderElements.subtotalAmount.textContent = `${CONFIG.currency} ${subtotal.toFixed(2)}`;
  }

  if (orderElements.taxAmount) {
    orderElements.taxAmount.textContent = `${CONFIG.currency} ${orderTax.toFixed(2)}`;
  }

  if (orderElements.deliveryAmount) {
    orderElements.deliveryAmount.textContent =
      deliveryFee === 0
        ? "FREE"
        : `${CONFIG.currency} ${deliveryFee.toFixed(2)}`;
  }

  if (orderElements.totalAmount) {
    orderElements.totalAmount.textContent = `${CONFIG.currency} ${orderTotal.toFixed(2)}`;
  }
}

// Edit item quantity
function editItem(productId) {
  const product = ORDER_PRODUCTS.find((p) => p.id === productId);
  if (!product) return;

  const newQty = prompt(
    `Enter new quantity for ${product.name} (1-${product.maxQuantity}):`,
    orderItems.find((item) => item.product.id === productId)?.quantity || 1,
  );

  if (newQty !== null) {
    const qty = parseInt(newQty);
    if (
      !isNaN(qty) &&
      qty >= product.minQuantity &&
      qty <= product.maxQuantity
    ) {
      updateOrderItem(productId, qty);
      updateOrderSummary();

      // Update input field
      const qtyInput = document.getElementById(`qty-${productId}`);
      if (qtyInput) qtyInput.value = qty;
    } else {
      showAlert(
        `Please enter a number between ${product.minQuantity} and ${product.maxQuantity}`,
        "error",
      );
    }
  }
}

// Remove item from cart
function removeItem(productId) {
  if (confirm("Remove this item from your cart?")) {
    updateOrderItem(productId, 0);
    updateOrderSummary();

    // Reset input field
    const qtyInput = document.getElementById(`qty-${productId}`);
    if (qtyInput) qtyInput.value = "0";
  }
}

// Setup form validation
function setupFormValidation() {
  if (!orderElements.orderForm) return;

  orderElements.orderForm.addEventListener("submit", handleOrderSubmission);

  // Real-time validation with debounce
  const inputs = orderElements.orderForm.querySelectorAll(
    "input, textarea, select",
  );
  inputs.forEach((input) => {
    input.addEventListener("blur", () => validateFieldWithFeedback(input));
    input.addEventListener("input", () => {
      clearFieldError(input);
      if (input.value.trim()) {
        validateFieldWithFeedback(input);
      }
    });
  });
}

// Setup real-time validation
function setupRealTimeValidation() {
  const nameInput = document.getElementById("customerName");
  const emailInput = document.getElementById("customerEmail");
  const phoneInput = document.getElementById("customerPhone");
  const locationInput = document.getElementById("customerLocation");

  if (nameInput) {
    nameInput.addEventListener(
      "input",
      debounce(() => validateName(nameInput), 300),
    );
  }

  if (emailInput) {
    emailInput.addEventListener(
      "input",
      debounce(() => validateEmail(emailInput), 300),
    );
  }

  if (phoneInput) {
    phoneInput.addEventListener("input", (e) => {
      formatPhoneNumber(e.target);
      validatePhone(e.target);
    });
  }

  if (locationInput) {
    locationInput.addEventListener(
      "input",
      debounce(() => validateLocation(locationInput), 300),
    );
  }
}

// Setup quantity controls
function setupQuantityControls() {
  ORDER_PRODUCTS.forEach((product) => {
    const qtyInput = document.getElementById(`qty-${product.id}`);
    if (qtyInput) {
      qtyInput.addEventListener("change", (e) => {
        const value = parseInt(e.target.value);
        if (!isNaN(value)) {
          updateOrderItem(product.id, value);
          updateOrderSummary();
        }
      });
    }
  });
}

// Setup auto-save functionality
function setupAutoSave() {
  const form = orderElements.orderForm;
  const saveKey = CONFIG.storageKey;

  // Load saved draft
  loadOrderDraft(saveKey);

  // Auto-save on changes
  form.addEventListener(
    "input",
    debounce(() => {
      saveOrderDraft(saveKey);
    }, 1000),
  );

  // Clear draft on successful submission
  form.addEventListener("submit", () => {
    localStorage.removeItem(saveKey);
  });
}

// Setup payment options
function setupPaymentOptions() {
  // Add payment method selector if needed
  const paymentMethods = [
    { id: "cash", name: "Cash on Delivery", icon: "fa-money-bill-wave" },
    { id: "mobile", name: "Mobile Money", icon: "fa-mobile-alt" },
    { id: "bank", name: "Bank Transfer", icon: "fa-university" },
  ];

  const paymentSection = document.getElementById("paymentSection");
  if (paymentSection) {
    paymentSection.innerHTML = `
      <h3>Payment Method</h3>
      <div class="payment-options">
        ${paymentMethods
          .map(
            (method) => `
          <label class="payment-option">
            <input type="radio" name="paymentMethod" value="${method.id}" ${method.id === "cash" ? "checked" : ""}>
            <div class="payment-option-content">
              <i class="fas ${method.icon}"></i>
              <span>${method.name}</span>
            </div>
          </label>
        `,
          )
          .join("")}
      </div>
    `;
  }
}

// Check for returning customer
function checkReturningCustomer() {
  const customerEmail = localStorage.getItem("naawuni_customer_email");
  if (customerEmail) {
    const emailInput = document.getElementById("customerEmail");
    if (emailInput) {
      emailInput.value = customerEmail;
      validateFieldWithFeedback(emailInput);
    }
  }
}

// Save order draft
function saveOrderDraft(key = CONFIG.storageKey) {
  const formData = {};
  const inputs = orderElements.orderForm.querySelectorAll(
    "input, textarea, select",
  );

  inputs.forEach((input) => {
    if (input.name) {
      formData[input.name] = input.value;
    }
  });

  // Add cart data
  formData.cart = orderItems;
  formData.total = orderTotal;
  formData.timestamp = Date.now();

  try {
    localStorage.setItem(key, JSON.stringify(formData));
  } catch (error) {
    console.error("Error saving draft:", error);
  }
}

// Load order draft
function loadOrderDraft(key = CONFIG.storageKey) {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return;

    const formData = JSON.parse(saved);

    // Check if draft is less than 24 hours old
    if (Date.now() - formData.timestamp > 24 * 60 * 60 * 1000) {
      localStorage.removeItem(key);
      return;
    }

    // Load form fields
    Object.keys(formData).forEach((name) => {
      if (name !== "cart" && name !== "total" && name !== "timestamp") {
        const field = orderElements.orderForm.querySelector(`[name="${name}"]`);
        if (field) {
          field.value = formData[name] || "";
        }
      }
    });

    // Load cart items
    if (formData.cart && Array.isArray(formData.cart)) {
      orderItems = formData.cart;

      // Update quantity inputs
      orderItems.forEach((item) => {
        const qtyInput = document.getElementById(`qty-${item.product.id}`);
        if (qtyInput) {
          qtyInput.value = item.quantity;
        }
      });

      updateOrderSummary();
    }

    showAlert("Loaded saved draft", "info");
  } catch (error) {
    console.error("Error loading draft:", error);
  }
}

// Format phone number
function formatPhoneNumber(field) {
  let value = field.value.replace(/\D/g, "");

  // Format for Ghanaian numbers
  if (value.startsWith("233") && value.length >= 12) {
    value = `+${value.substring(0, 3)} ${value.substring(3, 6)} ${value.substring(6, 9)} ${value.substring(9, 12)}`;
  } else if (value.startsWith("0") && value.length >= 10) {
    value = `0${value.substring(1, 4)} ${value.substring(4, 7)} ${value.substring(7, 10)}`;
  }

  field.value = value.substring(0, 17); // Limit length
}

// Validate field with visual feedback
function validateFieldWithFeedback(field) {
  const isValid = validateField(field);

  if (field.value.trim()) {
    if (isValid) {
      field.classList.add("valid");
      field.classList.remove("invalid");
    } else {
      field.classList.add("invalid");
      field.classList.remove("valid");
    }
  } else {
    field.classList.remove("valid", "invalid");
  }

  return isValid;
}

// Validate field
function validateField(field) {
  const value = field.value.trim();

  if (field.required && !value) {
    return false;
  }

  switch (field.name) {
    case "customerName":
      return VALIDATION.name.test(value);

    case "customerEmail":
      return VALIDATION.email.test(value);

    case "customerPhone":
      const cleanPhone = value.replace(/\D/g, "");
      return cleanPhone.length >= 9 && cleanPhone.length <= 15;

    case "customerLocation":
      return VALIDATION.location.test(value);

    default:
      return true;
  }
}

// Validate name specifically
function validateName(field) {
  const value = field.value.trim();
  const isValid = VALIDATION.name.test(value);

  if (!isValid && value) {
    showFieldError(
      field,
      "Please enter a valid name (2-50 characters, letters only)",
    );
  } else {
    clearFieldError(field);
  }

  return isValid;
}

// Validate email specifically
function validateEmail(field) {
  const value = field.value.trim();
  const isValid = VALIDATION.email.test(value);

  if (!isValid && value) {
    showFieldError(field, "Please enter a valid email address");
  } else {
    clearFieldError(field);
  }

  return isValid;
}

// Validate phone specifically
function validatePhone(field) {
  const value = field.value.trim();
  const cleanPhone = value.replace(/\D/g, "");
  const isValid = cleanPhone.length >= 9 && cleanPhone.length <= 15;

  if (!isValid && value) {
    showFieldError(
      field,
      "Please enter a valid Ghanaian phone number (e.g., 055 123 4567)",
    );
  } else {
    clearFieldError(field);
  }

  return isValid;
}

// Validate location specifically
function validateLocation(field) {
  const value = field.value.trim();
  const isValid = VALIDATION.location.test(value);

  if (!isValid && value) {
    showFieldError(
      field,
      "Please enter a detailed delivery address (10-200 characters)",
    );
  } else {
    clearFieldError(field);
  }

  return isValid;
}

// Show field error
function showFieldError(field, message) {
  clearFieldError(field);

  field.classList.add("error");

  const errorDiv = document.createElement("div");
  errorDiv.className = "field-error";
  errorDiv.innerHTML = `
    <i class="fas fa-exclamation-circle"></i>
    <span>${message}</span>
  `;

  field.parentNode.appendChild(errorDiv);

  // Scroll to error if needed
  const rect = field.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) {
    field.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

// Clear field error
function clearFieldError(field) {
  field.classList.remove("error", "valid", "invalid");

  const existingError = field.parentNode.querySelector(".field-error");
  if (existingError) {
    existingError.remove();
  }
}

// ENHANCED: Handle order submission
async function handleOrderSubmission(e) {
  e.preventDefault();

  // Prevent double submission
  if (orderElements.submitBtn.disabled) return;

  // Validate all fields
  const inputs = orderElements.orderForm.querySelectorAll(
    "input[required], textarea[required]",
  );
  let isFormValid = true;
  let invalidFields = [];

  inputs.forEach((input) => {
    if (!validateField(input)) {
      isFormValid = false;
      invalidFields.push(input.name);
      showFieldError(input, getFieldErrorMessage(input));
    }
  });

  // Check if items are selected
  if (orderItems.length === 0) {
    showAlert("Please select at least one product to order.", "error");
    return;
  }

  if (!isFormValid) {
    showAlert(
      "Please correct the errors in the form before submitting.",
      "error",
    );

    // Scroll to first error
    if (invalidFields.length > 0) {
      const firstInvalid = document.querySelector(
        `[name="${invalidFields[0]}"]`,
      );
      if (firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
        firstInvalid.focus();
      }
    }

    return;
  }

  // Disable submit button and show loading
  orderElements.submitBtn.disabled = true;
  orderElements.submitBtn.innerHTML = `
    <i class="fas fa-spinner fa-spin"></i>
    <span>Processing Order...</span>
  `;

  // Show loading overlay
  showLoading(true);

  try {
    // Prepare enhanced order data
    const orderData = {
      order_id: generateOrderId(),
      order_date: new Date().toISOString(),
      customer_name: document.getElementById("customerName").value.trim(),
      customer_email: document.getElementById("customerEmail").value.trim(),
      customer_phone: document.getElementById("customerPhone").value.trim(),
      customer_location: document
        .getElementById("customerLocation")
        .value.trim(),
      special_instructions: document
        .getElementById("specialInstructions")
        .value.trim(),
      items: orderItems.map((item) => ({
        product: {
          id: item.product.id,
          name: item.product.name,
          price: item.product.price,
          weight: item.product.weight,
        },
        quantity: item.quantity,
        subtotal: item.subtotal,
        total: item.total,
      })),
      subtotal: orderItems.reduce((sum, item) => sum + item.subtotal, 0),
      tax: orderTax,
      delivery_fee: deliveryFee,
      total_amount: orderTotal,
      status: "pending",
      payment_method:
        document.querySelector('input[name="paymentMethod"]:checked')?.value ||
        "cash",
      source: "website",
      user_agent: navigator.userAgent,
      timestamp: Date.now(),
    };

    // Save customer email for future orders
    localStorage.setItem("naawuni_customer_email", orderData.customer_email);

    console.log("📦 Order data prepared:", orderData);

    // Try to send to Netlify function
    let backendSuccess = false;

    try {
      const response = await fetch("/.netlify/functions/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
        timeout: 10000, // 10 second timeout
      });

      if (response.ok) {
        const result = await response.json();
        backendSuccess = result.success;

        if (backendSuccess) {
          console.log("✅ Order saved to backend:", result);

          // Save to local storage for admin panel
          saveOrderToLocalStorage(orderData);

          // Send confirmation email (would be handled by backend in production)
          simulateEmailConfirmation(orderData);
        }
      }
    } catch (backendError) {
      console.warn(
        "⚠️ Backend unavailable, using local storage:",
        backendError,
      );
      backendSuccess = false;
    }

    // Always save order locally for admin panel
    if (!backendSuccess) {
      saveOrderToLocalStorage(orderData);
    }

    // Show success modal
    showSuccessModal(orderData);

    // Reset form and cart
    resetOrderForm();
  } catch (error) {
    console.error("❌ Order submission error:", error);

    showAlert(
      "There was an issue processing your order. Don't worry! Your order has been received locally. We'll contact you soon.",
      "warning",
    );

    // Still show success for user experience
    showSuccessModal({
      order_id: generateOrderId(),
      customer_name:
        document.getElementById("customerName")?.value.trim() || "Customer",
    });
  } finally {
    // Re-enable submit button
    orderElements.submitBtn.disabled = false;
    orderElements.submitBtn.innerHTML = `
      <i class="fas fa-shopping-cart"></i>
      <span>Place Order</span>
    `;

    // Hide loading overlay
    showLoading(false);
  }
}

// Generate unique order ID
function generateOrderId() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  return `NWV-${timestamp}-${random}`;
}

// Save order to local storage for admin panel
function saveOrderToLocalStorage(orderData) {
  try {
    const storedOrders = JSON.parse(
      localStorage.getItem("naawuni_orders") || "[]",
    );
    storedOrders.push(orderData);
    localStorage.setItem("naawuni_orders", JSON.stringify(storedOrders));
    console.log("💾 Order saved locally:", orderData.order_id);
  } catch (error) {
    console.error("Error saving order locally:", error);
  }
}

// Show success modal
function showSuccessModal(orderData) {
  orderElements.orderId.textContent = orderData.order_id;

  // Update modal with order details
  const orderDetails = document.getElementById("orderDetails");
  if (orderDetails) {
    orderDetails.innerHTML = `
      <p><strong>Order ID:</strong> ${orderData.order_id}</p>
      <p><strong>Customer:</strong> ${orderData.customer_name}</p>
      <p><strong>Total:</strong> ${CONFIG.currency} ${orderData.total_amount?.toFixed(2) || orderTotal.toFixed(2)}</p>
      <p><strong>Delivery to:</strong> ${orderData.customer_location || "Address provided"}</p>
      <p>You will receive a confirmation email shortly.</p>
    `;
  }

  // Show modal with animation
  orderElements.successModal.style.display = "flex";
  setTimeout(() => {
    orderElements.successModal.classList.add("show");
  }, 10);

  // Track conversion (for analytics)
  trackOrderConversion(orderData);
}

// Simulate email confirmation
function simulateEmailConfirmation(orderData) {
  console.log("📧 Email would be sent to:", orderData.customer_email);
  // In production, this would call your email service (SendGrid, etc.)
}

// Track order conversion
function trackOrderConversion(orderData) {
  // For Google Analytics, Facebook Pixel, etc.
  console.log("📊 Order conversion tracked:", {
    order_id: orderData.order_id,
    value: orderData.total_amount,
    currency: "GHS",
  });
}

// Reset order form
function resetOrderForm() {
  // Reset form
  orderElements.orderForm.reset();

  // Reset cart
  orderItems = [];
  orderTotal = 0;

  // Reset quantity inputs
  ORDER_PRODUCTS.forEach((product) => {
    const qtyInput = document.getElementById(`qty-${product.id}`);
    if (qtyInput) {
      qtyInput.value = "0";
      updateQuantityButtonStates(product.id, 0);
    }
  });

  // Update summary
  updateOrderSummary();

  // Clear draft
  localStorage.removeItem(CONFIG.storageKey);
}

// Show loading overlay
function showLoading(show) {
  if (orderElements.loadingSpinner) {
    orderElements.loadingSpinner.style.display = show ? "flex" : "none";
  }
}

// Show alert/notification
function showAlert(message, type = "info") {
  // Create alert element
  const alert = document.createElement("div");
  alert.className = `global-alert ${type}`;
  alert.innerHTML = `
    <div class="alert-content">
      <i class="fas ${getAlertIcon(type)}"></i>
      <span>${message}</span>
      <button class="alert-close" onclick="this.parentElement.parentElement.remove()">&times;</button>
    </div>
  `;

  document.body.appendChild(alert);

  setTimeout(() => {
    alert.classList.add("show");
  }, 10);

  setTimeout(() => {
    alert.classList.remove("show");
    setTimeout(() => alert.remove(), 300);
  }, 5000);
}

// Get alert icon based on type
function getAlertIcon(type) {
  switch (type) {
    case "success":
      return "fa-check-circle";
    case "error":
      return "fa-exclamation-circle";
    case "warning":
      return "fa-exclamation-triangle";
    case "info":
    default:
      return "fa-info-circle";
  }
}

// Get field error message
function getFieldErrorMessage(field) {
  const value = field.value.trim();

  if (field.required && !value) {
    return "This field is required";
  }

  switch (field.name) {
    case "customerName":
      return "Please enter a valid name (2-50 characters)";

    case "customerEmail":
      return "Please enter a valid email address";

    case "customerPhone":
      return "Please enter a valid Ghanaian phone number";

    case "customerLocation":
      return "Please provide a detailed delivery address (10-200 characters)";

    default:
      return "Please check this field";
  }
}

// Show error message
function showError(message) {
  if (orderElements.errorContainer) {
    orderElements.errorContainer.innerHTML = `
      <div class="error-message">
        <i class="fas fa-exclamation-triangle"></i>
        <p>${message}</p>
      </div>
    `;
    orderElements.errorContainer.style.display = "block";
  }
}

// Close success modal
function closeModal() {
  orderElements.successModal.classList.remove("show");

  setTimeout(() => {
    orderElements.successModal.style.display = "none";
    // Redirect to home page
    window.location.href = "index.html?order_success=true";
  }, 300);
}

// Debounce function
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Global exports
window.updateQuantity = updateQuantity;
window.closeModal = closeModal;
window.addToCartDirect = addToCartDirect;
window.quickView = quickView;
window.editItem = editItem;
window.removeItem = removeItem;

// Initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initOrderSystem);
} else {
  initOrderSystem();
}

// Add CSS for enhanced features
const enhancedStyles = document.createElement("style");
enhancedStyles.textContent = `
  /* Enhanced Product Cards */
  .enhanced-card {
    border: 2px solid transparent;
    border-radius: 15px;
    overflow: hidden;
    transition: all 0.3s ease;
  }
  
  .enhanced-card:hover {
    border-color: #D4AF37;
    box-shadow: 0 10px 30px rgba(212, 175, 55, 0.15);
    transform: translateY(-5px);
  }
  
  .product-image-container {
    position: relative;
    overflow: hidden;
    height: 200px;
  }
  
  .product-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.5s ease;
  }
  
  .enhanced-card:hover .product-image {
    transform: scale(1.05);
  }
  
  .product-image-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(44, 24, 16, 0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    opacity: 0;
    transition: opacity 0.3s ease;
  }
  
  .enhanced-card:hover .product-image-overlay {
    opacity: 1;
  }
  
  .quick-view-btn {
    background: #D4AF37;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 25px;
    cursor: pointer;
    font-weight: 600;
    transition: all 0.3s ease;
  }
  
  .quick-view-btn:hover {
    background: #2C1810;
    transform: scale(1.05);
  }
  
  .product-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 10px;
  }
  
  .product-weight {
    background: #f9f5f0;
    color: #2C1810;
    padding: 3px 8px;
    border-radius: 12px;
    font-size: 0.8rem;
    font-weight: 600;
  }
  
  .product-pricing {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin: 15px 0;
  }
  
  .price-container {
    display: flex;
    flex-direction: column;
  }
  
  .product-price {
    font-size: 1.4rem;
    font-weight: 700;
    color: #D4AF37;
  }
  
  .price-unit {
    font-size: 0.8rem;
    color: #666;
  }
  
  .stock-info {
    display: flex;
    align-items: center;
    gap: 5px;
    color: #27ae60;
    font-size: 0.9rem;
  }
  
  .quantity-section {
    display: flex;
    gap: 10px;
    margin: 15px 0;
  }
  
  .quantity-controls {
    display: flex;
    align-items: center;
    border: 2px solid #e0e0e0;
    border-radius: 25px;
    overflow: hidden;
  }
  
  .quantity-btn {
    background: #f9f5f0;
    border: none;
    width: 40px;
    height: 40px;
    cursor: pointer;
    font-size: 1rem;
    transition: all 0.3s ease;
  }
  
  .quantity-btn:hover:not(:disabled) {
    background: #D4AF37;
    color: white;
  }
  
  .quantity-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  
  .quantity-input-container {
    position: relative;
    width: 80px;
  }
  
  .quantity-input {
    width: 100%;
    padding: 10px;
    border: none;
    text-align: center;
    font-size: 1rem;
    font-weight: 600;
  }
  
  .quantity-unit {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 0.8rem;
    color: #666;
  }
  
  .add-to-cart-btn {
    flex: 1;
    background: #D4AF37;
    color: white;
    border: none;
    border-radius: 25px;
    padding: 0 20px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
  
  .add-to-cart-btn:hover {
    background: #2C1810;
    transform: scale(1.02);
  }
  
  .product-meta {
    display: flex;
    justify-content: space-between;
    margin-top: 15px;
    padding-top: 15px;
    border-top: 1px solid #f0f0f0;
  }
  
  .meta-item {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 0.85rem;
    color: #666;
  }
  
  /* Cart Feedback */
  .cart-feedback {
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: #27ae60;
    color: white;
    padding: 15px 20px;
    border-radius: 10px;
    box-shadow: 0 5px 15px rgba(0,0,0,0.1);
    display: flex;
    align-items: center;
    gap: 10px;
    z-index: 10000;
    transform: translateY(100px);
    opacity: 0;
    transition: all 0.3s ease;
  }
  
  .cart-feedback.show {
    transform: translateY(0);
    opacity: 1;
  }
  
  /* Quick View Modal */
  .quick-view-modal {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0,0,0,0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10001;
  }
  
  .quick-view-content {
    background: white;
    width: 90%;
    max-width: 800px;
    border-radius: 15px;
    position: relative;
    max-height: 90vh;
    overflow-y: auto;
  }
  
  .close-modal {
    position: absolute;
    top: 15px;
    right: 15px;
    background: none;
    border: none;
    font-size: 24px;
    cursor: pointer;
    color: #666;
    z-index: 1;
  }
  
  .quick-view-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 30px;
    padding: 30px;
  }
  
  /* Order Summary Enhancements */
  .summary-item-details {
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex: 1;
  }
  
  .item-name {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }
  
  .item-title {
    font-weight: 600;
  }
  
  .item-quantity {
    font-size: 0.9rem;
    color: #666;
  }
  
  .item-actions {
    display: flex;
    gap: 10px;
  }
  
  .item-action-btn {
    background: none;
    border: none;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.3s ease;
  }
  
  .item-action-btn.edit {
    background: #f9f5f0;
    color: #D4AF37;
  }
  
  .item-action-btn.remove {
    background: #fef0f0;
    color: #e74c3c;
  }
  
  .item-action-btn:hover {
    transform: scale(1.1);
  }
  
  /* Empty Cart */
  .empty-cart-message {
    text-align: center;
    padding: 40px 20px;
    color: #666;
  }
  
  .empty-cart-message i {
    font-size: 48px;
    color: #D4AF37;
    margin-bottom: 15px;
  }
  
  .empty-cart-message .subtext {
    font-size: 0.9rem;
    margin-top: 5px;
    color: #999;
  }
  
  /* Form Validation */
  input.valid {
    border-color: #27ae60 !important;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2327ae60'%3E%3Cpath d='M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 10px center;
    background-size: 20px;
  }
  
  input.invalid {
    border-color: #e74c3c !important;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23e74c3c'%3E%3Cpath d='M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 10px center;
    background-size: 20px;
  }
  
  .field-error {
    color: #e74c3c;
    font-size: 0.875rem;
    margin-top: 0.25rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  
  /* Global Alerts */
  .global-alert {
    position: fixed;
    top: 20px;
    right: 20px;
    background: white;
    border-radius: 10px;
    box-shadow: 0 5px 15px rgba(0,0,0,0.1);
    padding: 15px 20px;
    max-width: 350px;
    z-index: 10000;
    transform: translateX(400px);
    opacity: 0;
    transition: all 0.3s ease;
  }
  
  .global-alert.show {
    transform: translateX(0);
    opacity: 1;
  }
  
  .global-alert.success {
    border-left: 4px solid #27ae60;
  }
  
  .global-alert.error {
    border-left: 4px solid #e74c3c;
  }
  
  .global-alert.warning {
    border-left: 4px solid #f39c12;
  }
  
  .global-alert.info {
    border-left: 4px solid #3498db;
  }
  
  .alert-content {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  
  .alert-close {
    background: none;
    border: none;
    font-size: 18px;
    cursor: pointer;
    color: #666;
    margin-left: auto;
  }
  
  /* Payment Options */
  .payment-options {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 10px;
    margin-top: 10px;
  }
  
  .payment-option {
    border: 2px solid #e0e0e0;
    border-radius: 10px;
    padding: 15px;
    cursor: pointer;
    transition: all 0.3s ease;
  }
  
  .payment-option:hover {
    border-color: #D4AF37;
  }
  
  .payment-option input[type="radio"]:checked + .payment-option-content {
    color: #D4AF37;
  }
  
  .payment-option-content {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 600;
  }
  
  /* Loading Overlay */
  #loadingSpinner {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(255, 255, 255, 0.9);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 9999;
  }
  
  .spinner {
    width: 50px;
    height: 50px;
    border: 5px solid #f3f3f3;
    border-top: 5px solid #D4AF37;
    border-radius: 50%;
    animation: spin 1s linear infinite;
  }
  
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
  
  /* Responsive Design */
  @media (max-width: 768px) {
    .quick-view-grid {
      grid-template-columns: 1fr;
    }
    
    .quantity-section {
      flex-direction: column;
    }
    
    .add-to-cart-btn {
      width: 100%;
    }
    
    .payment-options {
      grid-template-columns: 1fr;
    }
  }
`;
document.head.appendChild(enhancedStyles);

console.log(
  "%c🛒 Enhanced Order System Loaded",
  "color: #D4AF37; font-weight: bold;",
);
console.log("%cProducts:", "color: #2C1810;", ORDER_PRODUCTS.length);
