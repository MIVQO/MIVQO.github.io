
const SUPABASE_URL = "https://ysufdooypagdusicjrfv.supabase.co";
const SUPABASE_KEY = "sb_publishable_gIRNdakUJshJhb3UGzu4sg_e0GLMcsO";

const WHATSAPP_NUMBER = "919496714212";
const CONTACT_EMAIL = "shopmivqo@gmail.com";
const WEBSITE_URL = "https://mivqo.github.io/";

// META PIXEL EVENT HELPERS
function trackMetaStandardEvent(eventName, parameters = {}) {
    if (typeof window.fbq === "function") {
        window.fbq("track", eventName, parameters);
    }
}

function trackMetaCustomEvent(eventName, parameters = {}) {
    if (typeof window.fbq === "function") {
        window.fbq("trackCustom", eventName, parameters);
    }
}


if (!window.supabase) {
    throw new Error("Supabase library not loaded. Check index.html.");
}

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// =====================================
// MIVQO VISITOR TRACKING
// =====================================

async function trackVisitor() {
    try {
        let visitorId = localStorage.getItem("mivqo_visitor_id");

        if (!visitorId) {
            visitorId = crypto.randomUUID();
            localStorage.setItem("mivqo_visitor_id", visitorId);
        }

        const params = new URLSearchParams(window.location.search);
        const productId = params.get("id");

        const { error } = await supabaseClient
            .from("site_visits")
            .insert({
                visitor_id: visitorId,
                page_path: window.location.pathname,
                product_id: productId || null
            });

        if (error) {
            console.error("Visitor tracking error:", error);
        }

    } catch (error) {
        console.error("Visitor tracking failed:", error);
    }
}

// Keep analytics intact, but let the first screen render before the non-critical visit log request.
if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => trackVisitor(), { timeout: 2000 });
} else {
    window.setTimeout(() => trackVisitor(), 1200);
}

// =====================================

let products = [];
let selectedCategory = "all";
let selectedSubcategory = "all";
let visibleProductLimit = 8;
const PRODUCTS_PER_LOAD = 12;

const productGrid = document.getElementById("productGrid");
const categoryFilters = document.getElementById("categoryFilters");

// PRODUCT PAGE URL
function getProductURL(id) {
    return WEBSITE_URL + "product.html?id=" + encodeURIComponent(id);
}

// LOAD PRODUCTS
async function loadProducts() {
    if (!productGrid) return;

    productGrid.innerHTML = '<div class="products-loading" role="status" aria-live="polite"><span class="products-loading-spinner" aria-hidden="true"></span><span>Loading products...</span></div>';

    try {
        // Prevent an endless loading state if the database request stalls.
        let loadTimeout;
        const productRequest = supabaseClient
            .from("products")
            .select("id,name,price,image_url,description,product_type,category,subcategory,seo_title,seo_description,seo_keywords,image_alt,payment_mode,return_available,return_days,is_sold_out")
            .eq("is_active", true)
            .eq("product_type", "own")
            .order("created_at", { ascending: false });

        const timeoutRequest = new Promise((_, reject) => {
            loadTimeout = setTimeout(() => reject(new Error("Product request timed out after 15 seconds. Please check your connection and try again.")), 15000);
        });
        const { data, error } = await Promise.race([productRequest, timeoutRequest]);
        clearTimeout(loadTimeout);

        if (error) throw error;

        products = (data || []).map(item => ({
            id: item.id,
            name: item.name,
            price: item.price,
            image: item.image_url ||
                "https://placehold.co/600x450/f1f8f2/16834a?text=MIVQO",
            description: item.description || "",
            type: item.product_type,
            category: item.category || "",
            subcategory: item.subcategory || "",
            seoTitle: item.seo_title || "",
            seoDescription: item.seo_description || "",
            seoKeywords: item.seo_keywords || "",
            imageAlt: item.image_alt || item.name,
            paymentMode: item.payment_mode || "cod",
            returnAvailable: item.return_available !== false,
            returnDays: Number(item.return_days) || 6,
            isSoldOut: item.is_sold_out === true
        }));

        // Show products immediately; categories can finish loading independently.
        visibleProductLimit = 8;
        renderProducts(getFilteredProducts());
        loadCategories();

    } catch (error) {
        console.error("Product Loading Error:", error);
        productGrid.innerHTML =
            "<p>Unable to load products. Please refresh and try again.</p>";
    }
}

// LOAD CATEGORIES — categories and subcategories are shared by the quick row and slide-out drawer.
async function loadCategories() {
    if (!categoryFilters) return;
    categoryFilters.innerHTML = "";
    let categories = [], subcategories = [];
    try {
        const [cats, subs] = await Promise.all([
            supabaseClient.from("categories").select("id,name").order("name"),
            supabaseClient.from("subcategories").select("category_id,name").order("name")
        ]);
        if (cats.error) throw cats.error;
        categories = cats.data || [];
        if (!subs.error) subcategories = subs.data || [];
    } catch (error) {
        console.warn("Category loading fallback:", error);
        categories = [...new Set(products.map(p => p.category).filter(Boolean))].map(name => ({name}));
    }

    window.mivqoCategories = categories;
    window.mivqoCategoryIds = Object.fromEntries(categories.map(c => [c.name, c.id]));
    window.mivqoSubcategories = subcategories;

    const allButton = document.createElement("button");
    allButton.type = "button";
    allButton.className = "category-card" + (selectedCategory === "all" ? " active" : "");
    allButton.dataset.category = "all";
    allButton.innerHTML = '<span class="category-card-symbol" aria-hidden="true">✳</span><span class="category-card-name">All Products</span><span class="category-card-arrow" aria-hidden="true">→</span>';
    allButton.onclick = () => selectDrawerCategory("all");
    categoryFilters.appendChild(allButton);

    categories.forEach(category => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "category-card" + (selectedCategory === category.name ? " active" : "");
        button.dataset.category = category.name;
        button.setAttribute("aria-label", "Explore " + category.name);
        const symbol = document.createElement("span");
        symbol.className = "category-card-symbol";
        symbol.setAttribute("aria-hidden", "true");
        symbol.textContent = getCategorySymbol(category.name);
        const name = document.createElement("span");
        name.className = "category-card-name";
        name.textContent = category.name;
        const arrow = document.createElement("span");
        arrow.className = "category-card-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        button.append(symbol, name, arrow);
        button.onclick = () => selectDrawerCategory(category.name);
        categoryFilters.appendChild(button);
    });

    renderQuickCategoryFilters();
    renderSubcategoryFilters();
    renderProducts(getFilteredProducts());
}

function getCategorySymbol(name) {
    const value = String(name || "").toLowerCase();
    if (value.includes("watch")) return "◷";
    if (value.includes("shirt") || value.includes("tee")) return "▤";
    if (value.includes("shoe") || value.includes("foot")) return "⌁";
    if (value.includes("glass") || value.includes("eyewear")) return "◎";
    if (value.includes("belt")) return "⌁";
    if (value.includes("bag")) return "▱";
    if (value.includes("beauty") || value.includes("makeup")) return "✳";
    if (value.includes("elect")) return "⌘";
    return "◇";
}

function renderQuickCategoryFilters() {
    const container = document.getElementById("quickCategoryFilters");
    if (!container) return;
    container.innerHTML = "";
    (window.mivqoCategories || []).forEach(category => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "quick-category-btn" + (selectedCategory === category.name ? " active" : "");
        button.textContent = category.name;
        button.onclick = () => filterCategory(category.name);
        container.appendChild(button);
    });
}

function toggleCategoryPanel() {
    const panel = document.getElementById("categoryPanel");
    const backdrop = document.getElementById("categoryBackdrop");
    const button = document.getElementById("categoryToggle");
    if (!panel || !backdrop || !button) return;
    if (panel.classList.contains("is-open")) {
        closeCategoryPanel();
        return;
    }
    panel.hidden = false;
    backdrop.hidden = false;
    panel.inert = false;
    panel.setAttribute("aria-hidden", "false");
    button.setAttribute("aria-expanded", "true");
    document.body.classList.add("category-drawer-open");
    requestAnimationFrame(() => {
        panel.classList.add("is-open");
        backdrop.classList.add("is-visible");
    });
}

function closeCategoryPanel() {
    const panel = document.getElementById("categoryPanel");
    const backdrop = document.getElementById("categoryBackdrop");
    const button = document.getElementById("categoryToggle");
    if (!panel || !backdrop || !button) return;
    panel.classList.remove("is-open");
    backdrop.classList.remove("is-visible");
    panel.setAttribute("aria-hidden", "true");
    panel.inert = true;
    button.setAttribute("aria-expanded", "false");
    document.body.classList.remove("category-drawer-open");
    window.setTimeout(() => {
        if (!panel.classList.contains("is-open")) {
            panel.hidden = true;
            backdrop.hidden = true;
        }
    }, 320);
}

function selectDrawerCategory(category) {
    selectedCategory = category;
    selectedSubcategory = "all";
    visibleProductLimit = 8;
    document.querySelectorAll("#categoryFilters .category-card").forEach(card => {
        card.classList.toggle("active", card.dataset.category === category);
    });
    renderQuickCategoryFilters();
    renderSubcategoryFilters();
    renderProducts(getFilteredProducts());
}

function renderSubcategoryFilters() {
    const container = document.getElementById("subcategoryFilters");
    const title = document.getElementById("drawerCategoryTitle");
    const hint = document.getElementById("drawerCategoryHint");
    if (!container) return;
    container.innerHTML = "";

    if (selectedCategory === "all") {
        if (title) title.textContent = "All Products";
        if (hint) hint.textContent = "Browse every product in the MIVQO collection.";
        const all = document.createElement("button");
        all.type = "button";
        all.className = "drawer-subcategory-card";
        all.innerHTML = '<span>Explore all products</span><span aria-hidden="true">→</span>';
        all.onclick = () => filterCategory("all");
        container.appendChild(all);
        return;
    }

    if (title) title.textContent = selectedCategory;
    if (hint) hint.textContent = "Choose a subcategory or view the full collection.";
    const categoryId = (window.mivqoCategoryIds || {})[selectedCategory];
    const matching = (window.mivqoSubcategories || []).filter(item => String(item.category_id) === String(categoryId));

    const all = document.createElement("button");
    all.type = "button";
    all.className = "drawer-subcategory-card" + (selectedSubcategory === "all" ? " active" : "");
    all.innerHTML = '<span>All ' + escapeCategoryText(selectedCategory) + '</span><span aria-hidden="true">→</span>';
    all.onclick = () => filterCategory(selectedCategory);
    container.appendChild(all);

    matching.forEach(item => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "drawer-subcategory-card" + (selectedSubcategory === item.name ? " active" : "");
        const label = document.createElement("span");
        label.textContent = item.name;
        const arrow = document.createElement("span");
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        button.append(label, arrow);
        button.onclick = () => {
            selectedSubcategory = item.name;
            renderSubcategoryFilters();
            renderProducts(getFilteredProducts());
            closeCategoryPanel();
        };
        container.appendChild(button);
    });

    if (!matching.length) {
        const empty = document.createElement("p");
        empty.className = "category-drawer-empty";
        empty.textContent = "No subcategories added yet. Explore all " + selectedCategory + ".";
        container.appendChild(empty);
    }
}

function escapeCategoryText(value) {
    return String(value || "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

function filterCategory(category) {
    selectedCategory = category;
    selectedSubcategory = "all";
    visibleProductLimit = 8;
    document.querySelectorAll("#categoryFilters .category-card").forEach(card => {
        card.classList.toggle("active", card.dataset.category === category);
    });
    renderQuickCategoryFilters();
    renderSubcategoryFilters();
    renderProducts(getFilteredProducts());
    closeCategoryPanel();
}

// GET FILTERED PRODUCTS
function getFilteredProducts() {
    const searchInput = document.getElementById("searchInput");
    const query = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    return products.filter(product => {
        const matchesSearch =
            (product.name || "").toLowerCase().includes(query) ||
            (product.category || "").toLowerCase().includes(query);

        const matchesCategory =
            selectedCategory === "all" ||
            product.category === selectedCategory;

        const matchesSubcategory = selectedSubcategory === "all" || product.subcategory === selectedSubcategory;
        return matchesSearch && matchesCategory && matchesSubcategory;
    });
}

// DISPLAY PRODUCTS
function renderProducts(list) {
    if (!productGrid) return;
    productGrid.hidden = false;
    productGrid.innerHTML = "";
    const totalProducts = (list || []).length;
    const visibleProducts = (list || []).slice(0, visibleProductLimit);

    if (!list || list.length === 0) {
        productGrid.innerHTML = "<p>No products found.</p>";
        const emptyLoadMoreButton = document.getElementById("loadMoreProducts");
        if (emptyLoadMoreButton) emptyLoadMoreButton.hidden = true;
        return;
    }

    visibleProducts.forEach((product, index) => {
        const card = document.createElement("div");
        card.className = "product-card";
        card.id = "product-" + product.id;

        const img = document.createElement("img");
        img.alt = product.imageAlt || product.name || "MIVQO Product";
        img.decoding = "async";
        img.loading = index < 2 ? "eager" : "lazy";
        if (index === 0) img.fetchPriority = "high";
        img.src = product.image;
        if (product.isSoldOut) {
            card.classList.add("is-sold-out");
            img.alt = (product.imageAlt || product.name || "MIVQO Product") + " — Sold Out";
            const soldOutLabel = document.createElement("span");
            soldOutLabel.className = "sold-out-overlay";
            soldOutLabel.textContent = "SOLD OUT";
            soldOutLabel.setAttribute("aria-label", "Sold out");
            card.appendChild(soldOutLabel);
        }

        img.onerror = () => {
            img.src = "https://placehold.co/600x450/f1f8f2/16834a?text=MIVQO";
        };

        const info = document.createElement("div");
        info.className = "product-info";

        const name = document.createElement("h3");
        name.className = "product-card-name";
        name.textContent = product.name || "Product";

        const price = document.createElement("div");
        price.className = "product-price";
        price.textContent = "₹" + product.price;

        const trustInfo = document.createElement("div");
        trustInfo.className = "product-trust-info";
        const returnLabel = product.returnAvailable
            ? `✓ ${product.returnDays} Days Return Available`
            : "No Return Available";
        trustInfo.innerHTML = (product.paymentMode !== "upi" ? '<span>✓ COD Available</span>' : '') +
            '<span>' + returnLabel + '</span>';

        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "View Product";
        button.onclick = (event) => {
            event.stopPropagation();
            window.location.href = getProductURL(product.id);
        };

        const openProduct = () => {
            window.location.href = getProductURL(product.id);
        };
        card.setAttribute("role", "link");
        card.setAttribute("tabindex", "0");
        card.setAttribute("aria-label", "View " + (product.name || "product") + " details");
        card.addEventListener("click", openProduct);
        card.addEventListener("keydown", (event) => {
            if (event.target === card && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault();
                openProduct();
            }
        });

        info.append(name, price, trustInfo, button);
        card.append(img, info);

        productGrid.appendChild(card);
    });

    const loadMoreButton = document.getElementById("loadMoreProducts");
    const remainingProducts = Math.max(0, totalProducts - visibleProducts.length);
    if (loadMoreButton) {
        loadMoreButton.hidden = remainingProducts === 0;
        loadMoreButton.innerHTML = `Load more products <span>＋</span><small>${remainingProducts} more to explore</small>`;
    }
}

// SEARCH PRODUCTS
function searchProducts() {
    visibleProductLimit = 8;
    renderProducts(getFilteredProducts());
}

// SHOW ALL PRODUCTS
function showAllProducts() {
    visibleProductLimit += PRODUCTS_PER_LOAD;
    renderProducts(getFilteredProducts());
}

// PRODUCT DETAILS MODAL
function showProductDetails(id) {
    const product = products.find(item => String(item.id) === String(id));

    if (!product) return;

    const details = document.createElement("div");

    details.style.cssText = `
        position:fixed;
        inset:0;
        background:#0009;
        z-index:999;
        display:flex;
        align-items:center;
        justify-content:center;
        padding:15px;
    `;

    const panel = document.createElement("div");

    panel.style.cssText = `
        background:white;
        padding:25px;
        border-radius:14px;
        width:100%;
        max-width:450px;
        max-height:90vh;
        overflow-y:auto;
        position:relative;
    `;

    const close = document.createElement("button");
    close.textContent = "✕";

    close.style.cssText = `
        position:absolute;
        right:15px;
        top:15px;
        border:0;
        background:white;
        font-size:22px;
        cursor:pointer;
    `;

    close.onclick = () => details.remove();

    const img = document.createElement("img");
    img.src = product.image;
    img.alt = product.imageAlt || product.name;
    img.style.cssText = "width:100%;height:210px;object-fit:contain;";

    const title = document.createElement("h2");
    title.textContent = product.name;

    const price = document.createElement("h2");
    price.textContent = "₹" + product.price;
    price.style.color = "#16834a";

    const description = document.createElement("p");
    description.textContent = product.description;
    description.style.margin = "15px 0";

    const pageLink = document.createElement("a");
    pageLink.href = getProductURL(product.id);
    pageLink.textContent = "Open Product Page";
    pageLink.style.cssText = `
        display:block;
        text-align:center;
        margin:15px 0;
        color:#16834a;
        font-weight:bold;
    `;

    const buy = document.createElement("button");
    buy.textContent = "Buy Now →";

    buy.style.cssText = `
        width:100%;
        padding:14px;
        background:#16834a;
        color:white;
        border:0;
        border-radius:7px;
        font-weight:bold;
        cursor:pointer;
    `;

    buy.onclick = () => {
        showCheckoutForm(product);
    };

    panel.append(close, img, title, price, description, pageLink, buy);
    details.appendChild(panel);

    details.onclick = event => {
        if (event.target === details) details.remove();
    };

    document.body.appendChild(details);
}

// CHECKOUT FORM
function showCheckoutForm(product) {
    if (!product || !product.id) return;
    trackMetaStandardEvent("InitiateCheckout", {
        content_ids: [String(product.id)],
        content_name: product.name,
        content_type: "product",
        value: Number(product.price) || 0,
        currency: "INR"
    });
    const target = "checkout.html?product=" + encodeURIComponent(product.id);
    window.location.href = target;
}

// MOBILE NAVIGATION
function toggleMenu() {
    const nav = document.querySelector("nav");

    if (nav) {
        nav.classList.toggle("active");
    }
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeCategoryPanel();
});

// START WEBSITE
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadProducts);
} else {
    loadProducts();
}


// =====================================
// MIVQO SHOPPING CART (OWN PRODUCTS ONLY)
// =====================================
function getMivqoCart() {
    try {
        return JSON.parse(localStorage.getItem("mivqo_cart") || "[]");
    } catch (error) {
        return [];
    }
}

function saveMivqoCart(cart) {
    localStorage.setItem("mivqo_cart", JSON.stringify(cart));
    updateCartCount();
}

function updateCartCount() {
    const count = getMivqoCart().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    document.querySelectorAll("#cartCount").forEach(el => el.textContent = count);
}

function getCartProductQuantity(productId) {
    const item = getMivqoCart().find(entry => String(entry.id) === String(productId));
    return item ? Number(item.quantity || 0) : 0;
}

const pendingCardQuantities = {};

function renderCardCartControl(container, product) {
    const inCart = getCartProductQuantity(product.id);
    const pending = pendingCardQuantities[String(product.id)];

    container.innerHTML = "";

    // After confirming, always return to the original Add to Cart button.
    if (!pending) {
        const add = document.createElement("button");
        add.type = "button";
        add.className = "add-cart-btn";
        add.textContent = "Add to Cart";
        add.onclick = () => {
            pendingCardQuantities[String(product.id)] = {quantity: inCart > 0 ? inCart : 1};
            renderCardCartControl(container, product);
        };
        container.appendChild(add);
        return;
    }

    const quantity = pending.quantity;
    const minus = document.createElement("button");
    minus.type = "button";
    minus.className = "qty-step-btn";
    minus.textContent = "−";
    minus.setAttribute("aria-label", "Decrease quantity");
    minus.disabled = quantity <= 1;
    minus.onclick = () => {
        pendingCardQuantities[String(product.id)] = {quantity: Math.max(1, quantity - 1)};
        renderCardCartControl(container, product);
    };

    const value = document.createElement("span");
    value.className = "qty-step-value";
    value.textContent = quantity;

    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "qty-step-btn";
    plus.textContent = "+";
    plus.setAttribute("aria-label", "Increase quantity");
    plus.disabled = quantity >= 99;
    plus.onclick = () => {
        pendingCardQuantities[String(product.id)] = {quantity: Math.min(99, quantity + 1)};
        renderCardCartControl(container, product);
    };

    const confirm = document.createElement("button");
    confirm.type = "button";
    confirm.className = "confirm-cart-btn";
    confirm.textContent = "ADD";
    confirm.onclick = () => {
        const chosen = pendingCardQuantities[String(product.id)]?.quantity || quantity;
        setCartProductQuantity(product, chosen);

        // AddToCart is tracked by the delegated click listener below.
        delete pendingCardQuantities[String(product.id)];
        document.querySelectorAll(".cart-quantity-control").forEach(control => {
            if (control.dataset.productId === String(product.id)) renderCardCartControl(control, product);
        });
    };

    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "cancel-cart-btn";
    cancel.textContent = "Back";
    cancel.onclick = () => {
        delete pendingCardQuantities[String(product.id)];
        document.querySelectorAll(".cart-quantity-control").forEach(control => {
            if (control.dataset.productId === String(product.id)) renderCardCartControl(control, product);
        });
    };
    container.append(minus, value, plus, confirm, cancel);
}

function setCartProductQuantity(product, quantity, forceTrack = false) {
    if (!product || product.type !== "own") return;
    const cart = getMivqoCart();
    const index = cart.findIndex(entry => String(entry.id) === String(product.id));
    const previousQuantity = index >= 0 ? Number(cart[index].quantity || 0) : 0;
    const nextQuantity = Math.max(0, Math.min(99, Number(quantity) || 0));
    if (nextQuantity < 1) {
        if (index >= 0) cart.splice(index, 1);
    } else if (index >= 0) {
        cart[index].quantity = nextQuantity;
    } else {
        cart.push({id:product.id,name:product.name,price:Number(product.price),image:product.image,quantity:nextQuantity});
    }
    saveMivqoCart(cart);


}

function changeCartQuantity(product, delta) {
    const current = getCartProductQuantity(product.id);
    setCartProductQuantity(product, current + delta);
    document.querySelectorAll(".cart-quantity-control").forEach(control => {
        if (control.dataset.productId === String(product.id)) renderCardCartControl(control, product);
    });
}

function addToCart(product) {
    changeCartQuantity(product, 1);
}


// Reliable delegated Meta Pixel tracking for dynamically rendered cart buttons.
// Capture phase ensures this still runs when the button is rebuilt by its own handler.
document.addEventListener("click", function(event) {
    const button = event.target && event.target.closest
        ? event.target.closest(".confirm-cart-btn")
        : null;
    if (!button || typeof window.fbq !== "function") return;

    const card = button.closest(".product-card");
    const cardId = card && card.id ? card.id.replace(/^product-/, "") : "";
    const product = products.find(item => String(item.id) === String(cardId));
    if (!product || product.type !== "own") return;

    const quantity = Math.max(1, Number(pendingCardQuantities[String(product.id)]?.quantity) || 1);
    window.fbq("track", "AddToCart", {
        content_ids: [String(product.id)],
        content_name: product.name,
        content_type: "product",
        contents: [{id: String(product.id), quantity}],
        value: (Number(product.price) || 0) * quantity,
        currency: "INR"
    });
    console.info("[MIVQO Meta] AddToCart dispatched", product.id, quantity);
}, true);

document.addEventListener("DOMContentLoaded", updateCartCount);
updateCartCount();
