// gellae-core.js
const GellaeCore = (() => {
    const KEYS = {
        CART: "gellaeCart",
        USER: "gellaeUser",
        ADDR: "gellaeAddress",
        PHONE: "gellaeContactNumber",
        NAME: "gellaeCustomerName"
    };

    const COLORS = ["Burgundy", "Black", "Lavender", "Pink", "Blue", "White", "Mint"];
    const SIZES = ["XS", "S", "M", "L", "XL"];
    const SHIPPING_FEE = 150;

    const FALLBACK_IMG =
        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='540' viewBox='0 0 400 540'%3E%3Crect width='400' height='540' fill='%23ede4da'/%3E%3Ctext x='50%25' y='47%25' dominant-baseline='middle' text-anchor='middle' font-family='Georgia, serif' font-size='22' letter-spacing='4' fill='%23581824'%3EGELLA%C3%89%3C/text%3E%3Ctext x='50%25' y='53%25' dominant-baseline='middle' text-anchor='middle' font-family='Arial, sans-serif' font-size='11' letter-spacing='2' fill='%236e6362'%3ESILHOUETTES%3C/text%3E%3C/svg%3E";

    function normalizeProduct(raw) {
        return {
            ...raw,
            desc: raw.desc || raw.description || "",
            image: normalizeImagePath(raw.image),
            inStock: raw.inStock !== false
        };
    }

    function normalizeImagePath(image) {
        if (!image) return "dresses/MINI01 (Rosette Tie Corset).jpg";
        const trimmed = String(image).trim().replace(/^\/+/, "");
        if (/^(https?:\/\/|data:)/i.test(trimmed)) return trimmed;
        return trimmed.startsWith("dresses/") ? trimmed : `dresses/${trimmed}`;
    }

    function getCart() {
        try {
            return JSON.parse(localStorage.getItem(KEYS.CART)) || [];
        } catch {
            return [];
        }
    }

    function saveCart(cart) {
        localStorage.setItem(KEYS.CART, JSON.stringify(cart));
        updateCartCount();
    }

    function getVariantKey(id, color, size) {
        return `${id}-${color || COLORS[0]}-${size || "M"}`;
    }

    function addToCart(product, color = COLORS[0], size = "M", { allowUnavailable = false } = {}) {
        const item = normalizeProduct(product);
        if (!item.inStock && !allowUnavailable) {
            showToast(`✕ ${item.name} is currently unavailable`);
            return false;
        }
        const key = getVariantKey(item.id, color, size);
        const cart = getCart();
        const existing = cart.find(entry => (entry.variantKey || getVariantKey(entry.id, entry.color, entry.size)) === key);

        if (existing) {
            existing.quantity += 1;
        } else {
            cart.push({
                id: item.id,
                variantKey: key,
                name: item.name,
                color,
                size,
                price: Number(item.price) || 0,
                image: item.image,
                quantity: 1
            });
        }

        saveCart(cart);
        showToast(`✦ ${item.name} (${color}, ${size}) added to bag`);
        return true;
    }

    function updateCartCount(selector = "#cart-count") {
        const el = document.querySelector(selector);
        if (!el) return;
        const totalQty = getCart().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
        el.textContent = totalQty;
    }

    function getUser() {
        try {
            return JSON.parse(localStorage.getItem(KEYS.USER)) || null;
        } catch {
            return null;
        }
    }

    function saveUser(user) {
        localStorage.setItem(KEYS.USER, JSON.stringify(user));
    }

    function clearUser() {
        localStorage.removeItem(KEYS.USER);
    }

    function calculateAge(birthdateStr) {
        if (!birthdateStr) return null;
        const parts = birthdateStr.split("-").map(Number);
        if (parts.length !== 3) return null;
        const [year, month, day] = parts;
        if (!year || year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null;

        const dob = new Date(year, month - 1, day);
        if (
            Number.isNaN(dob.getTime()) ||
            dob.getFullYear() !== year ||
            dob.getMonth() !== month - 1 ||
            dob.getDate() !== day
        ) {
            return null;
        }

        const today = new Date();
        let age = today.getFullYear() - year;
        const m = today.getMonth() - (month - 1);
        if (m < 0 || (m === 0 && today.getDate() < day)) age -= 1;
        return age;
    }

    function showToast(message, selector = "#toast", duration = 2800) {
        const toast = document.querySelector(selector);
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(toast._timer);
        toast._timer = setTimeout(() => toast.classList.remove("show"), duration);
    }

    function formatPeso(amount) {
        return `₱${(Number(amount) || 0).toFixed(2)}`;
    }

    function computeTotals(selectedItems, shippingFee = SHIPPING_FEE) {
        const subtotal = selectedItems.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0);
        const shipping = selectedItems.length ? shippingFee : 0;
        return { subtotal, shipping, total: subtotal + shipping };
    }

    function searchCatalog(items, query) {
        const q = String(query || "").trim().toLowerCase();
        if (!q) return [];
        return items
            .map(normalizeProduct)
            .filter(item =>
                item.id.toLowerCase().includes(q) ||
                item.name.toLowerCase().includes(q) ||
                (item.category || "").toLowerCase().includes(q) ||
                (item.designTag || "").toLowerCase().includes(q) ||
                item.desc.toLowerCase().includes(q)
            );
    }

    function bindAutoHighlightModal(items, onOpen) {
        const params = new URLSearchParams(window.location.search);
        const targetId = (params.get("highlight") || window.location.hash.replace("#", "")).trim().toUpperCase();
        if (!targetId) return;

        let attempts = 0;
        const timer = setInterval(() => {
            attempts += 1;
            const card = document.querySelector(`.product-card[data-id="${targetId}"]`) || document.getElementById(targetId);
            if (card) {
                card.scrollIntoView({ behavior: "smooth", block: "center" });
                const match = items.map(normalizeProduct).find(item => String(item.id).toUpperCase() === targetId);
                setTimeout(() => (match ? onOpen(match) : card.click()), 180);
                clearInterval(timer);
            } else if (attempts >= 20) {
                clearInterval(timer);
            }
        }, 100);
    }

    return {
        KEYS,
        COLORS,
        SIZES,
        SHIPPING_FEE,
        FALLBACK_IMG,
        normalizeProduct,
        normalizeImagePath,
        getCart,
        saveCart,
        getVariantKey,
        addToCart,
        updateCartCount,
        getUser,
        saveUser,
        clearUser,
        calculateAge,
        showToast,
        formatPeso,
        computeTotals,
        searchCatalog,
        bindAutoHighlightModal
    };
})();