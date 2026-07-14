// --- Data State ---
let products = JSON.parse(localStorage.getItem('products')) || [];
let categories = JSON.parse(localStorage.getItem('categories')) || [
    { id: '_cat1', name: 'Electronics', desc: 'Electronic items' },
    { id: '_cat2', name: 'Clothing', desc: 'Apparel' }
];
let orders = JSON.parse(localStorage.getItem('orders')) || [];
let purchases = JSON.parse(localStorage.getItem('purchases')) || [];
let users = JSON.parse(localStorage.getItem('users')) || [];
let settings = JSON.parse(localStorage.getItem('settings')) || { shopName: 'StockSync', currency: 'USD', theme: 'light' };

// --- DOM Elements ---
// Modals
const productModal = new bootstrap.Modal(document.getElementById('productModal'));
const categoryModal = new bootstrap.Modal(document.getElementById('categoryModal'));
const orderModal = new bootstrap.Modal(document.getElementById('orderModal'));
const userModal = new bootstrap.Modal(document.getElementById('userModal'));

// Utility
function generateId() { return '_' + Math.random().toString(36).substr(2, 9); }
function formatCurrency(amount) {
    const symbol = settings.currency === 'EUR' ? '€' : settings.currency === 'KHR' ? '៛' : '$';
    return `${symbol}${parseFloat(amount).toFixed(2)}`;
}

// --- Navigation & Header Logic ---
let currentActivePage = 'dashboard';
const pageTitles = {
    'dashboard': { title: 'Dashboard', sub: 'Overview of your store' },
    'products': { title: 'Inventory', sub: 'Manage your products' },
    'category': { title: 'Categories', sub: 'Organize your inventory' },
    'order': { title: 'Orders', sub: 'Track customer orders' },
    'purchase': { title: 'Purchases', sub: 'Manage inbound stock' },
    'user': { title: 'User Management', sub: 'Manage system access' },
    'setting': { title: 'System Settings', sub: 'Configure your application' }
};

// --- Navigation (SPA Logic) ---
const navBtns = document.querySelectorAll('.nav-btn');
const pageSections = document.querySelectorAll('.page-section');

navBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Remove active class from all
        navBtns.forEach(b => b.classList.remove('active', 'text-primary'));
        navBtns.forEach(b => b.classList.add('text-muted'));
        
        // Add active class to clicked
        btn.classList.add('active');
        btn.classList.remove('text-muted');

        // Hide all pages
        pageSections.forEach(page => page.classList.add('d-none'));

        // Show target page
        const targetPage = btn.getAttribute('data-page');
        document.getElementById(`page-${targetPage}`).classList.remove('d-none');
        currentActivePage = targetPage;
        
        // Update Header
        if (pageTitles[targetPage]) {
            document.getElementById('headerTitle').textContent = pageTitles[targetPage].title;
            document.getElementById('headerSubtitle').textContent = pageTitles[targetPage].sub;
        }
        
        // Clear global search on page switch
        const searchInput = document.getElementById('globalSearchInput');
        if(searchInput.value !== '') {
            searchInput.value = '';
            // Trigger input event to reset filters
            searchInput.dispatchEvent(new Event('input'));
        }
    });
});

// --- Global Search Logic ---
document.getElementById('globalSearchInput').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    
    if (currentActivePage === 'products') {
        const filtered = products.filter(p => p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term) || p.category.toLowerCase().includes(term));
        renderProducts(filtered);
    } else if (currentActivePage === 'category') {
        const filtered = categories.filter(c => c.name.toLowerCase().includes(term) || c.desc.toLowerCase().includes(term));
        renderCategories(filtered);
    } else if (currentActivePage === 'order') {
        const filtered = orders.filter(o => o.customer.toLowerCase().includes(term) || o.id.toLowerCase().includes(term) || o.status.toLowerCase().includes(term));
        renderOrders(filtered);
    } else if (currentActivePage === 'purchase') {
        const filtered = purchases.filter(p => p.supplier.toLowerCase().includes(term) || p.id.toLowerCase().includes(term));
        renderPurchases(filtered);
    } else if (currentActivePage === 'user') {
        const filtered = users.filter(u => u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term) || u.role.toLowerCase().includes(term));
        renderUsers(filtered);
    }
});

// --- Initialize App ---
function init() {
    renderDashboard();
    renderCategories();
    renderProducts();
    renderOrders();
    renderPurchases();
    renderUsers();
    
    // Apply Settings
    document.getElementById('settingShopName').value = settings.shopName || 'StockSync';
    document.getElementById('settingCurrency').value = settings.currency || 'USD';
    document.getElementById('settingAdminName').value = settings.adminName || 'Admin User';
    document.getElementById('settingAdminRole').value = settings.adminRole || 'Administrator';

    document.querySelector('.sidebar-header span').textContent = settings.shopName || 'StockSync';
    
    // Apply Profile
    const profileName = settings.adminName || 'Admin User';
    document.getElementById('headerProfileName').textContent = profileName;
    document.getElementById('headerProfileRole').textContent = settings.adminRole || 'Administrator';
    if (settings.profileImage) {
        document.getElementById('headerProfileImg').src = settings.profileImage;
    } else {
        document.getElementById('headerProfileImg').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profileName)}&background=4F46E5&color=fff`;
    }

    applyTheme(settings.theme || 'light');
}

// --- Dashboard ---
function renderDashboard() {
    document.getElementById('totalProductsCount').textContent = products.length;
    document.getElementById('totalOrdersCount').textContent = orders.length;
    document.getElementById('totalUsersCount').textContent = users.length;
    
    const stockValue = products.reduce((acc, curr) => acc + (parseFloat(curr.price) * parseInt(curr.quantity)), 0);
    document.getElementById('totalStockValue').textContent = formatCurrency(stockValue);

    // Recent Orders
    const recentOrders = [...orders].reverse().slice(0, 5);
    const orderBody = document.getElementById('dashboardRecentOrders');
    orderBody.innerHTML = '';
    if (recentOrders.length === 0) {
        orderBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4">No recent orders</td></tr>';
    } else {
        recentOrders.forEach(o => {
            let badge = o.status === 'Delivered' ? '<span class="badge badge-delivered">Delivered</span>' : 
                        o.status === 'Shipped' ? '<span class="badge badge-shipped">Shipped</span>' : 
                        '<span class="badge badge-processing">Processing</span>';
            orderBody.innerHTML += `
                <tr>
                    <td class="ps-4 fw-medium text-dark">#${o.id.substring(1,7).toUpperCase()}</td>
                    <td>${o.customer}</td>
                    <td><span class="fw-semibold">${formatCurrency(o.amount)}</span></td>
                    <td class="pe-4">${badge}</td>
                </tr>
            `;
        });
    }

    // Low Stock Alerts
    const lowStock = products.filter(p => parseInt(p.quantity) < 10);
    const stockBody = document.getElementById('dashboardLowStock');
    stockBody.innerHTML = '';
    if (lowStock.length === 0) {
        stockBody.innerHTML = '<div class="text-center text-muted py-4">All stock levels are good!</div>';
    } else {
        lowStock.forEach(p => {
            const isOut = parseInt(p.quantity) === 0;
            const iconColor = isOut ? 'text-danger bg-danger-subtle' : 'text-warning bg-warning-subtle';
            stockBody.innerHTML += `
                <div class="d-flex align-items-center gap-3 mb-3 p-2 rounded" style="background: rgba(255,255,255,0.02); border: 1px solid var(--card-border);">
                    <div class="rounded p-2 text-warning"><i class="bi bi-exclamation-triangle-fill"></i></div>
                    <div class="flex-grow-1">
                        <div class="fw-semibold lh-1 mb-1" style="font-size:0.9rem">${p.name}</div>
                        <small class="text-muted">SKU: ${p.sku}</small>
                    </div>
                    <div class="text-end">
                        <div class="fw-bold ${isOut ? 'text-danger' : 'text-warning'}">${p.quantity}</div>
                        <small class="text-muted" style="font-size:0.7rem">Left</small>
                    </div>
                </div>
            `;
        });
    }
}

// --- Products ---
function renderProducts(data = products) {
    const tbody = document.getElementById('productTableBody');
    tbody.innerHTML = '';
    
    if (data.length === 0) {
        document.getElementById('productEmptyState').classList.remove('d-none');
        document.getElementById('productTableWrapper').classList.add('d-none');
    } else {
        document.getElementById('productEmptyState').classList.add('d-none');
        document.getElementById('productTableWrapper').classList.remove('d-none');

        data.forEach(p => {
            const qty = parseInt(p.quantity);
            let badge = qty === 0 ? '<span class="badge badge-cancelled">Out of Stock</span>' : 
                        qty < 10 ? '<span class="badge badge-processing">Low Stock</span>' : 
                        '<span class="badge badge-delivered">In Stock</span>';

            tbody.innerHTML += `
                <tr>
                    <td><div class="fw-semibold">${p.sku}</div><div class="text-muted small">ID: ${p.id.substring(1, 6)}</div></td>
                    <td><div class="fw-semibold">${p.name}</div></td>
                    <td><span class="badge badge-shipped">${p.category}</span></td>
                    <td><div class="fw-medium">${formatCurrency(p.price)}</div></td>
                    <td><div class="fw-medium">${p.quantity}</div></td>
                    <td>${badge}</td>
                    <td class="text-end">
                        <button class="btn-action edit-btn" onclick="editProduct('${p.id}')"><i class="bi bi-pencil"></i></button>
                        <button class="btn-action delete ms-1" onclick="deleteProduct('${p.id}')"><i class="bi bi-trash3"></i></button>
                    </td>
                </tr>
            `;
        });
    }
}

// Populate Category Dropdown dynamically
function populateCategoryDropdown() {
    const select = document.getElementById('productCategory');
    select.innerHTML = '<option value="" selected disabled>Select category</option>';
    categories.forEach(c => {
        select.innerHTML += `<option value="${c.name}">${c.name}</option>`;
    });
}

document.getElementById('productForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('productId').value;
    const data = {
        id: id || generateId(),
        name: document.getElementById('productName').value,
        sku: document.getElementById('productSKU').value,
        category: document.getElementById('productCategory').value,
        price: document.getElementById('productPrice').value,
        quantity: document.getElementById('productQuantity').value
    };

    if (id) {
        const idx = products.findIndex(p => p.id === id);
        if (idx > -1) products[idx] = data;
    } else {
        products.push(data);
    }
    
    localStorage.setItem('products', JSON.stringify(products));
    renderProducts();
    renderDashboard();
    productModal.hide();
    e.target.reset();
});

window.editProduct = (id) => {
    const p = products.find(x => x.id === id);
    if (p) {
        document.getElementById('productId').value = p.id;
        document.getElementById('productName').value = p.name;
        document.getElementById('productSKU').value = p.sku;
        document.getElementById('productCategory').value = p.category;
        document.getElementById('productPrice').value = p.price;
        document.getElementById('productQuantity').value = p.quantity;
        document.getElementById('productModalLabel').textContent = 'Edit Product';
        productModal.show();
    }
}

window.deleteProduct = (id) => {
    if (confirm('Delete this product?')) {
        products = products.filter(x => x.id !== id);
        localStorage.setItem('products', JSON.stringify(products));
        renderProducts();
        renderDashboard();
    }
}

document.getElementById('productModal').addEventListener('show.bs.modal', populateCategoryDropdown);
document.getElementById('productModal').addEventListener('hidden.bs.modal', () => {
    document.getElementById('productForm').reset();
    document.getElementById('productId').value = '';
    document.getElementById('productModalLabel').textContent = 'Add New Product';
});

// Search logic moved to global header

// --- Categories ---
function renderCategories(data = categories) {
    const tbody = document.getElementById('categoryTableBody');
    tbody.innerHTML = '';
    
    if (data.length === 0) {
        document.getElementById('categoryEmptyState').classList.remove('d-none');
        document.getElementById('categoryTableWrapper').classList.add('d-none');
    } else {
        document.getElementById('categoryEmptyState').classList.add('d-none');
        document.getElementById('categoryTableWrapper').classList.remove('d-none');
        data.forEach(c => {
            tbody.innerHTML += `
                <tr>
                    <td><div class="fw-semibold text-dark">${c.name}</div></td>
                    <td><div class="text-muted">${c.desc}</div></td>
                    <td class="text-end">
                        <button class="btn-action edit-btn" onclick="editCategory('${c.id}')"><i class="bi bi-pencil"></i></button>
                        <button class="btn-action delete ms-1" onclick="deleteCategory('${c.id}')"><i class="bi bi-trash3"></i></button>
                    </td>
                </tr>
            `;
        });
    }
}

document.getElementById('categoryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('categoryId').value;
    const data = {
        id: id || generateId(),
        name: document.getElementById('categoryName').value,
        desc: document.getElementById('categoryDesc').value
    };

    if (id) {
        const idx = categories.findIndex(c => c.id === id);
        if (idx > -1) categories[idx] = data;
    } else {
        categories.push(data);
    }
    
    localStorage.setItem('categories', JSON.stringify(categories));
    renderCategories();
    categoryModal.hide();
    e.target.reset();
});

window.editCategory = (id) => {
    const c = categories.find(x => x.id === id);
    if (c) {
        document.getElementById('categoryId').value = c.id;
        document.getElementById('categoryName').value = c.name;
        document.getElementById('categoryDesc').value = c.desc;
        document.getElementById('categoryModalLabel').textContent = 'Edit Category';
        categoryModal.show();
    }
}

window.deleteCategory = (id) => {
    if (confirm('Delete this category?')) {
        categories = categories.filter(x => x.id !== id);
        localStorage.setItem('categories', JSON.stringify(categories));
        renderCategories();
    }
}
document.getElementById('categoryModal').addEventListener('hidden.bs.modal', () => {
    document.getElementById('categoryForm').reset();
    document.getElementById('categoryId').value = '';
    document.getElementById('categoryModalLabel').textContent = 'Add Category';
});

// --- Orders ---
function renderOrders(data = orders) {
    const tbody = document.getElementById('orderTableBody');
    tbody.innerHTML = '';
    if (data.length === 0) {
        document.getElementById('orderEmptyState').classList.remove('d-none');
        document.getElementById('orderTableWrapper').classList.add('d-none');
    } else {
        document.getElementById('orderEmptyState').classList.add('d-none');
        document.getElementById('orderTableWrapper').classList.remove('d-none');
        data.forEach(o => {
            let badge = o.status === 'Delivered' ? '<span class="badge badge-delivered">Delivered</span>' : 
                        o.status === 'Shipped' ? '<span class="badge badge-shipped">Shipped</span>' : 
                        '<span class="badge badge-processing">Processing</span>';
            tbody.innerHTML += `
                <tr>
                    <td><div class="fw-semibold">#${o.id.substring(1, 7).toUpperCase()}</div></td>
                    <td><div class="fw-medium">${o.customer}</div></td>
                    <td><div class="fw-medium">${formatCurrency(o.amount)}</div></td>
                    <td>${badge}</td>
                    <td class="text-end" style="white-space: nowrap;">
                        <button class="btn-action" style="color: var(--gold-primary);" onclick="printInvoice('${o.id}')" title="Print Invoice"><i class="bi bi-printer"></i></button>
                        <button class="btn-action edit-btn ms-1" onclick="editOrder('${o.id}')"><i class="bi bi-pencil"></i></button>
                        <button class="btn-action delete ms-1" onclick="deleteOrder('${o.id}')"><i class="bi bi-trash3"></i></button>
                    </td>
                </tr>
            `;
        });
    }
}

document.getElementById('orderForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('orderId').value;
    const customer = document.getElementById('orderCustomer').value;
    const productSKU = document.getElementById('orderProduct').value;
    const quantity = parseInt(document.getElementById('orderQuantity').value);
    const amount = parseFloat(document.getElementById('orderAmount').value);
    const status = document.getElementById('orderStatus').value;

    if (!id) {
        // NEW ORDER: Check stock
        const productIdx = products.findIndex(p => p.sku === productSKU);
        if (productIdx === -1) return alert('Product not found!');
        if (parseInt(products[productIdx].quantity) < quantity) {
            return alert(`Not enough stock! Only ${products[productIdx].quantity} left.`);
        }
        
        // Deduct stock
        products[productIdx].quantity = parseInt(products[productIdx].quantity) - quantity;
        localStorage.setItem('products', JSON.stringify(products));

        orders.push({ id: generateId(), customer, productSKU, quantity, amount, status });
    } else {
        // EDIT ORDER: Only update status and customer
        const idx = orders.findIndex(x => x.id === id);
        if (idx > -1) {
            orders[idx].customer = customer;
            orders[idx].status = status;
        }
    }

    localStorage.setItem('orders', JSON.stringify(orders));
    renderProducts();
    renderOrders();
    renderDashboard();
    orderModal.hide();
    e.target.reset();
});

window.editOrder = (id) => {
    const o = orders.find(x => x.id === id);
    if (o) {
        document.getElementById('orderId').value = o.id;
        document.getElementById('orderCustomer').value = o.customer;
        
        populateOrderProductDropdown();
        document.getElementById('orderProduct').value = o.productSKU || '';
        document.getElementById('orderQuantity').value = o.quantity || '';
        document.getElementById('orderAmount').value = o.amount;
        document.getElementById('orderStatus').value = o.status;
        
        // Lock product & quantity fields for edits
        document.getElementById('orderProduct').disabled = true;
        document.getElementById('orderQuantity').readOnly = true;

        document.getElementById('orderModalLabel').textContent = 'Edit Order (Status Only)';
        orderModal.show();
    }
}
window.deleteOrder = (id) => {
    if (confirm('Delete order?')) {
        orders = orders.filter(x => x.id !== id);
        localStorage.setItem('orders', JSON.stringify(orders));
        renderOrders();
        renderDashboard();
    }
}

// Order Form logic
function populateOrderProductDropdown() {
    const select = document.getElementById('orderProduct');
    select.innerHTML = '<option value="" selected disabled>Select product</option>';
    products.forEach(p => {
        select.innerHTML += `<option value="${p.sku}">${p.name} (Stock: ${p.quantity}) - ${formatCurrency(p.price)}</option>`;
    });
}
function calculateOrderTotal() {
    const sku = document.getElementById('orderProduct').value;
    const qty = parseInt(document.getElementById('orderQuantity').value) || 0;
    const p = products.find(x => x.sku === sku);
    if (p) {
        document.getElementById('orderAmount').value = (p.price * qty).toFixed(2);
    } else {
        document.getElementById('orderAmount').value = '';
    }
}
document.getElementById('orderProduct').addEventListener('change', calculateOrderTotal);
document.getElementById('orderQuantity').addEventListener('input', calculateOrderTotal);
document.getElementById('orderModal').addEventListener('show.bs.modal', populateOrderProductDropdown);

document.getElementById('orderModal').addEventListener('hidden.bs.modal', () => {
    document.getElementById('orderForm').reset();
    document.getElementById('orderId').value = '';
    document.getElementById('orderProduct').disabled = false;
    document.getElementById('orderQuantity').readOnly = false;
    document.getElementById('orderModalLabel').textContent = 'Add Order';
});

window.printInvoice = (id) => {
    const o = orders.find(x => x.id === id);
    if (!o) return alert('Order not found!');
    
    let productDetails = 'Custom Product';
    let unitPrice = '';
    const p = products.find(x => x.sku === o.productSKU);
    if (p) {
        productDetails = p.name;
        unitPrice = formatCurrency(p.price);
    }
    
    const printArea = document.getElementById('invoicePrintArea');
    const date = new Date().toLocaleDateString();
    
    printArea.innerHTML = `
        <div class="invoice-header">
            <div class="invoice-title">INVOICE</div>
            <div style="text-align: right;">
                <h3 style="margin:0;">${settings.shopName}</h3>
                <small>Invoice #${o.id.substring(1, 7).toUpperCase()}</small>
            </div>
        </div>
        
        <div class="invoice-details">
            <div><strong>Billed To:</strong> ${o.customer}</div>
            <div><strong>Date:</strong> ${date}</div>
            <div><strong>Status:</strong> ${o.status}</div>
        </div>
        
        <table class="invoice-table">
            <thead>
                <tr>
                    <th>Item Description</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>${productDetails} <br><small class="text-muted">SKU: ${o.productSKU}</small></td>
                    <td>${o.quantity}</td>
                    <td>${unitPrice}</td>
                    <td>${formatCurrency(o.amount)}</td>
                </tr>
            </tbody>
        </table>
        
        <div class="invoice-total">
            Grand Total: ${formatCurrency(o.amount)}
        </div>
        
        <div class="invoice-footer">
            Thank you for your business!<br>
            ${settings.shopName}
        </div>
    `;
    
    window.print();
};

// --- Purchases ---
function renderPurchases(data = purchases) {
    const tbody = document.getElementById('purchaseTableBody');
    tbody.innerHTML = '';
    
    if (data.length === 0) {
        document.getElementById('purchaseEmptyState').classList.remove('d-none');
        document.getElementById('purchaseTableWrapper').classList.add('d-none');
    } else {
        document.getElementById('purchaseEmptyState').classList.add('d-none');
        document.getElementById('purchaseTableWrapper').classList.remove('d-none');
        data.forEach(p => {
            tbody.innerHTML += `
                <tr>
                    <td><div class="fw-semibold">#${p.id.substring(1, 7).toUpperCase()}</div></td>
                    <td><div class="text-muted">${p.date}</div></td>
                    <td><div class="fw-medium">${p.supplier}</div></td>
                    <td><div class="fw-bold">${formatCurrency(p.amount)}</div></td>
                    <td class="text-end" style="white-space: nowrap;">
                        <button class="btn-action edit-btn ms-1" onclick="editPurchase('${p.id}')"><i class="bi bi-pencil"></i></button>
                        <button class="btn-action delete ms-1" onclick="deletePurchase('${p.id}')"><i class="bi bi-trash3"></i></button>
                    </td>
                </tr>
            `;
        });
    }
}

function populatePurchaseProductDropdown() {
    const select = document.getElementById('purchaseProduct');
    select.innerHTML = '<option value="" selected disabled>Select product</option>';
    products.forEach(p => {
        select.innerHTML += `<option value="${p.sku}">${p.name} (Stock: ${p.quantity})</option>`;
    });
}

document.getElementById('purchaseModal').addEventListener('show.bs.modal', populatePurchaseProductDropdown);

document.getElementById('purchaseForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('purchaseId').value;
    const supplier = document.getElementById('purchaseSupplier').value;
    const sku = document.getElementById('purchaseProduct').value;
    const qty = parseInt(document.getElementById('purchaseQuantity').value) || 0;
    const amount = document.getElementById('purchaseAmount').value;

    const pIndex = products.findIndex(p => p.sku === sku);
    if (pIndex === -1) {
        alert("Product not found!");
        return;
    }

    if (id) {
        // Edit Purchase
        const index = purchases.findIndex(x => x.id === id);
        if (index > -1) {
            const oldPurchase = purchases[index];
            // Revert old quantity
            const oldPIndex = products.findIndex(p => p.sku === oldPurchase.productSKU);
            if (oldPIndex > -1) {
                products[oldPIndex].quantity = (parseInt(products[oldPIndex].quantity) || 0) - oldPurchase.quantity;
            }
            // Add new quantity
            products[pIndex].quantity = (parseInt(products[pIndex].quantity) || 0) + qty;
            
            purchases[index] = { ...purchases[index], supplier, productSKU: sku, quantity: qty, amount };
        }
    } else {
        // New Purchase
        purchases.unshift({
            id: '_' + Math.random().toString(36).substr(2, 9),
            date: new Date().toLocaleDateString(),
            supplier,
            productSKU: sku,
            quantity: qty,
            amount
        });
        // Add to stock
        products[pIndex].quantity = (parseInt(products[pIndex].quantity) || 0) + qty;
    }

    localStorage.setItem('purchases', JSON.stringify(purchases));
    localStorage.setItem('products', JSON.stringify(products));
    
    renderPurchases();
    renderProducts();
    renderDashboard();
    
    const modal = bootstrap.Modal.getInstance(document.getElementById('purchaseModal'));
    modal.hide();
});

window.editPurchase = (id) => {
    const p = purchases.find(x => x.id === id);
    if (p) {
        document.getElementById('purchaseId').value = p.id;
        document.getElementById('purchaseSupplier').value = p.supplier;
        populatePurchaseProductDropdown();
        document.getElementById('purchaseProduct').value = p.productSKU;
        document.getElementById('purchaseQuantity').value = p.quantity;
        document.getElementById('purchaseAmount').value = p.amount;
        
        document.getElementById('purchaseModalLabel').textContent = 'Edit Purchase';
        const modal = new bootstrap.Modal(document.getElementById('purchaseModal'));
        modal.show();
    }
};

window.deletePurchase = (id) => {
    if (confirm('Are you sure you want to delete this purchase? This will reduce the product stock.')) {
        const purchase = purchases.find(p => p.id === id);
        if (purchase) {
            // Revert stock
            const pIndex = products.findIndex(p => p.sku === purchase.productSKU);
            if (pIndex > -1) {
                products[pIndex].quantity = Math.max(0, (parseInt(products[pIndex].quantity) || 0) - purchase.quantity);
                localStorage.setItem('products', JSON.stringify(products));
            }
            
            purchases = purchases.filter(x => x.id !== id);
            localStorage.setItem('purchases', JSON.stringify(purchases));
            renderPurchases();
            renderProducts();
            renderDashboard();
        }
    }
};


// --- Users ---
function renderUsers(data = users) {
    const tbody = document.getElementById('userTableBody');
    tbody.innerHTML = '';
    if (data.length === 0) {
        document.getElementById('userEmptyState').classList.remove('d-none');
        document.getElementById('userTableWrapper').classList.add('d-none');
    } else {
        document.getElementById('userEmptyState').classList.add('d-none');
        document.getElementById('userTableWrapper').classList.remove('d-none');
        data.forEach(u => {
            tbody.innerHTML += `
                <tr>
                    <td><div class="fw-semibold text-dark">${u.name}</div></td>
                    <td><div class="text-muted">${u.email}</div></td>
                    <td><span class="badge bg-light text-dark border">${u.role}</span></td>
                    <td class="text-end">
                        <button class="btn-action edit-btn" onclick="editUser('${u.id}')"><i class="bi bi-pencil"></i></button>
                        <button class="btn-action delete ms-1" onclick="deleteUser('${u.id}')"><i class="bi bi-trash3"></i></button>
                    </td>
                </tr>
            `;
        });
    }
}

document.getElementById('userForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('userId').value;
    const data = {
        id: id || generateId(),
        name: document.getElementById('userName').value,
        email: document.getElementById('userEmail').value,
        role: document.getElementById('userRole').value
    };

    if (id) {
        const idx = users.findIndex(x => x.id === id);
        if (idx > -1) users[idx] = data;
    } else {
        users.push(data);
    }
    localStorage.setItem('users', JSON.stringify(users));
    renderUsers();
    userModal.hide();
    e.target.reset();
});

window.editUser = (id) => {
    const u = users.find(x => x.id === id);
    if (u) {
        document.getElementById('userId').value = u.id;
        document.getElementById('userName').value = u.name;
        document.getElementById('userEmail').value = u.email;
        document.getElementById('userRole').value = u.role;
        document.getElementById('userModalLabel').textContent = 'Edit User';
        userModal.show();
    }
}
window.deleteUser = (id) => {
    if (confirm('Delete user?')) {
        users = users.filter(x => x.id !== id);
        localStorage.setItem('users', JSON.stringify(users));
        renderUsers();
    }
}
document.getElementById('userModal').addEventListener('hidden.bs.modal', () => {
    document.getElementById('userForm').reset();
    document.getElementById('userId').value = '';
    document.getElementById('userModalLabel').textContent = 'Add User';
});

// --- Settings ---
document.getElementById('settingForm').addEventListener('submit', (e) => {
    e.preventDefault();
    
    const saveSettings = (imageUrl) => {
        settings = {
            ...settings,
            shopName: document.getElementById('settingShopName').value,
            currency: document.getElementById('settingCurrency').value,
            adminName: document.getElementById('settingAdminName').value,
            adminRole: document.getElementById('settingAdminRole').value
        };
        if (imageUrl !== undefined) {
            settings.profileImage = imageUrl;
        }
        localStorage.setItem('settings', JSON.stringify(settings));
        document.querySelector('.sidebar-header span').textContent = settings.shopName;
        
        const profileName = settings.adminName;
        document.getElementById('headerProfileName').textContent = profileName;
        document.getElementById('headerProfileRole').textContent = settings.adminRole;
        if (settings.profileImage) {
            document.getElementById('headerProfileImg').src = settings.profileImage;
        } else {
            document.getElementById('headerProfileImg').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profileName)}&background=4F46E5&color=fff`;
        }

        renderDashboard();
        renderProducts();
        renderOrders();
        alert('Settings saved successfully!');
    };

    const fileInput = document.getElementById('settingProfileImage');
    if (fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        if (file.size > 2 * 1024 * 1024) {
            alert('Image size must be less than 2MB');
            return;
        }
        const reader = new FileReader();
        reader.onload = (e) => saveSettings(e.target.result);
        reader.readAsDataURL(file);
    } else {
        saveSettings();
    }
});

// Logout
window.logout = () => {
    sessionStorage.removeItem('isAuthenticated'); // Fixed: Changed from localStorage to sessionStorage
    window.location.href = 'login.html';
};
// Fire init
init();
