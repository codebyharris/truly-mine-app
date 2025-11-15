// TRULY MINE Business Manager App
// Database setup using Dexie.js

const db = new Dexie('TrulyMineDB');
db.version(1).stores({
    products: '++id, name, size, category, price, cost, quantity, minStock, notes, supplier',
    sales: '++id, date, customer, total, paymentStatus, paymentMethod, items',
    materials: '++id, name, quantity, unit, costPerUnit, supplier, minStock',
    resellers: '++id, name, contact, email, commissionRate, totalSales',
    customers: '++id, name, phone, email, address, totalPurchases',
    production: '++id, date, productId, quantity, materialsUsed, costPerUnit',
    expenses: '++id, date, category, amount, description'
});

// Initialize app
let currentView = 'dashboard';
let installPromptEvent;

// Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js')
            .then(reg => console.log('Service Worker registered'))
            .catch(err => console.log('Service Worker registration failed'));
    });
}

// Install prompt
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installPromptEvent = e;
});

function installApp() {
    if (installPromptEvent) {
        installPromptEvent.prompt();
        installPromptEvent.userChoice.then((choice) => {
            if (choice.outcome === 'accepted') {
                showToast('App installed successfully!');
            }
            installPromptEvent = null;
        });
    } else {
        showToast('To install: tap Share > Add to Home Screen');
    }
}

// Initialize with sample data
async function initializeApp() {
    const productCount = await db.products.count();

    if (productCount === 0) {
        // Add sample products
        await db.products.bulkAdd([
            {
                name: 'Baccarat Rouge 540 Inspired',
                size: '50ml',
                category: 'Designer Inspired',
                price: 350,
                cost: 150,
                quantity: 25,
                minStock: 10,
                notes: 'Amber floral, woody, saffron',
                supplier: 'FragranceHub PH'
            },
            {
                name: 'Sauvage Inspired',
                size: '50ml',
                category: 'Designer Inspired',
                price: 320,
                cost: 140,
                quantity: 30,
                minStock: 10,
                notes: 'Fresh, spicy, bergamot',
                supplier: 'FragranceHub PH'
            },
            {
                name: 'Black Opium Inspired',
                size: '30ml',
                category: 'Designer Inspired',
                price: 250,
                cost: 110,
                quantity: 8,
                minStock: 10,
                notes: 'Sweet, coffee, vanilla',
                supplier: 'FragranceHub PH'
            },
            {
                name: 'Chanel No 5 Inspired',
                size: '50ml',
                category: 'Designer Inspired',
                price: 340,
                cost: 145,
                quantity: 20,
                minStock: 10,
                notes: 'Floral, aldehydic, elegant',
                supplier: 'FragranceHub PH'
            }
        ]);

        // Add sample materials
        await db.materials.bulkAdd([
            { name: '50ml Glass Bottle', quantity: 100, unit: 'pieces', costPerUnit: 25, supplier: 'PackagingSupplier', minStock: 50 },
            { name: 'Fragrance Oil', quantity: 500, unit: 'ml', costPerUnit: 2, supplier: 'FragranceHub PH', minStock: 200 },
            { name: 'Atomizer Spray', quantity: 80, unit: 'pieces', costPerUnit: 15, supplier: 'PackagingSupplier', minStock: 40 },
            { name: 'Product Labels', quantity: 200, unit: 'pieces', costPerUnit: 3, supplier: 'PrintShop', minStock: 100 }
        ]);

        // Add sample reseller
        await db.resellers.bulkAdd([
            { name: "Sarah's Boutique", contact: '09171234567', email: 'sarah@example.com', commissionRate: 15, totalSales: 0 },
            { name: "Mike's Store", contact: '09187654321', email: 'mike@example.com', commissionRate: 20, totalSales: 0 }
        ]);

        console.log('Sample data initialized');
    }

    // Load dashboard
    loadDashboard();
    loadProductsList();
    loadSalesForm();
}

// Navigation
function navigateTo(view) {
    currentView = view;

    // Hide all views
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));

    // Show selected view
    const viewId = view + 'View';
    document.getElementById(viewId)?.classList.add('active');

    // Update nav buttons
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
    event?.target?.closest('.nav-item')?.classList.add('active');

    // Update title
    const titles = {
        dashboard: 'TRULY MINE',
        inventory: 'Inventory',
        sales: 'Sales',
        reports: 'Reports',
        more: 'More Options'
    };
    document.getElementById('appTitle').textContent = titles[view] || 'TRULY MINE';

    // Load content for the view
    if (view === 'dashboard') loadDashboard();
    if (view === 'inventory') loadProductsList();
    if (view === 'sales') loadSalesForm();
    if (view === 'reports') loadReports();
}

function showView(viewName) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewName + 'View')?.classList.add('active');

    const backBtn = document.getElementById('backBtn');
    backBtn.style.display = 'block';
    backBtn.onclick = () => navigateTo(currentView);
}

// Dashboard
async function loadDashboard() {
    const products = await db.products.toArray();
    const sales = await db.sales.toArray();
    const today = new Date().toISOString().split('T')[0];

    // Calculate stats
    const inventoryValue = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);
    const todaySales = sales
        .filter(s => s.date === today)
        .reduce((sum, s) => sum + s.total, 0);
    const lowStock = products.filter(p => p.quantity <= p.minStock).length;

    const thisMonth = new Date().toISOString().slice(0, 7);
    const monthlyRevenue = sales
        .filter(s => s.date.startsWith(thisMonth))
        .reduce((sum, s) => sum + s.total, 0);

    // Update dashboard
    document.getElementById('totalInventoryValue').textContent = '₱' + inventoryValue.toLocaleString();
    document.getElementById('todaySales').textContent = '₱' + todaySales.toLocaleString();
    document.getElementById('lowStockCount').textContent = lowStock;
    document.getElementById('monthlyRevenue').textContent = '₱' + monthlyRevenue.toLocaleString();

    // Recent activity
    const recentSales = sales.slice(-5).reverse();
    const activityHtml = recentSales.length > 0
        ? recentSales.map(s => `
            <div class="activity-item">
                <i class="fas fa-shopping-cart"></i>
                <span>Sale to ${s.customer || 'Customer'} - ₱${s.total}</span>
            </div>
        `).join('')
        : '<div class="activity-item"><i class="fas fa-info-circle"></i><span>No recent activity</span></div>';

    document.getElementById('recentActivity').innerHTML = activityHtml;
}

// Products
async function loadProductsList() {
    const products = await db.products.toArray();
    const searchTerm = document.getElementById('searchProducts')?.value.toLowerCase() || '';

    const filtered = products.filter(p => 
        p.name.toLowerCase().includes(searchTerm) ||
        p.category.toLowerCase().includes(searchTerm)
    );

    const html = filtered.map(p => `
        <div class="product-card">
            <div class="product-info">
                <h3>
                    ${p.name}
                    ${p.quantity <= p.minStock ? '<span class="product-badge">Low Stock</span>' : ''}
                </h3>
                <div class="product-details">
                    ${p.size} • ${p.category} • Stock: ${p.quantity}
                </div>
            </div>
            <div class="product-price">₱${p.price}</div>
        </div>
    `).join('');

    document.getElementById('productsList').innerHTML = html || '<p>No products found</p>';
}

// Add product
document.getElementById('addProductForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const product = {
        name: document.getElementById('productName').value,
        size: document.getElementById('productSize').value,
        category: document.getElementById('productCategory').value,
        price: parseFloat(document.getElementById('productPrice').value),
        cost: parseFloat(document.getElementById('productCost').value) || 0,
        quantity: parseInt(document.getElementById('productQuantity').value),
        minStock: parseInt(document.getElementById('productMinStock').value),
        notes: document.getElementById('productNotes').value,
        supplier: document.getElementById('productSupplier').value
    };

    await db.products.add(product);
    showToast('Product added successfully!');
    e.target.reset();
    navigateTo('inventory');
});

// Sales
async function loadSalesForm() {
    const products = await db.products.toArray();
    const select = document.getElementById('saleProduct');

    if (select) {
        select.innerHTML = '<option value="">Choose product...</option>' +
            products.map(p => `<option value="${p.id}" data-price="${p.price}">${p.name} (${p.size})</option>`).join('');
    }
}

// Update sale total
document.getElementById('saleProduct')?.addEventListener('change', function() {
    const price = this.options[this.selectedIndex]?.dataset.price || 0;
    document.getElementById('salePrice').value = price;
    updateSaleTotal();
});

document.getElementById('saleQuantity')?.addEventListener('input', updateSaleTotal);

function updateSaleTotal() {
    const price = parseFloat(document.getElementById('salePrice')?.value) || 0;
    const qty = parseInt(document.getElementById('saleQuantity')?.value) || 1;
    const total = price * qty;
    document.getElementById('saleTotal').textContent = '₱' + total.toFixed(2);
}

// Submit sale
document.getElementById('newSaleForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const productId = parseInt(document.getElementById('saleProduct').value);
    const product = await db.products.get(productId);
    const quantity = parseInt(document.getElementById('saleQuantity').value);

    if (!product) {
        showToast('Please select a product');
        return;
    }

    if (product.quantity < quantity) {
        showToast('Insufficient stock!');
        return;
    }

    const sale = {
        date: new Date().toISOString().split('T')[0],
        customer: document.getElementById('saleCustomer').value || 'Walk-in',
        total: parseFloat(document.getElementById('salePrice').value) * quantity,
        paymentStatus: document.getElementById('saleStatus').value,
        paymentMethod: document.getElementById('salePayment').value,
        items: [{
            productId: product.id,
            productName: product.name,
            quantity: quantity,
            price: product.price
        }]
    };

    await db.sales.add(sale);

    // Update product quantity
    await db.products.update(productId, {
        quantity: product.quantity - quantity
    });

    showToast('Sale recorded successfully!');
    e.target.reset();
    updateSaleTotal();
    loadDashboard();
});

// Sales tabs
function showSalesTab(tab) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));

    event.target.classList.add('active');
    document.getElementById(tab + 'Tab').classList.add('active');

    if (tab === 'history') {
        filterSales();
    }
}

async function filterSales() {
    const filter = document.getElementById('dateFilter').value;
    const sales = await db.sales.toArray();
    const today = new Date().toISOString().split('T')[0];

    let filtered = sales;

    if (filter === 'today') {
        filtered = sales.filter(s => s.date === today);
    } else if (filter === 'week') {
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        filtered = sales.filter(s => s.date >= weekAgo);
    } else if (filter === 'month') {
        const thisMonth = today.slice(0, 7);
        filtered = sales.filter(s => s.date.startsWith(thisMonth));
    }

    const html = filtered.length > 0
        ? filtered.reverse().map(s => `
            <div class="sale-card">
                <div class="sale-header">
                    <span class="sale-customer">${s.customer}</span>
                    <span class="sale-date">${s.date}</span>
                </div>
                <div class="sale-total">₱${s.total.toFixed(2)}</div>
                <div class="product-details">${s.paymentMethod} • ${s.paymentStatus}</div>
            </div>
        `).join('')
        : '<p>No sales found for this period</p>';

    document.getElementById('salesHistory').innerHTML = html;
}

// Reports
async function loadReports() {
    const sales = await db.sales.toArray();
    const products = await db.products.toArray();

    const totalSales = sales.reduce((sum, s) => sum + s.total, 0);
    const totalProfit = sales.reduce((sum, s) => {
        const itemProfit = s.items.reduce((iSum, item) => {
            const product = products.find(p => p.id === item.productId);
            return iSum + ((item.price - (product?.cost || 0)) * item.quantity);
        }, 0);
        return sum + itemProfit;
    }, 0);
    const avgSale = sales.length > 0 ? totalSales / sales.length : 0;

    document.getElementById('reportTotalSales').textContent = '₱' + totalSales.toFixed(2);
    document.getElementById('reportTotalProfit').textContent = '₱' + totalProfit.toFixed(2);
    document.getElementById('reportAvgSale').textContent = '₱' + avgSale.toFixed(2);

    // Best sellers
    const productSales = {};
    sales.forEach(s => {
        s.items.forEach(item => {
            if (!productSales[item.productId]) {
                productSales[item.productId] = {
                    name: item.productName,
                    quantity: 0,
                    revenue: 0
                };
            }
            productSales[item.productId].quantity += item.quantity;
            productSales[item.productId].revenue += item.price * item.quantity;
        });
    });

    const bestSellers = Object.values(productSales)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

    const html = bestSellers.length > 0
        ? bestSellers.map(p => `
            <div class="best-seller-item">
                <div>
                    <div><strong>${p.name}</strong></div>
                    <div class="product-details">Sold: ${p.quantity} units</div>
                </div>
                <div class="product-price">₱${p.revenue.toFixed(2)}</div>
            </div>
        `).join('')
        : '<p>No sales data available</p>';

    document.getElementById('bestSellers').innerHTML = html;
}

// Export data
async function exportData() {
    const data = {
        products: await db.products.toArray(),
        sales: await db.sales.toArray(),
        materials: await db.materials.toArray(),
        resellers: await db.resellers.toArray(),
        customers: await db.customers.toArray(),
        production: await db.production.toArray(),
        exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'truly-mine-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(url);

    showToast('Data exported successfully!');
}

// Materials
async function loadMaterials() {
    const materials = await db.materials.toArray();
    const html = materials.map(m => `
        <div class="product-card">
            <div class="product-info">
                <h3>
                    ${m.name}
                    ${m.quantity <= m.minStock ? '<span class="product-badge">Low Stock</span>' : ''}
                </h3>
                <div class="product-details">${m.quantity} ${m.unit} • ₱${m.costPerUnit}/${m.unit}</div>
            </div>
            <div class="product-price">₱${(m.quantity * m.costPerUnit).toFixed(2)}</div>
        </div>
    `).join('');

    document.getElementById('materialsList').innerHTML = html || '<p>No materials found</p>';
}

// Utility functions
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function showAbout() {
    showToast('TRULY MINE Business Manager v1.0');
}

// Search
document.getElementById('searchProducts')?.addEventListener('input', loadProductsList);

// Initialize on load
window.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

// Navigation from view buttons
navigateTo('dashboard');
