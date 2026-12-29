
const SUPABASE_URL = "https://ysufdooypagdusicjrfv.supabase.co";
const SUPABASE_KEY = "sb_publishable_gIRNdakUJshJhb3UGzu4sg_e0GLMcsO";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const $ = id => document.getElementById(id);

// STATUS
function showStatus(message, isError = false) {
    $("status").textContent = message;
    $("status").style.color = isError ? "#c0392b" : "#16834a";
}

function showCategoryStatus(message, isError = false) {
    $("categoryStatus").textContent = message;
    $("categoryStatus").style.color = isError ? "#c0392b" : "#16834a";
}

// DASHBOARD
let dashboardLoading = false;
let authCheckRunning = false;

async function showDashboard() {
    if (dashboardLoading) return;
    dashboardLoading = true;

    $("loginSection").style.display = "none";
    $("dashboard").style.display = "grid";

    try {
        await loadCategories();
        await loadAdminProducts();
        await loadVisitorAnalytics();
        await loadSupplierOrders();
    } finally {
        dashboardLoading = false;
    }
}

function showLogin(message = "") {
    $("loginSection").style.display = "block";
    $("dashboard").style.display = "none";
    if (message) {
        let note = $("authStatus");
        if (!note) {
            note = document.createElement("p");
            note.id = "authStatus";
            note.style.color = "#c0392b";
            $("loginForm").appendChild(note);
        }
        note.textContent = message;
    }
}

// VERIFY ADMIN / RESTORE SAVED SESSION
async function verifyAdmin() {
    if (authCheckRunning) return;
    authCheckRunning = true;

    try {
        const { data: sessionData, error: sessionError } =
            await supabaseClient.auth.getSession();

        if (sessionError) throw sessionError;

        const user = sessionData?.session?.user;
        if (!user) {
            showLogin();
            return;
        }

        const { data, error } = await supabaseClient
            .from("admins")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

        if (error) throw new Error("Admin permission check failed: " + error.message);

        if (!data) {
            await supabaseClient.auth.signOut();
            showLogin("This account is not authorized as an admin.");
            return;
        }

        await showDashboard();
    } catch (error) {
        console.error("MIVQO admin session check failed:", error);
        showLogin("Could not restore admin session: " + (error.message || "Please sign in again."));
    } finally {
        authCheckRunning = false;
    }
}

// LOGIN
$("loginForm").addEventListener("submit", async event => {
    event.preventDefault();

    const button = $("loginForm").querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = "Signing in...";

    try {
        const email = $("adminEmail").value.trim();
        const password = $("adminPassword").value;

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;
        if (!data?.session || !data?.user) {
            throw new Error("Login did not create a session. Please try again.");
        }

        await verifyAdmin();
    } catch (error) {
        console.error("MIVQO admin login failed:", error);
        // Keep authentication errors generic; never reveal whether an email exists.
        showLogin("Email or password is incorrect. Please check your details and try again.");
    } finally {
        button.disabled = false;
        button.textContent = "Login";
    }
});

// LOGOUT
$("logoutBtn").addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
        alert("Logout failed: " + error.message);
        return;
    }
    showLogin();
});

// CATEGORY + SUBCATEGORY MANAGEMENT
let adminCategories = [];
async function loadCategories() {
    const categoryList = $("adminCategoryList"), categorySelect = $("productCategory"), parentSelect = $("subcategoryParent");
    categoryList.textContent = "Loading categories...";
    const { data, error } = await supabaseClient.from("categories").select("*").order("name", { ascending: true });
    if (error) { categoryList.textContent = "Could not load categories: " + error.message; return; }
    adminCategories = data || [];
    categorySelect.innerHTML = '<option value="">Select Category</option>';
    parentSelect.innerHTML = '<option value="">Select parent category</option>';
    adminCategories.forEach(category => {
        const option = document.createElement("option"); option.value = category.name; option.textContent = category.name; categorySelect.appendChild(option);
        const parent = document.createElement("option"); parent.value = category.id; parent.textContent = category.name; parentSelect.appendChild(parent);
    });
    await loadProductSubcategories();
    const { data: subs, error: subError } = await supabaseClient.from("subcategories").select("*").order("name");
    if (subError) { categoryList.textContent = "Could not load subcategories: " + subError.message; return; }
    categoryList.innerHTML = "";
    if (!adminCategories.length) { categoryList.textContent = "No categories added yet."; return; }
    adminCategories.forEach(category => {
        const group = document.createElement("div"); group.className = "admin-product"; group.style.display = "block";
        const heading = document.createElement("div"); heading.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;";
        const identity = document.createElement("div");
        const name = document.createElement("strong"); name.textContent = category.name; identity.appendChild(name);
        const remove = document.createElement("button"); remove.className = "admin-btn danger"; remove.textContent = "Delete Category"; remove.onclick = () => deleteCategory(category);
        heading.append(identity, remove); group.appendChild(heading);
        const childList = document.createElement("div"); childList.style.cssText = "margin:10px 0 0 14px;padding-left:14px;border-left:2px solid #dce9df;";
        const children = (subs || []).filter(item => String(item.category_id) === String(category.id));
        if (!children.length) { const empty = document.createElement("small"); empty.textContent = "No subcategories"; empty.style.color = "#888"; childList.appendChild(empty); }
        children.forEach(sub => {
            const line = document.createElement("div"); line.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:10px;padding:7px 0;flex-wrap:wrap;";
            const label = document.createElement("span"); label.textContent = "↳ " + sub.name;
            const del = document.createElement("button"); del.className = "admin-btn danger"; del.textContent = "Delete"; del.style.padding = "7px 12px"; del.onclick = () => deleteSubcategory(sub);
            line.append(label, del); childList.appendChild(line);
        });
        group.appendChild(childList); categoryList.appendChild(group);
    });
}
async function loadProductSubcategories(selected = "") {
    const select = $("productSubcategory");
    const category = adminCategories.find(item => item.name === $("productCategory").value);
    select.innerHTML = '<option value="">No subcategory</option>';
    if (!category) { select.disabled = true; return; }
    const { data, error } = await supabaseClient.from("subcategories").select("name").eq("category_id", category.id).order("name");
    if (error) { showCategoryStatus("Could not load subcategories: " + error.message, true); select.disabled = true; return; }
    (data || []).forEach(item => { const option = document.createElement("option"); option.value = item.name; option.textContent = item.name; select.appendChild(option); });
    select.disabled = false; select.value = selected || "";
}
$("productCategory").addEventListener("change", () => loadProductSubcategories());

function updateReturnPolicyFields() {
    const available = $("productReturnStatus").value === "yes";
    $("returnDaysGroup").hidden = !available;
    $("customReturnDaysGroup").hidden = !available || $("productReturnDays").value !== "custom";
}
$("productReturnStatus").addEventListener("change", updateReturnPolicyFields);
$("productReturnDays").addEventListener("change", updateReturnPolicyFields);
updateReturnPolicyFields();
$("categoryForm").addEventListener("submit", async event => {
    event.preventDefault(); const name = $("newCategoryName").value.trim();
    if (!name) return showCategoryStatus("Please enter a category name.", true);
    const { data: existing, error: checkError } = await supabaseClient.from("categories").select("id").ilike("name", name);
    if (checkError) return showCategoryStatus(checkError.message, true);
    if (existing?.length) return showCategoryStatus("This category already exists.", true);
    const submit = event.submitter; if (submit) { submit.disabled = true; submit.textContent = "Saving..."; }
    try {
        const { error } = await supabaseClient.from("categories").insert({ name });
        if (error) throw error;
        $("newCategoryName").value = "";
        showCategoryStatus("Category added successfully!"); await loadCategories();
    } catch (error) { showCategoryStatus("Category could not be saved: " + error.message, true); }
    finally { if (submit) { submit.disabled = false; submit.textContent = "Add Category +"; } }
});
$("addSubcategoryBtn").addEventListener("click", async () => {
    const categoryId = $("subcategoryParent").value, name = $("newSubcategoryName").value.trim();
    if (!categoryId) return showCategoryStatus("Select a parent category first.", true);
    if (!name) return showCategoryStatus("Enter a subcategory name.", true);
    const { data: existing, error: checkError } = await supabaseClient.from("subcategories").select("id").eq("category_id", Number(categoryId)).ilike("name", name);
    if (checkError) return showCategoryStatus(checkError.message, true);
    if (existing?.length) return showCategoryStatus("This subcategory already exists under that category.", true);
    const { error } = await supabaseClient.from("subcategories").insert({ category_id: Number(categoryId), name });
    if (error) return showCategoryStatus(error.message, true);
    $("newSubcategoryName").value = ""; showCategoryStatus("Subcategory added successfully!"); await loadCategories();
});
async function deleteSubcategory(sub) {
    const parent = adminCategories.find(category => String(category.id) === String(sub.category_id));
    const { data: used, error: checkError } = await supabaseClient.from("products").select("id")
        .eq("category", parent?.name || "").eq("subcategory", sub.name).limit(1);
    if (checkError) return alert("Could not check products: " + checkError.message);
    if (used?.length) return alert("This subcategory is used by a product. Change that product's subcategory before deleting it.");
    if (!confirm(`Delete subcategory "${sub.name}"?`)) return;
    const { error } = await supabaseClient.from("subcategories").delete().eq("id", sub.id);
    if (error) return alert("Subcategory delete failed: " + error.message);
    showCategoryStatus("Subcategory deleted successfully!"); await loadCategories();
}
async function deleteCategory(category) {
    const { data: used, error: checkError } = await supabaseClient.from("products").select("id").eq("category", category.name).limit(1);
    if (checkError) return alert("Could not check products: " + checkError.message);
    if (used?.length) return alert("This category is being used by a product. Change that product's category before deleting it.");
    if (!confirm(`Delete category "${category.name}" and its subcategories?`)) return;
    const { error } = await supabaseClient.from("categories").delete().eq("id", category.id);
    if (error) return alert("Category delete failed: " + error.message);
    showCategoryStatus("Category deleted successfully!"); await loadCategories();
}

// PRODUCT LINK + CUSTOMER SHARING
function getAdminProductLink(product) {
    return "https://mivqo.github.io/product.html?id=" + encodeURIComponent(product.id);
}

function createProductShareMessage(product) {
  return `✨ *NEW ARRIVAL at MIVQO!* ✨

Hey! 👋 We have something special for you.

🛍️ *${product.name}*
💰 Price: ₹${product.price}

Be among the first to check it out!
👉 Shop now:
${getAdminProductLink(product)}

🌐 Explore more: https://mivqo.github.io/
📸 Follow us on Instagram: https://www.instagram.com/_mivqo_?jplx=ejRnZWdoMTRjcXFl

*Discover. Explore. Shop.*
— Team MIVQO
`;
}

async function copyProductLink(product) {
    const link = getAdminProductLink(product);
    try {
        await navigator.clipboard.writeText(link);
        alert("Product link copied! You can now share it with your customer.");
    } catch (error) {
        window.prompt("Copy this product link:", link);
    }
}

function shareProductOnWhatsApp(product) {
    const message = createProductShareMessage(product);
    const whatsappUrl = "https://wa.me/?text=" + encodeURIComponent(message);
    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
}

// LOAD PRODUCTS
async function loadAdminProducts() {
    $("adminProductList").textContent = "Loading...";

    const { data, error } = await supabaseClient
        .from("products")
        .select("*")
        .eq("product_type", "own")
        .order("created_at", { ascending: false });

    if (error) {
        $("adminProductList").textContent = error.message;
        return;
    }

    const supplierRows = data?.length ? await supabaseClient.from("product_supplier_private")
        .select("product_id,supplier_name,supplier_phone,supplier_cost,supplier_shipping,supplier_note")
        .in("product_id", data.map(product => product.id)) : { data: [], error: null };
    if (supplierRows.error) {
        $("adminProductList").textContent = "Could not load private supplier details: " + supplierRows.error.message;
        return;
    }
    const supplierByProduct = new Map((supplierRows.data || []).map(row => [String(row.product_id), row]));
    data = (data || []).map(product => ({ ...product, ...(supplierByProduct.get(String(product.id)) || {}) }));

    $("adminProductList").innerHTML = "";

    if (!data || data.length === 0) {
        $("adminProductList").textContent = "No products found.";
        return;
    }

    data.forEach(product => {
        const row = document.createElement("div");
        row.className = "admin-product";

        const info = document.createElement("div");
        info.style.display = "flex";
        info.style.alignItems = "center";
        info.style.gap = "12px";

        const img = document.createElement("img");
        img.src = product.image_url ||
            "https://placehold.co/100x100?text=Product";
        img.alt = product.image_alt || product.name;

        const details = document.createElement("div");

        const name = document.createElement("strong");
        name.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = "₹" + product.price;
        details.append(name, price);
        if (product.is_sold_out) {
            const status = document.createElement("span");
            status.textContent = "SOLD OUT";
            status.style.cssText = "display:inline-block;margin-top:5px;padding:4px 8px;background:#171717;color:#fff;font-size:10px;font-weight:800;letter-spacing:1px;border-radius:4px;";
            details.appendChild(status);
        }
        info.append(img, details);

        const actions = document.createElement("div");
        actions.className = "admin-actions";

        const edit = document.createElement("button");
        edit.className = "admin-btn";
        edit.textContent = "Edit";
        edit.onclick = () => editProduct(product);

        const availability = document.createElement("button");
        availability.className = "admin-btn " + (product.is_sold_out ? "secondary" : "");
        availability.textContent = product.is_sold_out ? "Mark Available" : "Mark Sold Out";
        availability.onclick = async () => {
            availability.disabled = true;
            const { error } = await supabaseClient.from("products")
                .update({ is_sold_out: !product.is_sold_out }).eq("id", product.id);
            if (error) {
                alert("Could not update availability: " + error.message);
                availability.disabled = false;
                return;
            }
            await loadAdminProducts();
        };

        const share = document.createElement("button");
        share.className = "admin-btn";
        share.textContent = "Share on WhatsApp";
        share.style.background = "#16834a";
        share.onclick = () => shareProductOnWhatsApp(product);

        const copyLink = document.createElement("button");
        copyLink.className = "admin-btn secondary";
        copyLink.textContent = "Copy Link";
        copyLink.onclick = () => copyProductLink(product);

        const remove = document.createElement("button");
        remove.className = "admin-btn danger";
        remove.textContent = "Delete";
        remove.onclick = () => deleteProduct(product);

        actions.append(edit, availability, share, copyLink, remove);
        row.append(info, actions);

        $("adminProductList").append(row);
    });
}

// IMAGE OPTIMIZATION + PARALLEL UPLOAD
async function optimizeProductImage(file) {
    // Keep already-small images unchanged to avoid unnecessary processing.
    if (file.size <= 350 * 1024) return file;

    try {
        const bitmap = await createImageBitmap(file);
        const maxDimension = 1600;
        const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
        const width = Math.max(1, Math.round(bitmap.width * scale));
        const height = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d", { alpha: true });
        context.drawImage(bitmap, 0, 0, width, height);
        bitmap.close();

        const blob = await new Promise(resolve =>
            canvas.toBlob(resolve, "image/webp", 0.82)
        );
        if (!blob || blob.size >= file.size) return file;

        const baseName = file.name.replace(/\.[^.]+$/, "");
        return new File([blob], baseName + ".webp", {
            type: "image/webp",
            lastModified: Date.now()
        });
    } catch (error) {
        console.warn("Image optimization skipped:", error);
        return file;
    }
}

async function uploadImage(file) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const filePath = `${Date.now()}-${crypto.randomUUID()}-${safeName}`;

    const { error } = await supabaseClient.storage
        .from("product-images")
        .upload(filePath, file, {
            cacheControl: "31536000",
            contentType: file.type,
            upsert: false
        });

    if (error) throw error;

    const { data } = supabaseClient.storage
        .from("product-images")
        .getPublicUrl(filePath);

    return data.publicUrl;
}

let editingImageUrls = [];
let selectedImageFiles = [];

function renderImagePreviews(urls) {
    const preview = $("imagePreview");
    preview.innerHTML = "";

    (urls || []).forEach((url, index) => {
        const item = document.createElement("div");
        item.className = "image-preview-item" + (index === 0 ? " is-main" : "");

        const img = document.createElement("img");
        img.src = url;
        img.alt = `Product image ${index + 1}`;

        if (index === 0) {
            const label = document.createElement("span");
            label.className = "main-image-label";
            label.textContent = "MAIN IMAGE";
            item.appendChild(label);
        }

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "remove-image";
        remove.textContent = "×";
        remove.title = "Remove image";
        remove.onclick = () => {
            editingImageUrls.splice(index, 1);
            renderImagePreviews(editingImageUrls);
        };
        item.appendChild(img);

        if (index > 0) {
            const makeMain = document.createElement("button");
            makeMain.type = "button";
            makeMain.className = "make-main-image";
            makeMain.textContent = "Set as main";
            makeMain.onclick = () => {
                const [chosen] = editingImageUrls.splice(index, 1);
                editingImageUrls.unshift(chosen);
                renderImagePreviews(editingImageUrls);
            };
            item.appendChild(makeMain);
        }

        item.appendChild(remove);
        preview.appendChild(item);
    });
}

function renderSelectedFilePreviews(files) {
    const preview = $("imagePreview");
    preview.innerHTML = "";

    files.forEach((file, index) => {
        const item = document.createElement("div");
        item.className = "image-preview-item" + (index === 0 ? " is-main" : "");
        const img = document.createElement("img");
        img.src = URL.createObjectURL(file);
        img.alt = `Selected image ${index + 1}`;
        item.appendChild(img);

        if (index === 0) {
            const label = document.createElement("span");
            label.className = "main-image-label";
            label.textContent = "MAIN IMAGE";
            item.appendChild(label);
        } else {
            const makeMain = document.createElement("button");
            makeMain.type = "button";
            makeMain.className = "make-main-image";
            makeMain.textContent = "Set as main";
            makeMain.onclick = () => {
                const [chosen] = selectedImageFiles.splice(index, 1);
                selectedImageFiles.unshift(chosen);
                renderSelectedFilePreviews(selectedImageFiles);
            };
            item.appendChild(makeMain);
        }
        preview.appendChild(item);
    });
}

const imageDropZone = $("imageDropZone");
const productImageInput = $("productImages");

["dragenter", "dragover"].forEach(eventName => {
    imageDropZone.addEventListener(eventName, event => {
        event.preventDefault();
        event.stopPropagation();
        imageDropZone.classList.add("is-dragover");
    });
});
["dragleave", "dragend"].forEach(eventName => {
    imageDropZone.addEventListener(eventName, event => {
        event.preventDefault();
        event.stopPropagation();
        if (!imageDropZone.contains(event.relatedTarget)) imageDropZone.classList.remove("is-dragover");
    });
});
imageDropZone.addEventListener("drop", event => {
    event.preventDefault();
    event.stopPropagation();
    imageDropZone.classList.remove("is-dragover");
    const droppedFiles = Array.from(event.dataTransfer?.files || []);
    const imageFiles = droppedFiles.filter(file => ["image/jpeg", "image/png", "image/webp"].includes(file.type));
    if (!imageFiles.length) { showStatus("Please drop JPG, PNG or WEBP image files.", true); return; }
    if (imageFiles.some(file => file.size > 5 * 1024 * 1024)) { showStatus("Each image must be 5 MB or smaller.", true); return; }

    // Append newly dropped images to the files already selected instead of replacing them.
    const combinedFiles = [...selectedImageFiles];
    imageFiles.forEach(file => {
        const alreadyAdded = combinedFiles.some(existing =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified === file.lastModified
        );
        if (!alreadyAdded) combinedFiles.push(file);
    });

    if (combinedFiles.length > 8) {
        showStatus("You can upload up to 8 images in total. Remove an image before adding more.", true);
        return;
    }

    const transfer = new DataTransfer();
    combinedFiles.forEach(file => transfer.items.add(file));
    productImageInput.files = transfer.files;
    productImageInput.dispatchEvent(new Event("change", { bubbles: true }));
});

productImageInput.addEventListener("change", () => {
    const files = Array.from($("productImages").files || []);
    if (files.length > 8) {
        $("productImages").value = "";
        selectedImageFiles = [];
        showStatus("You can upload up to 8 images.", true);
        return;
    }

    selectedImageFiles = files;
    if (files.length) renderSelectedFilePreviews(selectedImageFiles);
    else renderImagePreviews(editingImageUrls);

    $("imageNote").textContent = files.length
        ? `${files.length} image(s) selected. Tap “Set as main” to choose the first image. These images replace the current gallery.`
        : "Choose multiple images from your device.";
});

// ADD / UPDATE PRODUCT
$("productForm").addEventListener("submit", async event => {
    event.preventDefault();

    const saveButton = $("saveBtn");
    saveButton.disabled = true;
    showStatus("Saving product...");

    try {
        const id = $("productId").value;
        const files = [...selectedImageFiles];

        if (files.length > 8) {
            throw new Error("You can upload up to 8 images.");
        }

        let imageUrls = [...editingImageUrls];

        if (files.length) {
            imageUrls = [];
            for (const file of files) {
                if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                    throw new Error("Only JPG, PNG and WEBP images are supported.");
                }
                if (file.size > 5 * 1024 * 1024) {
                    throw new Error("Each image must be 5 MB or smaller.");
                }
            }

            showStatus("Optimizing images...");
            const optimizedFiles = await Promise.all(files.map(optimizeProductImage));
            let uploadedCount = 0;
            const uploadedUrls = new Array(optimizedFiles.length);

            showStatus(`Uploading 0/${optimizedFiles.length} images...`);
            await Promise.all(optimizedFiles.map(async (file, index) => {
                uploadedUrls[index] = await uploadImage(file);
                uploadedCount += 1;
                showStatus(`Uploading ${uploadedCount}/${optimizedFiles.length} images...`);
            }));
            imageUrls = uploadedUrls;
        }

        const product = {
            name: $("productName").value.trim(),
            price: Number($("productPrice").value),
            category: $("productCategory").value,
            subcategory: $("productSubcategory").value || null,
            description: $("productDescription").value.trim(),
            payment_mode: $("productPaymentMode").value || "cod",
            return_available: $("productReturnStatus").value === "yes",
            return_days: $("productReturnStatus").value !== "yes" ? null :
                ($("productReturnDays").value === "custom" ? Number($("customReturnDays").value) : Number($("productReturnDays").value)),
            return_conditions: $("productReturnStatus").value === "yes" ? ($("productReturnConditions").value.trim() || null) : null,
            product_type: "own",
            is_sold_out: $("productSoldOut").checked,
            image_url: imageUrls[0] || null,
            image_urls: imageUrls,
            variants: {
                sizes: $("productSizes").value.split(",").map(v => v.trim()).filter(Boolean),
                colors: $("productColors").value.split(",").map(v => v.trim()).filter(Boolean)
            },
            is_active: true,
            seo_title: $("seoTitle").value.trim() || null,
            seo_description: $("seoDescription").value.trim() || null,
            seo_keywords: $("seoKeywords").value.trim() || null,
            image_alt: $("imageAlt").value.trim() || null
        };
        const supplierDetails = {
            product_id: id || null,
            supplier_name: $("supplierName").value.trim() || null,
            supplier_phone: $("supplierPhone").value.trim() || null,
            supplier_cost: $("supplierCost").value.trim() === "" ? null : Number($("supplierCost").value),
            supplier_shipping: $("supplierShipping").value.trim() === "" ? 0 : Number($("supplierShipping").value),
            supplier_note: $("supplierNote").value.trim() || null,
            updated_at: new Date().toISOString()
        };
        if ((supplierDetails.supplier_cost !== null && (!Number.isFinite(supplierDetails.supplier_cost) || supplierDetails.supplier_cost < 0)) ||
            !Number.isFinite(supplierDetails.supplier_shipping) || supplierDetails.supplier_shipping < 0) {
            throw new Error("Enter valid supplier prices.");
        }

        if (!product.category) throw new Error("Please select a category.");
        if (product.return_available && (!Number.isInteger(product.return_days) || product.return_days < 1 || product.return_days > 365)) {
            throw new Error("Enter a valid return period between 1 and 365 days.");
        }
        let result, savedProductId = id;
        if (id) {
            result = await supabaseClient.from("products").update(product).eq("id", id);
        } else {
            result = await supabaseClient.from("products").insert(product).select("id").single();
            if (!result.error) savedProductId = result.data.id;
        }
        if (result.error) throw result.error;
        supplierDetails.product_id = savedProductId;
        const { error: supplierError } = await supabaseClient.from("product_supplier_private")
            .upsert(supplierDetails, { onConflict: "product_id" });
        if (supplierError) throw supplierError;

        showStatus(id ? "Product updated successfully!" : "Product added successfully!");
        resetForm();
        await loadAdminProducts();

    } catch (error) {
        showStatus(error.message, true);
    } finally {
        saveButton.disabled = false;
    }
});

// EDIT PRODUCT
function editProduct(product) {
    setAdminView("add-product");
    $("productId").value = product.id;
    $("productName").value = product.name;
    $("productPrice").value = product.price;
    $("productSoldOut").checked = product.is_sold_out === true;
    $("productCategory").value = product.category || "";
    loadProductSubcategories(product.subcategory || "");
    $("productDescription").value = product.description || "";
    $("productPaymentMode").value = product.payment_mode || "cod";
    $("productReturnStatus").value = product.return_available === false ? "no" : "yes";
    $("productReturnDays").value = [3, 6, 7, 10, 15, 30].includes(Number(product.return_days)) ? String(product.return_days) : "custom";
    $("customReturnDays").value = product.return_days && ![3, 6, 7, 10, 15, 30].includes(Number(product.return_days)) ? product.return_days : "";
    $("productReturnConditions").value = product.return_conditions || "";
    $("supplierName").value = product.supplier_name || "";
    $("supplierPhone").value = product.supplier_phone || "";
    $("supplierCost").value = product.supplier_cost ?? "";
    $("supplierShipping").value = product.supplier_shipping ?? 0;
    $("supplierNote").value = product.supplier_note || "";
    updateReturnPolicyFields();
    $("productSizes").value = Array.isArray(product.variants?.sizes) ? product.variants.sizes.join(", ") : "";
    $("productColors").value = Array.isArray(product.variants?.colors) ? product.variants.colors.join(", ") : "";

    $("seoTitle").value = product.seo_title || "";
    $("seoDescription").value = product.seo_description || "";
    $("seoKeywords").value = product.seo_keywords || "";
    $("imageAlt").value = product.image_alt || "";

    $("productImages").value = "";
    selectedImageFiles = [];
    editingImageUrls = Array.isArray(product.image_urls) && product.image_urls.length
        ? [...product.image_urls]
        : (product.image_url ? [product.image_url] : []);
    renderImagePreviews(editingImageUrls);

    $("imageNote").textContent = editingImageUrls.length
        ? `${editingImageUrls.length} current image(s). Select new files to replace the gallery, or remove individual images above.`
        : "No current images.";

    $("formTitle").textContent = "Edit Product";
    $("saveBtn").textContent = "Update Product";
    $("cancelEditBtn").style.display = "inline-block";
    window.scrollTo({ top: 0, behavior: "smooth" });
}

// RESET FORM
function resetForm() {
    $("productForm").reset();
    $("productReturnStatus").value = "yes";
    $("productReturnDays").value = "6";
    $("customReturnDays").value = "";
    $("productReturnConditions").value = "";
    $("supplierName").value = "";
    $("supplierPhone").value = "";
    $("supplierCost").value = "";
    $("supplierShipping").value = "0";
    $("supplierNote").value = "";
    updateReturnPolicyFields();
    $("productId").value = "";
    $("productSoldOut").checked = false;
    $("productSubcategory").innerHTML = '<option value="">No subcategory</option>';
    $("productSubcategory").disabled = true;
    editingImageUrls = [];
    selectedImageFiles = [];
    $("imagePreview").innerHTML = "";
    $("imageNote").textContent = "Choose multiple images from your device.";
    $("formTitle").textContent = "Add New Product";
    $("saveBtn").textContent = "Add Product";
    $("cancelEditBtn").style.display = "none";
}

$("cancelEditBtn").addEventListener("click", resetForm);

// DELETE PRODUCT
async function deleteProduct(product) {
    if (!confirm(`Delete "${product.name}"?`)) return;

    const { error } = await supabaseClient
        .from("products")
        .delete()
        .eq("id", product.id);

    if (error) {
        alert("Delete failed: " + error.message);
        return;
    }

    alert("Product deleted successfully.");
    await loadAdminProducts();
}


// ===================================
// MIVQO VISITOR ANALYTICS
// ===================================

// FETCH ALL VISITOR RECORDS
async function getAllVisitorRecords() {
    const allRecords = [];
    const pageSize = 1000;
    let from = 0;

    while (true) {
        const { data, error } = await supabaseClient
            .from("site_visits")
            .select("id, visitor_id, page_path, product_id, visited_at")
            .order("visited_at", { ascending: false })
            .range(from, from + pageSize - 1);

        if (error) throw error;

        allRecords.push(...(data || []));

        if (!data || data.length < pageSize) break;

        from += pageSize;
    }

    return allRecords;
}

// LOCAL DATE BOUNDARIES
function getLocalDayRange(date = new Date()) {
    const start = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
    );

    const end = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() + 1
    );

    return {
        start: start.getTime(),
        end: end.getTime()
    };
}

function safeText(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// LOAD VISITOR DASHBOARD
async function loadVisitorAnalytics() {
    const report = $("visitorReport");
    const productViews = $("productViews");

    report.textContent = "Loading visitor reports...";
    productViews.textContent = "Loading product views...";

    try {
        const visits = await getAllVisitorRecords();

        const uniqueIds = new Set(
            visits.map(v => v.visitor_id).filter(Boolean)
        );

        const todayRange = getLocalDayRange();

        const todayRecords = visits.filter(v => {
            const time = new Date(v.visited_at).getTime();
            return time >= todayRange.start && time < todayRange.end;
        });

        const todayUnique = new Set(
            todayRecords.map(v => v.visitor_id).filter(Boolean)
        );

        $("totalVisits").textContent = visits.length.toLocaleString();
        $("uniqueVisitors").textContent = uniqueIds.size.toLocaleString();
        $("todayVisitors").textContent = todayUnique.size.toLocaleString();
        $("todayVisits").textContent = todayRecords.length.toLocaleString();

        await loadVisitorReport(visits);
        await loadProductViews(visits);

    } catch (error) {
        report.textContent = "Could not load visitor data: " + error.message;
        productViews.textContent = "Could not load product views.";
        console.error("Visitor analytics error:", error);
    }
}

// MONTHLY + DAILY VISITOR REPORT
async function loadVisitorReport(existingVisits = null) {
    const report = $("visitorReport");
    report.textContent = "Loading reports...";

    try {
        const visits = existingVisits || await getAllVisitorRecords();

        const startValue = $("visitorStartDate").value;
        const endValue = $("visitorEndDate").value;

        let filtered = visits;

        if (startValue) {
            const start = new Date(startValue + "T00:00:00").getTime();

            filtered = filtered.filter(v =>
                new Date(v.visited_at).getTime() >= start
            );
        }

        if (endValue) {
            const end = new Date(endValue + "T00:00:00");
            end.setDate(end.getDate() + 1);

            filtered = filtered.filter(v =>
                new Date(v.visited_at).getTime() < end.getTime()
            );
        }

        const daily = {};
        const monthly = {};

        filtered.forEach(v => {
            const date = new Date(v.visited_at);

            const dayKey = [
                date.getFullYear(),
                String(date.getMonth() + 1).padStart(2, "0"),
                String(date.getDate()).padStart(2, "0")
            ].join("-");

            const monthKey = dayKey.substring(0, 7);

            if (!daily[dayKey]) {
                daily[dayKey] = {
                    visits: 0,
                    visitors: new Set()
                };
            }

            if (!monthly[monthKey]) {
                monthly[monthKey] = {
                    visits: 0,
                    visitors: new Set()
                };
            }

            daily[dayKey].visits++;
            monthly[monthKey].visits++;

            if (v.visitor_id) {
                daily[dayKey].visitors.add(v.visitor_id);
                monthly[monthKey].visitors.add(v.visitor_id);
            }
        });

        const dailyRows = Object.keys(daily).sort().reverse();
        const monthlyRows = Object.keys(monthly).sort().reverse();

        if (dailyRows.length === 0) {
            report.textContent = "No visitor records found for this period.";
            return;
        }

        let html = `
            <h3>Monthly Visitor Report</h3>
            <div class="visitor-table-wrap">
            <table class="visitor-report-table">
                <thead>
                    <tr>
                        <th>Month</th>
                        <th>Total Visits</th>
                        <th>Unique Visitors</th>
                    </tr>
                </thead>
                <tbody>
        `;

        monthlyRows.forEach(key => {
            const [year, month] = key.split("-");

            const monthName = new Date(
                Number(year),
                Number(month) - 1
            ).toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric"
            });

            html += `
                <tr>
                    <td>${safeText(monthName)}</td>
                    <td>${monthly[key].visits.toLocaleString()}</td>
                    <td>${monthly[key].visitors.size.toLocaleString()}</td>
                </tr>
            `;
        });

        html += `
                </tbody>
            </table>
            </div>

            <h3 style="margin-top:25px;">Daily Visitor Report</h3>
            <div class="visitor-table-wrap">
            <table class="visitor-report-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Total Visits</th>
                        <th>Unique Visitors</th>
                    </tr>
                </thead>
                <tbody>
        `;

        dailyRows.forEach(key => {
            html += `
                <tr>
                    <td>${safeText(key)}</td>
                    <td>${daily[key].visits.toLocaleString()}</td>
                    <td>${daily[key].visitors.size.toLocaleString()}</td>
                </tr>
            `;
        });

        html += `
                </tbody>
            </table>
            </div>
        `;

        report.innerHTML = html;

    } catch (error) {
        report.textContent = "Report error: " + error.message;
    }
}

// PRODUCT-WISE VIEWS
async function loadProductViews(visits) {
    const container = $("productViews");

    const counts = {};

    visits.forEach(v => {
        if (v.product_id) {
            counts[v.product_id] = (counts[v.product_id] || 0) + 1;
        }
    });

    const productIds = Object.keys(counts);

    if (productIds.length === 0) {
        container.textContent = "No product views recorded yet.";
        return;
    }

    const { data: products, error } = await supabaseClient
        .from("products")
        .select("id, name")
        .in("id", productIds);

    if (error) {
        container.textContent =
            "Could not load product names: " + error.message;
        return;
    }

    const names = {};

    (products || []).forEach(p => {
        names[p.id] = p.name;
    });

    const sorted = productIds.sort((a, b) => counts[b] - counts[a]);

    let html = `
        <div class="visitor-table-wrap">
        <table class="visitor-report-table">
            <thead>
                <tr>
                    <th>Product</th>
                    <th>Total Views</th>
                </tr>
            </thead>
            <tbody>
    `;

    sorted.forEach(id => {
        html += `
            <tr>
                <td>${safeText(names[id] || "Deleted / unavailable product")}</td>
                <td>${counts[id].toLocaleString()}</td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
        </div>
    `;

    container.innerHTML = html;
}

// APPLY CUSTOM DATE FILTER
$("filterVisitorsBtn").addEventListener("click", async () => {
    const start = $("visitorStartDate").value;
    const end = $("visitorEndDate").value;

    if (start && end && start > end) {
        alert("From Date cannot be later than To Date.");
        return;
    }

    await loadVisitorReport();
});

// ALL DATES
$("allVisitorsBtn").addEventListener("click", async () => {
    $("visitorStartDate").value = "";
    $("visitorEndDate").value = "";

    await loadVisitorReport();
});


// ADMIN-ONLY SUPPLIER NOTES — stored on each order, never rendered on customer pages.
const supplierMoney = value => "₹" + Number(value || 0).toLocaleString("en-IN");
async function loadSupplierOrders() {
    const container = $("supplierOrdersList");
    if (!container) return;
    container.textContent = "Loading orders…";
    const { data, error } = await supabaseClient.from("orders")
        .select("id,order_number,customer_name,customer_phone,total_amount,created_at,items,supplier_name,supplier_phone,supplier_cost,supplier_shipping,supplier_note")
        .order("created_at", { ascending: false });
    if (error) { container.textContent = "Could not load orders: " + error.message; return; }
    if (!data?.length) { container.textContent = "No orders found yet."; return; }
    container.innerHTML = data.map(order => {
        const id = String(order.id).replace(/[^a-zA-Z0-9_-]/g, "");
        const items = Array.isArray(order.items) ? order.items.map(item => (item.name || item.product_name || "Product") + " × " + (item.quantity || 1)).join(", ") : "—";
        const cost = order.supplier_cost == null ? "" : Number(order.supplier_cost);
        const shipping = Number(order.supplier_shipping || 0);
        const margin = Number(order.total_amount || 0) - Number(cost || 0) - shipping;
        return '<article class="supplier-order-card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><strong>' + safeText(order.order_number || "Order") + '</strong><div class="supplier-order-meta">' + safeText(new Date(order.created_at).toLocaleString("en-IN")) + ' · ' + safeText(order.customer_name || "") + '</div></div><strong>' + supplierMoney(order.total_amount) + '</strong></div>' +
        '<p class="supplier-order-meta"><b>Products:</b> ' + safeText(items) + '<br><b>Customer:</b> ' + safeText(order.customer_phone || "—") + '</p>' +
        '<div class="supplier-order-grid"><div><label>Supplier name</label><input id="sn-name-' + id + '" value="' + safeText(order.supplier_name || "") + '" placeholder="Supplier / shop name"></div>' +
        '<div><label>Supplier WhatsApp / phone</label><input id="sn-phone-' + id + '" value="' + safeText(order.supplier_phone || "") + '" placeholder="Supplier contact"></div>' +
        '<div><label>Supplier product price (₹)</label><input id="sn-cost-' + id + '" type="number" min="0" step="0.01" value="' + (cost === "" ? "" : cost) + '" placeholder="0.00"></div>' +
        '<div><label>Shipping cost (₹)</label><input id="sn-shipping-' + id + '" type="number" min="0" step="0.01" value="' + shipping + '" placeholder="0.00"></div></div>' +
        '<label style="display:block;font-size:12px;font-weight:700;margin-top:10px">Private note</label><textarea id="sn-note-' + id + '" placeholder="Dropshipping details, product link, dispatch instructions…">' + safeText(order.supplier_note || "") + '</textarea>' +
        '<p class="supplier-order-meta">Estimated margin: <b>' + supplierMoney(margin) + '</b> (before other expenses; updates after saving)</p>' +
        '<button type="button" class="admin-btn" data-save-supplier="' + id + '" style="margin-top:8px">Save Supplier Details</button> <span class="supplier-order-meta" id="sn-msg-' + id + '"></span></article>';
    }).join("");
    container.querySelectorAll("[data-save-supplier]").forEach(button => button.addEventListener("click", async () => {
        const id = button.dataset.saveSupplier, msg = $("sn-msg-" + id);
        const costText = $("sn-cost-" + id).value, shipText = $("sn-shipping-" + id).value;
        const costValue = costText === "" ? null : Number(costText), shipValue = shipText === "" ? 0 : Number(shipText);
        if ((costValue !== null && (!Number.isFinite(costValue) || costValue < 0)) || !Number.isFinite(shipValue) || shipValue < 0) { msg.textContent = "Enter valid prices."; return; }
        button.disabled = true; msg.textContent = "Saving…";
        const { error: saveError } = await supabaseClient.from("orders").update({
            supplier_name: $("sn-name-" + id).value.trim() || null,
            supplier_phone: $("sn-phone-" + id).value.trim() || null,
            supplier_cost: costValue, supplier_shipping: shipValue,
            supplier_note: $("sn-note-" + id).value.trim() || null
        }).eq("id", id);
        button.disabled = false;
        msg.textContent = saveError ? "Save failed: " + saveError.message : "Saved";
    }));
}
const supplierRefresh = $("refreshSupplierOrders");
if (supplierRefresh) supplierRefresh.addEventListener("click", loadSupplierOrders);

// AUTH STATE
supabaseClient.auth.onAuthStateChange((event) => {
    // Do not perform Supabase requests inside this callback.
    // The explicit verifier below restores a saved session on page load.
    if (event === "SIGNED_OUT") {
        showLogin();
    }
});


/* ADMIN SECTION NAVIGATION — keeps existing forms and handlers intact */
function setAdminView(view) {
    const allowed = ["overview", "add-product", "categories", "products", "supplier-notes"];
    const selected = allowed.includes(view) ? view : "overview";
    document.querySelectorAll("#dashboard [data-admin-panel]").forEach(panel => {
        panel.hidden = panel.dataset.adminPanel !== selected;
    });
    document.querySelectorAll("#dashboard [data-admin-view]").forEach(button => {
        const active = button.dataset.adminView === selected;
        button.classList.toggle("active", active);
        button.setAttribute("aria-current", active ? "page" : "false");
    });
    const target = document.querySelector('#dashboard [data-admin-panel="' + selected + '"]');
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
}
document.querySelectorAll("#dashboard [data-admin-view]").forEach(button => {
    button.addEventListener("click", () => setAdminView(button.dataset.adminView));
});

// Open the analytics overview by default after a successful login.
setAdminView("overview");

// RESTORE SESSION WHEN THE PAGE OPENS
verifyAdmin();
