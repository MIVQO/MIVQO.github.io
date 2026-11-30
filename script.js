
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

trackVisitor();

// =====================================

let products = [];
let selectedCategory = "all";

const productGrid = document.getElementById("productGrid");
const categoryFilters = document.getElementById("categoryFilters");

// PRODUCT PAGE URL
function getProductURL(id) {
    return WEBSITE_URL + "product.html?id=" + encodeURIComponent(id);
}

// LOAD PRODUCTS
async function loadProducts() {
    if (!productGrid) return;

    productGrid.innerHTML = "<p>Loading products...</p>";

    try {
        const { data, error } = await supabaseClient
            .from("products")
            .select("id,name,price,image_url,description,product_type,affiliate_url,category,seo_title,seo_description,seo_keywords,image_alt")
            .eq("is_active", true)
            .order("created_at", { ascending: false });

        if (error) throw error;

        products = (data || []).map(item => ({
            id: item.id,
            name: item.name,
            price: item.price,
            image: item.image_url ||
                "https://placehold.co/600x450/f1f8f2/16834a?text=MIVQO",
            description: item.description || "",
            type: item.product_type,
            link: item.affiliate_url || "",
            category: item.category || "",
            seoTitle: item.seo_title || "",
            seoDescription: item.seo_description || "",
            seoKeywords: item.seo_keywords || "",
            imageAlt: item.image_alt || item.name
        }));

        // Show products immediately; categories can finish loading independently.
        renderProducts(getFilteredProducts());
        loadCategories();

    } catch (error) {
        console.error("Product Loading Error:", error);
        productGrid.innerHTML =
            "<p>Unable to load products. Please refresh and try again.</p>";
    }
}

// LOAD CATEGORIES
async function loadCategories() {
    if (!categoryFilters) return;

    categoryFilters.innerHTML = "";

    const allButton = document.createElement("button");
    allButton.className = "category-btn active";
    allButton.textContent = "All Products";
    allButton.onclick = () => filterCategory("all");
    categoryFilters.appendChild(allButton);

    let categories = [];

    try {
        const { data, error } = await supabaseClient
            .from("categories")
            .select("name")
            .order("name");

        if (error) throw error;

        categories = (data || []).map(item => item.name);

    } catch (error) {
        console.warn("Category table unavailable. Using product categories.", error);

        categories = products
            .map(product => product.category)
            .filter(Boolean);
    }

    categories = [...new Set(categories)];

    categories.forEach(category => {
        const button = document.createElement("button");
        button.className = "category-btn";
        button.textContent = category;
        button.onclick = () => filterCategory(category);
        categoryFilters.appendChild(button);
    });
}

// CATEGORY FILTER
function filterCategory(category) {
    selectedCategory = category;

    document.querySelectorAll(".category-btn").forEach(button => {
        button.classList.toggle(
            "active",
            (category === "all" && button.textContent === "All Products") ||
            (category !== "all" && button.textContent === category)
        );
    });

    renderProducts(getFilteredProducts());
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

        return matchesSearch && matchesCategory;
    });
}

// DISPLAY PRODUCTS
function renderProducts(list) {
    if (!productGrid) return;

    productGrid.innerHTML = "";

    if (!list || list.length === 0) {
        productGrid.innerHTML = "<p>No products found.</p>";
        return;
    }

    list.forEach((product, index) => {
        const card = document.createElement("div");
        card.className = "product-card";
        card.id = "product-" + product.id;

        const img = document.createElement("img");
        img.alt = product.imageAlt || product.name || "MIVQO Product";
        img.decoding = "async";
        img.loading = index < 2 ? "eager" : "lazy";
        if (index === 0) img.fetchPriority = "high";
        img.src = product.image;

        img.onerror = () => {
            img.src = "https://placehold.co/600x450/f1f8f2/16834a?text=MIVQO";
        };

        const info = document.createElement("div");
        info.className = "product-info";

        const name = document.createElement("h3");
        name.textContent = product.name || "Product";

        const price = document.createElement("div");
        price.className = "product-price";
        price.textContent = "₹" + product.price;

        const button = document.createElement("button");
        button.textContent = "View Product";
        button.onclick = () => {
            window.location.href = getProductURL(product.id);
        };

        info.append(name, price, button);

        if (product.type === "own") {
            const addButton = document.createElement("button");
            addButton.className = "add-cart-btn";
            addButton.textContent = "Add to Cart";
            const quantitySelect = document.createElement("select");
            quantitySelect.className = "card-quantity";
            quantitySelect.setAttribute("aria-label", "Select quantity for " + product.name);
            for (let quantity = 1; quantity <= 10; quantity++) {
                const option = document.createElement("option");
                option.value = String(quantity);
                option.textContent = "Qty: " + quantity;
                quantitySelect.appendChild(option);
            }
            addButton.onclick = () => addToCart(product, Number(quantitySelect.value));
            info.appendChild(quantitySelect);
            info.appendChild(addButton);
        }

        card.append(img, info);

        productGrid.appendChild(card);
    });
}

// SEARCH PRODUCTS
function searchProducts() {
    renderProducts(getFilteredProducts());
}

// SHOW ALL PRODUCTS
function showAllProducts() {
    selectedCategory = "all";

    const searchInput = document.getElementById("searchInput");
    if (searchInput) searchInput.value = "";

    filterCategory("all");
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
        if (product.type === "own") {
            showCheckoutForm(product);
        } else {
            if (!product.link) {
                alert("Affiliate link is not available.");
                return;
            }

            trackMetaCustomEvent("AffiliateOutboundClick", {
                content_ids: [String(product.id)],
                content_name: product.name,
                content_type: "product",
                destination: "affiliate"
            });
            window.open(product.link, "_blank", "noopener,noreferrer");
        }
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

function addToCart(product, requestedQuantity = 1) {
    if (!product || product.type !== "own") {
        alert("Only MIVQO products can be added to the cart.");
        return;
    }

    const quantityToAdd = Math.max(1, Math.min(99, Math.floor(Number(requestedQuantity) || 1)));
    const cart = getMivqoCart();
    const existing = cart.find(item => String(item.id) === String(product.id));

    if (existing) {
        existing.quantity = Math.min(99, Number(existing.quantity || 1) + quantityToAdd);
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            image: product.image,
            quantity: quantityToAdd
        });
    }

    saveMivqoCart(cart);
    alert(quantityToAdd + " item(s) added to your cart!");
}

document.addEventListener("DOMContentLoaded", updateCartCount);
updateCartCount();
