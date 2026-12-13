<!--Kari Howey 12/13/26/ This is the javascript file used with the website.-->
const STORAGE_KEY = "mn_seed_cart_v1";
const COOKIE_KEY = "mn_seed_cart_v1";
const WINDOW_NAME_PREFIX = "MN_SEED_CART:";
<!--Catalog items can be edited here-->
const CATALOG = [
  {
    id: "butterfly-milkweed",
    name: "Butterfly Milkweed",
    category: "Monarch Favorites",
    price: 4.5,
    image: "images/milkweedgen.jpg",
    description: "Bright purple summer blooms that support monarch butterflies in full sun and dry soil."
  },
  {
    id: "purple-coneflower",
    name: "Purple Coneflower",
    category: "Natives for Sun",
    price: 4.25,
    image: "images/prairie-coneflowergen.jpg",
    description: "Hardy native purple perennial for sunny prairie borders and pollinators."
  },
  {
    id: "little-bluestem",
    name: "Little Bluestem",
    category: "Grasses and Sedges",
    price: 4.0,
    image: "images/bluestemgen.jpg",
    description: "Clumping native prairie grass with lovely blue-green summer foliage."
  },
  {
    id: "sw-mn-heirloom-squash",
    name: "Prairie Heritage Winter Squash",
    category: "Heirloom Seeds",
    price: 5.0,
    image: "images/winter-squashgen.jpg",
    description: "Heritage type pumpkins and squash adapted to short northern growing seasons."
  },
  {
    id: "black-eyed-susan",
    name: "Black-Eyed Susan",
    category: "Natives for Sun",
    price: 3.75,
    image: "images/black-eyedsusangen.jpg",
    description: "Cheerful golden-yellow blooms that thrive in sunny beds and meadow plantings."
  },
  {
    id: "canada-wild-rye",
    name: "Canada Wild Rye",
    category: "Grasses and Sedges",
    price: 4.0,
    image: "images/canadian-wildryegen.jpg",
    description: "Fast-establishing cool-season native grass for erosion control and prairie texture."
  }
];
<!--Currency can be formatted here-->
function formatMoney(amount) {
  return `$${Number(amount || 0).toFixed(2)}`;
}
<!--Cart funtions-->
function parseCartArray(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.id === "string" && Number(item.qty) > 0)
      .map((item) => ({ id: item.id, qty: Math.floor(Number(item.qty)) }));
  } catch (_) {
    return [];
  }
}

function readCookieCart() {
  try {
    const cookies = document.cookie ? document.cookie.split("; ") : [];
    for (const part of cookies) {
      if (part.startsWith(COOKIE_KEY + "=")) {
        return parseCartArray(decodeURIComponent(part.slice(COOKIE_KEY.length + 1)));
      }
    }
  } catch (_) {}
  return [];
}

function writeCookieCart(items) {
  try {
    document.cookie = `${COOKIE_KEY}=${encodeURIComponent(JSON.stringify(items))}; path=/; SameSite=Lax`;
  } catch (_) {}
}

function readWindowCart() {
  try {
    if (typeof window.name === "string" && window.name.startsWith(WINDOW_NAME_PREFIX)) {
      return parseCartArray(window.name.slice(WINDOW_NAME_PREFIX.length));
    }
  } catch (_) {}
  return [];
}

function writeWindowCart(items) {
  try {
    window.name = WINDOW_NAME_PREFIX + JSON.stringify(items);
  } catch (_) {}
}

function readLocalCart() {
  try {
    return parseCartArray(localStorage.getItem(STORAGE_KEY));
  } catch (_) {
    return [];
  }
}

function writeLocalCart(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (_) {}
}

function getCart() {
  const localItems = readLocalCart();
  if (localItems.length > 0) {
    writeWindowCart(localItems);
    writeCookieCart(localItems);
    return localItems;
  }

  const winItems = readWindowCart();
  if (winItems.length > 0) {
    writeLocalCart(winItems);
    writeCookieCart(winItems);
    return winItems;
  }

  const cookieItems = readCookieCart();
  if (cookieItems.length > 0) {
    writeLocalCart(cookieItems);
    writeWindowCart(cookieItems);
    return cookieItems;
  }

  return [];
}

function saveCart(items) {
  const clean = parseCartArray(items);
  writeLocalCart(clean);
  writeWindowCart(clean);
  writeCookieCart(clean);
  updateCartBadge(clean);
}

function getCartDetails() {
  const rows = getCart()
    .map((entry) => {
      const product = CATALOG.find((p) => p.id === entry.id);
      return product ? { ...product, qty: entry.qty, lineTotal: product.price * entry.qty } : null;
    })
    .filter(Boolean);

  const subtotal = rows.reduce((sum, row) => sum + row.lineTotal, 0);
  const totalItems = rows.reduce((sum, row) => sum + row.qty, 0);
  return { rows, subtotal, totalItems };
}

function updateCartBadge(items = getCart()) {
  const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll("[data-cart-count]").forEach((el) => {
    el.textContent = String(totalCount);
  });
}

function showCartNotice(message) {
  const notice = document.querySelector("[data-cart-message]");
  if (!notice) return;
  notice.textContent = message;
  notice.hidden = false;
}

function addToCart(productId) {
  const product = CATALOG.find((item) => item.id === productId);
  if (!product) return;

  const cart = getCart();
  const existing = cart.find((item) => item.id === product.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: product.id, qty: 1 });
  }
  saveCart(cart);
  showCartNotice(`Added "${product.name}" to your cart.`);
}

function updateQty(productId, delta) {
  const cart = getCart();
  const target = cart.find((item) => item.id === productId);
  if (!target) return;

  target.qty += delta;
  const nextCart = target.qty > 0 ? cart : cart.filter((item) => item.id !== productId);
  saveCart(nextCart);
  renderCartPage();
}

function removeItem(productId) {
  const nextCart = getCart().filter((item) => item.id !== productId);
  saveCart(nextCart);
  renderCartPage();
}

function createProductCard(product) {
  const card = document.createElement("article");
  card.className = "product-card";
  card.innerHTML = `
    <img src="${product.image}" alt="${product.name}">
    <div class="product-info">
      <span class="badge">${product.category}</span>
      <h3>${product.name}</h3>
      <p>${product.description}</p>
      <div class="product-row">
        <span class="price">${formatMoney(product.price)}</span>
        <button class="btn small-btn" type="button" data-add-to-cart="${product.id}">Add to cart</button>
      </div>
    </div>
  `;
  return card;
}

function renderFeaturedProducts() {
  const container = document.querySelector("[data-featured-products]");
  if (!container) return;
  container.innerHTML = "";
  CATALOG.slice(0, 3).forEach((product) => container.appendChild(createProductCard(product)));
}

function renderSearchResults(query = "") {
  const container = document.querySelector("[data-search-results]");
  const emptyNotice = document.querySelector("[data-no-results]");
  if (!container) return;

  const q = query.trim().toLowerCase();
  const matches = q
    ? CATALOG.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      )
    : CATALOG;

  container.innerHTML = "";
  matches.forEach((product) => container.appendChild(createProductCard(product)));
  if (emptyNotice) {
    emptyNotice.hidden = matches.length > 0;
  }
}

function renderCartPage() {
  const container = document.querySelector("[data-cart-items]");
  const summary = document.querySelector("[data-cart-summary]");
  if (!container) return;

  const { rows, subtotal } = getCartDetails();

  if (rows.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>Your cart is empty</h2>
        <p>Browse our seed catalog to add native or heritage packets.</p>
        <a class="btn" href="search.html">Browse seeds</a>
      </div>
    `;
    if (summary) summary.hidden = true;
    return;
  }

  container.innerHTML = `
    <table class="cart-table">
      <thead>
        <tr>
          <th>Seed</th>
          <th class="hide-mobile">Price</th>
          <th>Quantity</th>
          <th>Total</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            (row) => `
          <tr>
            <td><strong>${row.name}</strong><div class="footer-small">${row.category}</div></td>
            <td class="hide-mobile">${formatMoney(row.price)}</td>
            <td>
              <div class="qty-controls">
                <button type="button" aria-label="Decrease quantity" data-qty-delta="-1" data-id="${row.id}">−</button>
                <span>${row.qty}</span>
                <button type="button" aria-label="Increase quantity" data-qty-delta="1" data-id="${row.id}">+</button>
              </div>
            </td>
            <td><strong>${formatMoney(row.lineTotal)}</strong></td>
            <td><button class="remove-btn" type="button" aria-label="Remove ${row.name}" data-remove-id="${row.id}">✕</button></td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;

  const subtotalEl = document.querySelector("[data-subtotal]");
  const totalEl = document.querySelector("[data-total]");
  if (subtotalEl) subtotalEl.textContent = formatMoney(subtotal);
  if (totalEl) totalEl.textContent = formatMoney(subtotal);
  if (summary) summary.hidden = false;
}
<!--Order form generation-->
function formatOrderText(rows, subtotal, customer) {
  const itemLines = rows.length
    ? rows.map(
        (r) => `- ${r.name} (${r.category}) x ${r.qty} @ ${formatMoney(r.price)} = ${formatMoney(r.lineTotal)}`
      )
    : ["- No seed packets selected yet"];

  const lines = [
    "ORDER REQUEST — Minnesota Wild & Heritage Seed Store",
    `Date: ${new Date().toLocaleDateString()}`,
    "",
    "CUSTOMER DETAILS",
    `Name: ${customer.name}`,
    `Email: ${customer.email}`,
    `Phone: ${customer.phone || "Not provided"}`,
    `Delivery Method: ${customer.delivery}`,
    `Shipping / Mailing Address: ${customer.address || "Not provided"}`,
    `Notes: ${customer.notes || "None"}`,
    "",
    "SEED PACKETS REQUESTED",
    ...itemLines,
    "",
    `Estimated Subtotal: ${formatMoney(subtotal)} (shipping/tax confirmed upon invoice)`
  ];
  return lines.join("\n");
}

function renderCheckoutSummaryBox() {
  const summaryContainer = document.querySelector("[data-checkout-summary]");
  const itemsPayloadInput = document.querySelector("[data-order-items-field]");
  const subtotalPayloadInput = document.querySelector("[data-order-subtotal-field]");
  if (!summaryContainer) return;

  const { rows, subtotal } = getCartDetails();
<!--Empty Cart test-->
  if (rows.length === 0) {
    summaryContainer.innerHTML = `
      <div class="order-box">
        <h3>Items in Your Request</h3>
        <p class="footer-small">Your cart is currently empty. You can still test or fill out the order request form, or <a class="inline-link" href="search.html">browse seeds</a> to add packets first.</p>
        <div class="summary-line summary-total"><span>Estimated Subtotal</span><strong>$0.00</strong></div>
      </div>
    `;
    if (itemsPayloadInput) itemsPayloadInput.value = "None";
    if (subtotalPayloadInput) subtotalPayloadInput.value = "$0.00";
    return;
  }

  summaryContainer.innerHTML = `
    <div class="order-box">
      <h3>Items in Your Request</h3>
      ${rows
        .map(
          (r) =>
            `<div class="summary-line"><span>${r.name} &times; ${r.qty}</span><span>${formatMoney(r.lineTotal)}</span></div>`
        )
        .join("")}
      <div class="summary-line summary-total"><span>Estimated Subtotal</span><strong>${formatMoney(subtotal)}</strong></div>
      <p class="footer-small">Final shipping &amp; payment instructions will be confirmed after review.</p>
    </div>
  `;

  if (itemsPayloadInput) {
    itemsPayloadInput.value = rows.map((r) => `${r.name} x${r.qty} (${formatMoney(r.lineTotal)})`).join("; ");
  }
  if (subtotalPayloadInput) {
    subtotalPayloadInput.value = formatMoney(subtotal);
  }
}
<!--Checkout-->
function setupCheckoutPage() {
  const form = document.querySelector("[data-order-form]");
  const confirmationBox = document.querySelector("[data-order-confirmation]");
  const summaryContainer = document.querySelector("[data-checkout-summary]");
  const layoutContainer = document.querySelector("[data-checkout-layout]");
  if (!form) return;

  if (confirmationBox?.hidden) {
    if (layoutContainer) layoutContainer.hidden = false;
    form.hidden = false;
    if (summaryContainer) summaryContainer.hidden = false;
  }

  renderCheckoutSummaryBox();

  if (form.dataset.bound === "true") return;
  form.dataset.bound = "true";

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;

    const current = getCartDetails();
    const formData = new FormData(form);
    const customer = {
      name: String(formData.get("customer_name") || "").trim(),
      email: String(formData.get("customer_email") || "").trim(),
      phone: String(formData.get("customer_phone") || "").trim(),
      delivery: String(formData.get("delivery_method") || "USPS Packet Shipping").trim(),
      address: String(formData.get("shipping_address") || "").trim(),
      notes: String(formData.get("order_notes") || "").trim()
    };
    const shouldClearCart = formData.get("clear_cart") === "on";

    const orderSummaryText = formatOrderText(current.rows, current.subtotal, customer);

    if (shouldClearCart) {
      saveCart([]);
    }

    if (layoutContainer) {
      layoutContainer.hidden = true;
    } else {
      form.hidden = true;
      if (summaryContainer) summaryContainer.hidden = true;
    }

    if (confirmationBox) {
      const textOutput = confirmationBox.querySelector("[data-order-summary-text]");
      const clearedNote = confirmationBox.querySelector("[data-cart-cleared-note]");
      const mailtoLink = confirmationBox.querySelector("[data-mailto-order]");

      if (textOutput) textOutput.value = orderSummaryText;
      if (clearedNote) {
        clearedNote.textContent = shouldClearCart
          ? "Your shopping cart has been cleared."
          : "Your items were kept in your shopping cart as requested.";
      }
      if (mailtoLink) {
        const subject = encodeURIComponent(`Seed Order Request from ${customer.name}`);
        const body = encodeURIComponent(orderSummaryText);
        mailtoLink.href = `mailto:?subject=${subject}&body=${body}`;
      }
      confirmationBox.hidden = false;
      confirmationBox.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
}

function initStorefront() {
  updateCartBadge();
  renderFeaturedProducts();
  renderCartPage();
  setupCheckoutPage();
}

document.addEventListener("DOMContentLoaded", () => {
  initStorefront();

  const searchForm = document.querySelector("[data-search-form]");
  const searchInput = searchForm?.querySelector('input[type="search"]');
  if (searchForm && searchInput) {
    const initialQ = new URLSearchParams(window.location.search).get("q") || "";
    searchInput.value = initialQ;
    renderSearchResults(initialQ);

    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      renderSearchResults(searchInput.value);
    });
    searchInput.addEventListener("input", () => renderSearchResults(searchInput.value));
  }

  document.addEventListener("click", (e) => {
    const cartLink = e.target.closest("a.cart-link");
    if (cartLink) {
      saveCart(getCart());
      return;
    }

    const addBtn = e.target.closest("[data-add-to-cart]");
    if (addBtn) {
      addToCart(addBtn.getAttribute("data-add-to-cart"));
      return;
    }

    const qtyBtn = e.target.closest("[data-qty-delta]");
    if (qtyBtn) {
      updateQty(qtyBtn.getAttribute("data-id"), Number(qtyBtn.getAttribute("data-qty-delta")));
      return;
    }

    const removeBtn = e.target.closest("[data-remove-id]");
    if (removeBtn) {
      removeItem(removeBtn.getAttribute("data-remove-id"));
      return;
    }

    const copyBtn = e.target.closest("[data-copy-order]");
    if (copyBtn) {
      const textarea = document.querySelector("[data-order-summary-text]");
      if (textarea) {
        textarea.select();
        navigator.clipboard?.writeText(textarea.value);
        copyBtn.textContent = "Copied!";
        setTimeout(() => {
          copyBtn.textContent = "Copy Order Summary";
        }, 2000);
      }
      return;
    }

    const newOrderBtn = e.target.closest("[data-new-order]");
    if (newOrderBtn) {
      const form = document.querySelector("[data-order-form]");
      const confirmationBox = document.querySelector("[data-order-confirmation]");
      const layoutContainer = document.querySelector("[data-checkout-layout]");
      if (confirmationBox) confirmationBox.hidden = true;
      if (layoutContainer) layoutContainer.hidden = false;
      if (form) form.hidden = false;
      renderCheckoutSummaryBox();
      return;
    }

    const toggle = e.target.closest(".menu-toggle");
    if (toggle) {
      const nav = document.querySelector(".nav");
      const open = nav?.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(Boolean(open)));
    }
  });
});

window.addEventListener("pageshow", initStorefront);
