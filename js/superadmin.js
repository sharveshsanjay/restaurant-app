// js/superadmin.js
// Super Admin Dashboard Logic

let allOrders = [];
let allMenuItems = [];
let allTables = [];
let allStaff = [];
let selectedOrders = new Set();
let revenueChart = null;
let currentSuperAdmin = null;

// Initialize super admin dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('Super Admin dashboard loading...');
    
    // Check authentication
    if (!window.auth) {
        console.error('Auth not available, redirecting to login');
        window.location.href = 'superadmin-login.html';
        return;
    }
    
    // Check if user is authenticated
    window.auth.onAuthStateChanged((user) => {
        if (user) {
            console.log('Super Admin authenticated:', user.email);
            currentSuperAdmin = user;
            
            // Verify super admin role
            if (!user.email.includes('superadmin') && !user.email.includes('owner')) {
                console.log('Not a super admin, redirecting...');
                window.location.href = 'admin.html';
                return;
            }
            
            // Show super admin info
            showSuperAdminInfo(user);
            
            // Initialize dashboard
            initializeDashboard();
            
            // Setup real-time listeners
            setupRealtimeListeners();
            
            // Update time
            updateCurrentTime();
            setInterval(updateCurrentTime, 1000);
            
        } else {
            console.log('User not authenticated, redirecting to login');
            window.location.href = 'superadmin-login.html';
        }
    });
});

function showSuperAdminInfo(user) {
    const superadminInfo = document.getElementById('superadmin-info');
    const superadminName = document.getElementById('superadmin-name');
    const superadminEmail = document.getElementById('superadmin-email');
    const footerEmail = document.getElementById('footer-waiter-email');
    
    if (superadminInfo) superadminInfo.classList.remove('hidden');
    if (superadminName) superadminName.textContent = user.displayName || 'Super Admin';
    if (superadminEmail) superadminEmail.textContent = user.email;
    if (footerEmail) footerEmail.textContent = user.email;
}

function initializeDashboard() {
    // Load all data
    loadAllOrders();
    loadMenuItems();
    loadTableStatus();
    loadStaff();
    loadDailyStats();
    
    // Initialize charts
    initializeCharts();
    
    // Setup event listeners
    setupEventListeners();
    
    // Log super admin access
    logSuperAdminActivity('dashboard_access');
}

function setupRealtimeListeners() {
    if (!window.db) return;
    
    // Listen to orders collection
    window.db.collection('orders')
        .orderBy('timestamp', 'desc')
        .onSnapshot(snapshot => {
            allOrders = [];
            snapshot.forEach(doc => {
                allOrders.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            // Update dashboard stats
            updateDashboardStats();
            
            // Update orders list if orders section is visible
            if (document.getElementById('orders-section').classList.contains('active')) {
                renderAllOrders();
            }
            
            // Check for new orders notification
            checkNewOrdersNotification();
        }, error => {
            console.error('Error listening to orders:', error);
            showNotification(`Error: ${error.message}`, 'error');
        });
    
    // Listen to menu collection
    window.db.collection('menu')
        .onSnapshot(snapshot => {
            allMenuItems = [];
            snapshot.forEach(doc => {
                allMenuItems.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            // Update menu management section if visible
            if (document.getElementById('menu-section').classList.contains('active')) {
                renderMenuItems();
            }
        }, error => {
            console.error('Error listening to menu:', error);
        });
}

function loadAllOrders() {
    if (!window.db) return;
    
    window.db.collection('orders')
        .orderBy('timestamp', 'desc')
        .get()
        .then(snapshot => {
            allOrders = [];
            snapshot.forEach(doc => {
                allOrders.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            updateDashboardStats();
        })
        .catch(error => {
            console.error('Error loading orders:', error);
        });
}

function loadMenuItems() {
    if (!window.db) return;
    
    window.db.collection('menu')
        .get()
        .then(snapshot => {
            allMenuItems = [];
            snapshot.forEach(doc => {
                allMenuItems.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
        })
        .catch(error => {
            console.error('Error loading menu items:', error);
        });
}

function loadTableStatus() {
    // Analyze orders to determine table status
    const tableStatus = {};
    
    allOrders.forEach(order => {
        if (order.table) {
            const tableNum = order.table;
            if (!tableStatus[tableNum]) {
                tableStatus[tableNum] = {
                    orders: [],
                    lastActivity: null,
                    totalAmount: 0,
                    status: 'free'
                };
            }
            
            tableStatus[tableNum].orders.push(order);
            tableStatus[tableNum].lastActivity = order.createdAt || order.timestamp;
            tableStatus[tableNum].totalAmount += order.total || 0;
            
            // Determine table status based on order status
            if (order.status === 'pending' || order.status === 'preparing') {
                tableStatus[tableNum].status = 'occupied';
            } else if (order.status === 'ready' || order.status === 'served') {
                tableStatus[tableNum].status = 'waiting';
            }
        }
    });
    
    allTables = Object.keys(tableStatus).map(tableNum => ({
        number: tableNum,
        ...tableStatus[tableNum]
    }));
}

function loadStaff() {
    // In a real app, load from Firestore users collection
    // For demo, we'll use simulated data
    allStaff = [
        { id: 'waiter1', name: 'John Doe', email: 'waiter1@restaurant.com', role: 'waiter', status: 'active', lastActive: new Date().toISOString() },
        { id: 'waiter2', name: 'Jane Smith', email: 'waiter2@restaurant.com', role: 'waiter', status: 'active', lastActive: new Date().toISOString() },
        { id: 'admin1', name: 'Admin User', email: 'admin@restaurant.com', role: 'admin', status: 'active', lastActive: new Date().toISOString() }
    ];
}

function loadDailyStats() {
    const today = new Date().toDateString();
    const todayOrders = allOrders.filter(order => {
        const orderDate = new Date(order.createdAt).toDateString();
        return orderDate === today;
    });
    
    const completedOrders = todayOrders.filter(order => order.status === 'completed');
    const pendingOrders = todayOrders.filter(order => order.status === 'pending');
    const totalRevenue = completedOrders.reduce((sum, order) => sum + (order.total || 0), 0);
    const yesterdayRevenue = totalRevenue * 0.9; // Simulated yesterday data
    
    // Update stats cards
    document.getElementById('today-revenue').textContent = `$${totalRevenue.toFixed(2)}`;
    document.getElementById('completed-orders').textContent = completedOrders.length;
    document.getElementById('pending-orders').textContent = pendingOrders.length;
    document.getElementById('active-tables').textContent = `${allTables.filter(t => t.status !== 'free').length}/12`;
    
    // Calculate percentage changes
    const revenueChange = yesterdayRevenue > 0 ? ((totalRevenue - yesterdayRevenue) / yesterdayRevenue * 100).toFixed(1) : 0;
    document.getElementById('revenue-change').textContent = `${revenueChange}%`;
    
    // Update quick stats
    document.getElementById('quick-revenue').textContent = `$${totalRevenue.toFixed(2)}`;
    document.getElementById('quick-orders').textContent = pendingOrders.length;
    document.getElementById('quick-tables').textContent = `${allTables.filter(t => t.status !== 'free').length}/12`;
    document.getElementById('quick-staff').textContent = allStaff.filter(s => s.status === 'active').length;
    
    // Update table occupancy bar
    const occupancyPercent = (allTables.filter(t => t.status !== 'free').length / 12 * 100);
    document.getElementById('table-occupancy').style.width = `${occupancyPercent}%`;
}

function updateDashboardStats() {
    loadTableStatus();
    loadDailyStats();
    updateTopItems();
    updateRecentActivity();
}

function initializeCharts() {
    // Initialize revenue chart
    const revenueCtx = document.getElementById('revenueChart');
    if (revenueCtx) {
        revenueChart = new Chart(revenueCtx, {
            type: 'line',
            data: {
                labels: ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'],
                datasets: [{
                    label: 'Revenue ($)',
                    data: [0, 150, 450, 780, 1200, 1850],
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: {
                            display: true
                        }
                    },
                    x: {
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }
}

function updateRevenueChart() {
    const period = document.getElementById('revenue-period').value;
    let data = [];
    
    switch(period) {
        case 'today':
            data = [0, 150, 450, 780, 1200, 1850];
            break;
        case 'week':
            data = [1200, 1350, 1100, 1650, 1850, 2000, 2200];
            revenueChart.data.labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            break;
        case 'month':
            data = Array.from({length: 30}, () => Math.floor(Math.random() * 2000) + 1000);
            revenueChart.data.labels = Array.from({length: 30}, (_, i) => `Day ${i + 1}`);
            break;
    }
    
    revenueChart.data.datasets[0].data = data;
    revenueChart.update();
}

function updateTopItems() {
    // Analyze orders to find top selling items
    const itemSales = {};
    
    allOrders.forEach(order => {
        if (order.items && order.status === 'completed') {
            order.items.forEach(item => {
                if (!itemSales[item.name]) {
                    itemSales[item.name] = {
                        quantity: 0,
                        revenue: 0
                    };
                }
                itemSales[item.name].quantity += item.quantity;
                itemSales[item.name].revenue += item.total;
            });
        }
    });
    
    // Convert to array and sort by quantity
    const topItems = Object.entries(itemSales)
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);
    
    // Render top items
    const container = document.getElementById('top-items-list');
    if (!container) return;
    
    if (topItems.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8">
                <i class="fas fa-chart-pie text-3xl text-gray-300 mb-4"></i>
                <p class="text-gray-500">No sales data yet</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = topItems.map((item, index) => `
        <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div class="flex items-center">
                <span class="w-8 h-8 flex items-center justify-center bg-blue-100 text-blue-600 rounded-full font-bold mr-3">
                    ${index + 1}
                </span>
                <div>
                    <h4 class="font-medium text-gray-800">${item.name}</h4>
                    <p class="text-sm text-gray-600">${item.quantity} sold</p>
                </div>
            </div>
            <div class="text-right">
                <p class="font-bold text-gray-800">$${item.revenue.toFixed(2)}</p>
            </div>
        </div>
    `).join('');
}

function updateRecentActivity() {
    const container = document.getElementById('activity-list');
    if (!container) return;
    
    // Get recent orders (last 10)
    const recentOrders = allOrders.slice(0, 10);
    
    if (recentOrders.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8">
                <i class="fas fa-clock text-3xl text-gray-300 mb-4"></i>
                <p class="text-gray-500">No recent activity</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = recentOrders.map(order => {
        const time = order.createdAt ? new Date(order.createdAt).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        }) : 'Just now';
        
        const statusColors = {
            'pending': 'bg-yellow-100 text-yellow-800',
            'preparing': 'bg-orange-100 text-orange-800',
            'ready': 'bg-green-100 text-green-800',
            'served': 'bg-blue-100 text-blue-800',
            'completed': 'bg-gray-100 text-gray-800'
        };
        
        const statusText = order.status.charAt(0).toUpperCase() + order.status.slice(1);
        
        return `
            <div class="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div>
                    <div class="flex items-center">
                        <div class="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center mr-3">
                            <i class="fas fa-receipt text-blue-600"></i>
                        </div>
                        <div>
                            <h4 class="font-medium text-gray-800">Table ${order.table} - $${order.total?.toFixed(2) || '0.00'}</h4>
                            <p class="text-sm text-gray-600">${time} • ${order.items?.length || 0} items</p>
                        </div>
                    </div>
                </div>
                <div>
                    <span class="px-3 py-1 rounded-full text-sm font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-800'}">
                        ${statusText}
                    </span>
                </div>
            </div>
        `;
    }).join('');
}

// Section Navigation
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.add('hidden');
        section.classList.remove('active');
    });
    
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected section
    const section = document.getElementById(`${sectionId}-section`);
    if (section) {
        section.classList.remove('hidden');
        section.classList.add('active');
    }
    
    // Add active class to corresponding nav item
    const navItem = document.querySelector(`[onclick="showSection('${sectionId}')"]`);
    if (navItem) {
        navItem.classList.add('active');
    }
    
    // Load section-specific data
    switch(sectionId) {
        case 'orders':
            renderAllOrders();
            break;
        case 'menu':
            renderMenuItems();
            break;
        case 'billing':
            loadBillingData();
            break;
        case 'reports':
            loadReports();
            break;
        case 'tables':
            loadTableMonitoring();
            break;
        case 'staff':
            loadStaffManagement();
            break;
        case 'settings':
            loadSystemSettings();
            break;
        case 'security':
            loadSecurityLogs();
            break;
    }
    
    // Log section access
    logSuperAdminActivity(`section_access_${sectionId}`);
}

// Orders Management
function renderAllOrders() {
    const container = document.getElementById('all-orders-list');
    if (!container) return;
    
    // Get filter values
    const statusFilter = document.getElementById('order-filter')?.value || 'all';
    const tableFilter = document.getElementById('table-filter')?.value || 'all';
    
    // Filter orders
    let filteredOrders = allOrders;
    
    if (statusFilter !== 'all') {
        filteredOrders = filteredOrders.filter(order => order.status === statusFilter);
    }
    
    if (tableFilter !== 'all') {
        filteredOrders = filteredOrders.filter(order => order.table === tableFilter);
    }
    
    if (filteredOrders.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="7" class="py-8 text-center text-gray-500">
                    <i class="fas fa-clipboard-list text-4xl text-gray-300 mb-4"></i>
                    <p>No orders found</p>
                </td>
            </tr>
        `;
        return;
    }
    
    container.innerHTML = filteredOrders.map(order => {
        const time = order.createdAt ? new Date(order.createdAt).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        }) : 'Just now';
        
        const statusColors = {
            'pending': 'bg-yellow-100 text-yellow-800',
            'preparing': 'bg-orange-100 text-orange-800',
            'ready': 'bg-green-100 text-green-800',
            'served': 'bg-blue-100 text-blue-800',
            'completed': 'bg-gray-100 text-gray-800',
            'cancelled': 'bg-red-100 text-red-800'
        };
        
        const statusLabels = {
            'pending': 'Pending',
            'preparing': 'Preparing',
            'ready': 'Ready',
            'served': 'Served',
            'completed': 'Completed',
            'cancelled': 'Cancelled'
        };
        
        const isSelected = selectedOrders.has(order.id);
        
        return `
            <tr class="order-row">
                <td class="py-4 px-4">
                    <div class="flex items-center">
                        <input type="checkbox" ${isSelected ? 'checked' : ''} 
                               onchange="toggleOrderSelection('${order.id}')" 
                               class="mr-3 h-4 w-4 text-blue-600">
                        <span class="font-mono text-sm">${order.id.substring(0, 8)}</span>
                    </div>
                </td>
                <td class="py-4 px-4">
                    <span class="inline-flex items-center justify-center w-10 h-10 bg-blue-100 text-blue-800 rounded-full font-bold">
                        ${order.table}
                    </span>
                </td>
                <td class="py-4 px-4">
                    <div class="text-sm">
                        ${order.items?.slice(0, 2).map(item => `
                            <div>${item.quantity}x ${item.name}</div>
                        `).join('')}
                        ${order.items?.length > 2 ? `<div class="text-gray-500">+${order.items.length - 2} more</div>` : ''}
                    </div>
                </td>
                <td class="py-4 px-4 font-bold">$${order.total?.toFixed(2) || '0.00'}</td>
                <td class="py-4 px-4">
                    <select onchange="updateOrderStatus('${order.id}', this.value)" 
                            class="text-sm border rounded px-2 py-1 ${statusColors[order.status]?.split(' ')[0] || 'bg-gray-100'}">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="preparing" ${order.status === 'preparing' ? 'selected' : ''}>Preparing</option>
                        <option value="ready" ${order.status === 'ready' ? 'selected' : ''}>Ready</option>
                        <option value="served" ${order.status === 'served' ? 'selected' : ''}>Served</option>
                        <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>Completed</option>
                        <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                    </select>
                </td>
                <td class="py-4 px-4 text-sm text-gray-600">${time}</td>
                <td class="py-4 px-4">
                    <div class="flex space-x-2">
                        <button onclick="viewOrderDetails('${order.id}')" class="text-blue-600 hover:text-blue-800">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button onclick="editOrder('${order.id}')" class="text-green-600 hover:text-green-800">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button onclick="deleteOrder('${order.id}')" class="text-red-600 hover:text-red-800">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    // Update table filter options
    updateTableFilterOptions();
}

function toggleOrderSelection(orderId) {
    if (selectedOrders.has(orderId)) {
        selectedOrders.delete(orderId);
    } else {
        selectedOrders.add(orderId);
    }
}

function updateOrderStatus(orderId, newStatus) {
    if (!window.db) return;
    
    window.db.collection('orders').doc(orderId).update({
        status: newStatus,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedBy: currentSuperAdmin?.email || 'superadmin'
    })
    .then(() => {
        showNotification(`Order status updated to ${newStatus}`);
        logSuperAdminActivity(`order_status_update_${newStatus}`, { orderId });
    })
    .catch(error => {
        console.error('Error updating order:', error);
        showNotification(`Error: ${error.message}`, 'error');
    });
}

function bulkUpdateStatus(newStatus) {
    if (selectedOrders.size === 0) {
        showNotification('Please select orders first', 'error');
        return;
    }
    
    if (!confirm(`Update ${selectedOrders.size} order(s) to ${newStatus}?`)) {
        return;
    }
    
    const batch = window.db.batch();
    selectedOrders.forEach(orderId => {
        const orderRef = window.db.collection('orders').doc(orderId);
        batch.update(orderRef, {
            status: newStatus,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedBy: currentSuperAdmin?.email || 'superadmin'
        });
    });
    
    batch.commit()
        .then(() => {
            showNotification(`${selectedOrders.size} order(s) updated to ${newStatus}`);
            selectedOrders.clear();
            renderAllOrders();
            logSuperAdminActivity(`bulk_order_status_update_${newStatus}`, { count: selectedOrders.size });
        })
        .catch(error => {
            console.error('Error updating orders:', error);
            showNotification(`Error: ${error.message}`, 'error');
        });
}

function bulkCancelOrders() {
    if (selectedOrders.size === 0) {
        showNotification('Please select orders first', 'error');
        return;
    }
    
    if (!confirm(`Cancel ${selectedOrders.size} order(s)? This action cannot be undone.`)) {
        return;
    }
    
    const batch = window.db.batch();
    selectedOrders.forEach(orderId => {
        const orderRef = window.db.collection('orders').doc(orderId);
        batch.update(orderRef, {
            status: 'cancelled',
            cancelledAt: firebase.firestore.FieldValue.serverTimestamp(),
            cancelledBy: currentSuperAdmin?.email || 'superadmin'
        });
    });
    
    batch.commit()
        .then(() => {
            showNotification(`${selectedOrders.size} order(s) cancelled`);
            selectedOrders.clear();
            renderAllOrders();
            logSuperAdminActivity('bulk_order_cancellation', { count: selectedOrders.size });
        })
        .catch(error => {
            console.error('Error cancelling orders:', error);
            showNotification(`Error: ${error.message}`, 'error');
        });
}

function exportOrders() {
    const data = allOrders.map(order => ({
        'Order ID': order.id,
        'Table': order.table,
        'Items': order.items?.map(item => `${item.quantity}x ${item.name}`).join(', '),
        'Total': `$${order.total?.toFixed(2) || '0.00'}`,
        'Status': order.status,
        'Created': order.createdAt,
        'Waiter': order.waiterEmail || 'N/A'
    }));
    
    // Convert to CSV
    const csv = convertToCSV(data);
    
    // Create download link
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders_export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    showNotification('Orders exported successfully');
    logSuperAdminActivity('orders_export');
}

function convertToCSV(data) {
    const headers = Object.keys(data[0]);
    const rows = data.map(obj => headers.map(header => obj[header]));
    return [headers, ...rows].map(row => 
        row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');
}

// Menu Management
function renderMenuItems() {
    const container = document.getElementById('menu-items-container');
    if (!container) return;
    
    if (allMenuItems.length === 0) {
        container.innerHTML = `
            <div class="col-span-full text-center py-12">
                <i class="fas fa-utensils text-4xl text-gray-300 mb-4"></i>
                <p class="text-gray-600">No menu items found</p>
                <button onclick="showAddMenuItemModal()" class="mt-4 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                    <i class="fas fa-plus mr-2"></i>Add First Item
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = allMenuItems.map(item => `
        <div class="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition">
            <div class="h-40 bg-gray-100 flex items-center justify-center">
                <i class="fas fa-utensils text-4xl text-gray-300"></i>
            </div>
            <div class="p-4">
                <div class="flex justify-between items-start mb-2">
                    <h3 class="font-bold text-gray-800 text-lg">${item.name}</h3>
                    <div class="flex items-center">
                        <span class="font-bold text-green-600">$${item.price?.toFixed(2) || '0.00'}</span>
                        <div class="ml-2 flex items-center">
                            <span class="w-2 h-2 rounded-full ${item.available ? 'bg-green-500' : 'bg-red-500'}"></span>
                        </div>
                    </div>
                </div>
                <p class="text-gray-600 text-sm mb-3">${item.description || 'No description'}</p>
                <div class="flex items-center justify-between mb-4">
                    <span class="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded capitalize">${item.category || 'uncategorized'}</span>
                    <span class="text-xs text-gray-500">Stock: ${item.stock || '∞'}</span>
                </div>
                <div class="flex space-x-2">
                    <button onclick="toggleMenuItemAvailability('${item.id}', ${!item.available})" 
                            class="flex-1 px-3 py-2 ${item.available ? 'bg-red-100 text-red-700 hover:bg-red-200' : 'bg-green-100 text-green-700 hover:bg-green-200'} rounded text-sm">
                        ${item.available ? 'Disable' : 'Enable'}
                    </button>
                    <button onclick="editMenuItem('${item.id}')" class="px-3 py-2 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded text-sm">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteMenuItem('${item.id}')" class="px-3 py-2 bg-red-100 text-red-700 hover:bg-red-200 rounded text-sm">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function toggleMenuItemAvailability(itemId, newAvailability) {
    if (!window.db) return;
    
    window.db.collection('menu').doc(itemId).update({
        available: newAvailability,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    })
    .then(() => {
        showNotification(`Item ${newAvailability ? 'enabled' : 'disabled'} successfully`);
        logSuperAdminActivity(`menu_item_${newAvailability ? 'enabled' : 'disabled'}`, { itemId });
    })
    .catch(error => {
        console.error('Error updating menu item:', error);
        showNotification(`Error: ${error.message}`, 'error');
    });
}

function showAddMenuItemModal() {
    const modal = document.getElementById('add-menu-item-modal');
    const formContainer = document.getElementById('menu-item-form-container');
    
    if (!modal || !formContainer) return;
    
    formContainer.innerHTML = `
        <form id="new-menu-item-form" class="space-y-4">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-gray-700 text-sm font-medium mb-2">Item Name</label>
                    <input type="text" name="name" class="w-full px-4 py-2 border rounded-lg" required>
                </div>
                <div>
                    <label class="block text-gray-700 text-sm font-medium mb-2">Price ($)</label>
                    <input type="number" name="price" step="0.01" min="0" class="w-full px-4 py-2 border rounded-lg" required>
                </div>
            </div>
            
            <div>
                <label class="block text-gray-700 text-sm font-medium mb-2">Description</label>
                <textarea name="description" rows="2" class="w-full px-4 py-2 border rounded-lg"></textarea>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-gray-700 text-sm font-medium mb-2">Category</label>
                    <select name="category" class="w-full px-4 py-2 border rounded-lg">
                        <option value="appetizers">Appetizers</option>
                        <option value="main">Main Course</option>
                        <option value="desserts">Desserts</option>
                        <option value="drinks">Drinks</option>
                        <option value="sides">Sides</option>
                    </select>
                </div>
                <div>
                    <label class="block text-gray-700 text-sm font-medium mb-2">Initial Stock</label>
                    <input type="number" name="stock" min="0" value="100" class="w-full px-4 py-2 border rounded-lg">
                </div>
            </div>
            
            <div>
                <label class="flex items-center">
                    <input type="checkbox" name="available" checked class="mr-2">
                    <span class="text-gray-700 text-sm">Available for ordering</span>
                </label>
            </div>
            
            <div class="flex space-x-3 pt-4">
                <button type="submit" class="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                    <i class="fas fa-save mr-2"></i>Save Item
                </button>
                <button type="button" onclick="hideAddMenuItemModal()" class="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                    Cancel
                </button>
            </div>
        </form>
    `;
    
    // Handle form submission
    const form = document.getElementById('new-menu-item-form');
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        addMenuItem(new FormData(form));
    });
    
    modal.classList.remove('hidden');
}

function hideAddMenuItemModal() {
    document.getElementById('add-menu-item-modal').classList.add('hidden');
}

function addMenuItem(formData) {
    const itemData = {
        name: formData.get('name'),
        price: parseFloat(formData.get('price')),
        description: formData.get('description'),
        category: formData.get('category'),
        stock: parseInt(formData.get('stock')) || 0,
        available: formData.get('available') === 'on',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        createdBy: currentSuperAdmin?.email || 'superadmin'
    };
    
    window.db.collection('menu').add(itemData)
        .then(() => {
            showNotification('Menu item added successfully');
            hideAddMenuItemModal();
            renderMenuItems();
            logSuperAdminActivity('menu_item_added', { name: itemData.name });
        })
        .catch(error => {
            console.error('Error adding menu item:', error);
            showNotification(`Error: ${error.message}`, 'error');
        });
}

// Billing & Payments
function loadBillingData() {
    // Calculate payment totals
    const today = new Date().toDateString();
    const todayOrders = allOrders.filter(order => {
        const orderDate = new Date(order.createdAt).toDateString();
        return orderDate === today && order.status === 'completed';
    });
    
    // Simulated payment method distribution
    const cashTotal = todayOrders.reduce((sum, order) => sum + (order.total || 0) * 0.6, 0);
    const cardTotal = todayOrders.reduce((sum, order) => sum + (order.total || 0) * 0.3, 0);
    const digitalTotal = todayOrders.reduce((sum, order) => sum + (order.total || 0) * 0.1, 0);
    
    document.getElementById('cash-total').textContent = `$${cashTotal.toFixed(2)}`;
    document.getElementById('card-total').textContent = `$${cardTotal.toFixed(2)}`;
    document.getElementById('digital-total').textContent = `$${digitalTotal.toFixed(2)}`;
    document.getElementById('total-collected').textContent = `$${(cashTotal + cardTotal + digitalTotal).toFixed(2)}`;
    
    // Load unpaid tables
    loadUnpaidTables();
}

function loadUnpaidTables() {
    const container = document.getElementById('unpaid-tables');
    if (!container) return;
    
    // Find tables with pending payments
    const unpaidTables = allTables.filter(table => 
        table.status !== 'free' && table.totalAmount > 0
    );
    
    if (unpaidTables.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 bg-gray-50 rounded-lg">
                <i class="fas fa-check-circle text-3xl text-green-300 mb-4"></i>
                <p class="text-gray-500">All tables are paid</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = unpaidTables.map(table => `
        <div class="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
                <h4 class="font-bold text-gray-800">Table ${table.number}</h4>
                <p class="text-sm text-gray-600">${table.orders.length} orders • ${table.status}</p>
            </div>
            <div class="text-right">
                <p class="font-bold text-lg text-red-600">$${table.totalAmount.toFixed(2)}</p>
                <button onclick="processTablePayment('${table.number}')" class="mt-2 px-4 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700">
                    Mark Paid
                </button>
            </div>
        </div>
    `).join('');
}

function processPayment() {
    const tableNumber = document.getElementById('payment-table').value;
    const paymentMethod = document.getElementById('payment-method').value;
    
    if (!tableNumber) {
        showNotification('Please select a table', 'error');
        return;
    }
    
    // Find table
    const table = allTables.find(t => t.number === tableNumber);
    if (!table) {
        showNotification('Table not found', 'error');
        return;
    }
    
    if (!confirm(`Process payment of $${table.totalAmount.toFixed(2)} for Table ${tableNumber}?`)) {
        return;
    }
    
    // Update orders as paid
    const batch = window.db.batch();
    table.orders.forEach(order => {
        if (!order.paid) {
            const orderRef = window.db.collection('orders').doc(order.id);
            batch.update(orderRef, {
                paid: true,
                paymentMethod: paymentMethod,
                paymentTime: firebase.firestore.FieldValue.serverTimestamp(),
                paymentBy: currentSuperAdmin?.email || 'superadmin'
            });
        }
    });
    
    batch.commit()
        .then(() => {
            showNotification(`Payment processed for Table ${tableNumber}`);
            loadBillingData();
            logSuperAdminActivity('payment_processed', { table: tableNumber, amount: table.totalAmount, method: paymentMethod });
        })
        .catch(error => {
            console.error('Error processing payment:', error);
            showNotification(`Error: ${error.message}`, 'error');
        });
}

// Utility Functions
function showNotification(message, type = 'success') {
    const notification = document.getElementById('superadmin-notification');
    const notificationText = document.getElementById('superadmin-notification-text');
    
    if (!notification || !notificationText) return;
    
    // Set color based on type
    if (type === 'error') {
        notification.className = 'fixed bottom-4 right-4 bg-red-600 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    } else if (type === 'info') {
        notification.className = 'fixed bottom-4 right-4 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    } else if (type === 'warning') {
        notification.className = 'fixed bottom-4 right-4 bg-yellow-600 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    } else {
        notification.className = 'fixed bottom-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    }
    
    notificationText.textContent = message;
    notification.classList.remove('hidden');
    
    // Auto-hide
    setTimeout(() => {
        notification.classList.add('hidden');
    }, 3000);
}

function showLoading(show) {
    const loading = document.getElementById('superadmin-loading');
    if (loading) {
        if (show) {
            loading.classList.remove('hidden');
        } else {
            loading.classList.add('hidden');
        }
    }
}

function updateCurrentTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const dateString = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    
    const timeElement = document.getElementById('current-time');
    if (timeElement) {
        timeElement.textContent = `${dateString} ${timeString}`;
    }
}

function refreshAllData() {
    showLoading(true);
    
    Promise.all([
        loadAllOrders(),
        loadMenuItems(),
        loadTableStatus()
    ]).then(() => {
        updateDashboardStats();
        renderAllOrders();
        renderMenuItems();
        showLoading(false);
        showNotification('All data refreshed');
        logSuperAdminActivity('data_refresh');
    }).catch(error => {
        showLoading(false);
        showNotification(`Error refreshing data: ${error.message}`, 'error');
    });
}

function checkNewOrdersNotification() {
    // Check for new pending orders in the last minute
    const oneMinuteAgo = new Date(Date.now() - 60000);
    const newOrders = allOrders.filter(order => {
        const orderTime = new Date(order.createdAt || order.timestamp?.toDate());
        return orderTime > oneMinuteAgo && order.status === 'pending';
    });
    
    if (newOrders.length > 0) {
        showNotification(`📣 ${newOrders.length} new order(s) received!`, 'info');
    }
}

function logSuperAdminActivity(action, data = {}) {
    const activity = {
        action: action,
        data: data,
        user: currentSuperAdmin?.email || 'unknown',
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent
    };
    
    console.log('Super Admin Activity:', activity);
    
    // Save to localStorage for client-side logging
    const existingLogs = JSON.parse(localStorage.getItem('superadmin_activities') || '[]');
    existingLogs.push(activity);
    
    if (existingLogs.length > 1000) {
        existingLogs.shift();
    }
    
    localStorage.setItem('superadmin_activities', JSON.stringify(existingLogs));
    
    // In production, send to server or Firestore
    // window.db.collection('superadmin_logs').add(activity);
}

function superAdminLogout() {
    // Log logout activity
    logSuperAdminActivity('logout');
    
    if (window.auth) {
        window.auth.signOut()
            .then(() => {
                console.log('Super admin signed out');
                window.location.href = 'superadmin-login.html';
            })
            .catch((error) => {
                console.error('Super admin logout error:', error);
            });
    } else {
        window.location.href = 'superadmin-login.html';
    }
}

// Initialize on load
function setupEventListeners() {
    // Add any additional event listeners here
}

// Other section functions (reports, tables, staff, settings, security) would be implemented similarly