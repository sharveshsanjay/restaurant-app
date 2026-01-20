// js/waiter.js
// Waiter Order System Logic

let currentTable = null;
let selectedTable = null;
let waiterCart = [];
let menuItems = [];
let tableOrders = [];
let selectedOrderId = null;
let currentWaiter = null;

// Initialize waiter interface
document.addEventListener('DOMContentLoaded', function() {
    console.log('Waiter interface loading...');
    
    // Check authentication
    if (!window.auth) {
        console.error('Auth not available, redirecting to login');
        window.location.href = 'waiter-login.html';
        return;
    }
    
    // Check if user is authenticated
    window.auth.onAuthStateChanged((user) => {
        if (user) {
            console.log('Waiter authenticated:', user.email);
            currentWaiter = user;
            
            // Show waiter info
            showWaiterInfo(user);
            
            // Load tables and menu
            loadTables();
            loadMenu();
            
            // Setup real-time listener for orders
            setupOrdersListener();
            
        } else {
            console.log('Waiter not authenticated, redirecting to login');
            window.location.href = 'waiter-login.html';
        }
    });
});

function showWaiterInfo(user) {
    const waiterInfo = document.getElementById('waiter-info');
    const waiterName = document.getElementById('waiter-name');
    const waiterEmail = document.getElementById('waiter-email');
    const footerEmail = document.getElementById('footer-waiter-email');
    
    if (waiterInfo) waiterInfo.classList.remove('hidden');
    if (waiterName) waiterName.textContent = user.displayName || 'Waiter';
    if (waiterEmail) waiterEmail.textContent = user.email;
    if (footerEmail) footerEmail.textContent = user.email;
}

function loadTables() {
    const tablesGrid = document.getElementById('tables-grid');
    if (!tablesGrid) return;
    
    // Create table buttons for tables 1-12
    let tableHTML = '';
    for (let i = 1; i <= 12; i++) {
        tableHTML += `
            <button class="table-btn bg-gray-100 hover:bg-blue-100 text-gray-800 font-semibold py-4 rounded-lg transition"
                    onclick="selectTable(${i})">
                Table ${i}
            </button>
        `;
    }
    
    tablesGrid.innerHTML = tableHTML;
}

function loadMenu() {
    // Sample menu data - in real app, fetch from Firestore
    menuItems = [
        { id: 1, name: "Garlic Bread", description: "Freshly baked", price: 5.99, category: "appetizers" },
        { id: 2, name: "Bruschetta", description: "Tomato, basil", price: 7.99, category: "appetizers" },
        { id: 3, name: "Classic Burger", description: "Beef patty", price: 12.99, category: "main" },
        { id: 4, name: "Margherita Pizza", description: "Mozzarella", price: 14.99, category: "main" },
        { id: 5, name: "Grilled Salmon", description: "Lemon butter", price: 18.99, category: "main" },
        { id: 6, name: "Chocolate Cake", description: "Molten center", price: 8.99, category: "desserts" },
        { id: 7, name: "Tiramisu", description: "Italian dessert", price: 7.99, category: "desserts" },
        { id: 8, name: "Coca Cola", description: "330ml can", price: 2.99, category: "drinks" },
        { id: 9, name: "Orange Juice", description: "Freshly squeezed", price: 4.99, category: "drinks" },
        { id: 10, name: "Coffee", description: "Freshly brewed", price: 3.99, category: "drinks" }
    ];
    
    renderMenu();
}

function renderMenu() {
    const container = document.getElementById('waiter-menu-container');
    if (!container) return;
    
    container.innerHTML = menuItems.map(item => `
        <div class="menu-item bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition" data-category="${item.category}">
            <div class="flex justify-between items-start mb-2">
                <h3 class="font-bold text-gray-800">${item.name}</h3>
                <span class="font-bold text-green-600">$${item.price.toFixed(2)}</span>
            </div>
            <p class="text-sm text-gray-600 mb-3">${item.description}</p>
            <div class="flex items-center justify-between">
                <span class="text-xs text-gray-500 capitalize">${item.category}</span>
                <div class="flex items-center space-x-2">
                    <button onclick="decreaseQuantity(${item.id})" 
                            class="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                        <i class="fas fa-minus text-gray-700"></i>
                    </button>
                    <span id="item-qty-${item.id}" class="font-bold">0</span>
                    <button onclick="increaseQuantity(${item.id})" 
                            class="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

function filterMenu(category) {
    const items = document.querySelectorAll('.menu-item');
    
    items.forEach(item => {
        if (category === 'all' || item.dataset.category === category) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function increaseQuantity(itemId) {
    const item = menuItems.find(i => i.id === itemId);
    if (!item) return;
    
    const existingItem = waiterCart.find(i => i.id === itemId);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        waiterCart.push({
            ...item,
            quantity: 1
        });
    }
    
    updateCartDisplay();
    updateMenuQuantity(itemId);
}

function decreaseQuantity(itemId) {
    const existingItem = waiterCart.find(i => i.id === itemId);
    if (!existingItem) return;
    
    if (existingItem.quantity > 1) {
        existingItem.quantity -= 1;
    } else {
        waiterCart = waiterCart.filter(i => i.id !== itemId);
    }
    
    updateCartDisplay();
    updateMenuQuantity(itemId);
}

function updateMenuQuantity(itemId) {
    const item = waiterCart.find(i => i.id === itemId);
    const quantity = item ? item.quantity : 0;
    
    const qtyElement = document.getElementById(`item-qty-${itemId}`);
    if (qtyElement) {
        qtyElement.textContent = quantity;
    }
}

function selectTable(tableNumber) {
    selectedTable = tableNumber;
    currentTable = `Table ${tableNumber}`;
    
    // Update UI
    document.getElementById('current-table').textContent = `Table ${tableNumber}`;
    document.getElementById('table-display').textContent = `Table ${tableNumber}`;
    document.getElementById('selected-table-info').classList.remove('hidden');
    
    // Enable order button if cart has items
    updateOrderButton();
    
    // Load orders for this table
    loadTableOrders(tableNumber);
    
    // Update table button styles
    updateTableButtonStyles(tableNumber);
    
    showNotification(`Table ${tableNumber} selected`);
}

function selectCustomTable() {
    const customTableInput = document.getElementById('custom-table');
    if (!customTableInput) return;
    
    const tableNumber = parseInt(customTableInput.value);
    if (tableNumber && tableNumber > 0 && tableNumber <= 50) {
        selectTable(tableNumber);
        customTableInput.value = '';
    } else {
        showNotification('Please enter a valid table number (1-50)', 'error');
    }
}

function updateTableButtonStyles(selectedTable) {
    const buttons = document.querySelectorAll('.table-btn');
    buttons.forEach(button => {
        const buttonText = button.textContent.trim();
        const tableNum = parseInt(buttonText.replace('Table ', ''));
        
        if (tableNum === selectedTable) {
            button.classList.add('bg-blue-600', 'text-white');
            button.classList.remove('bg-gray-100', 'hover:bg-blue-100', 'text-gray-800');
        } else {
            button.classList.remove('bg-blue-600', 'text-white');
            button.classList.add('bg-gray-100', 'hover:bg-blue-100', 'text-gray-800');
        }
    });
}

function updateCartDisplay() {
    const cartContainer = document.getElementById('waiter-cart');
    const subtotalElement = document.getElementById('waiter-subtotal');
    const taxElement = document.getElementById('waiter-tax');
    const totalElement = document.getElementById('waiter-total');
    const orderButton = document.getElementById('place-order-waiter');
    
    if (!cartContainer || !subtotalElement || !taxElement || !totalElement || !orderButton) return;
    
    if (waiterCart.length === 0) {
        cartContainer.innerHTML = '<p class="text-gray-500 text-center py-4">No items added yet</p>';
        subtotalElement.textContent = '$0.00';
        taxElement.textContent = '$0.00';
        totalElement.textContent = '$0.00';
        orderButton.disabled = true;
        return;
    }
    
    // Calculate totals
    const subtotal = waiterCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.10;
    const total = subtotal + tax;
    
    // Update totals
    subtotalElement.textContent = `$${subtotal.toFixed(2)}`;
    taxElement.textContent = `$${tax.toFixed(2)}`;
    totalElement.textContent = `$${total.toFixed(2)}`;
    
    // Render cart items
    cartContainer.innerHTML = waiterCart.map(item => `
        <div class="cart-item flex items-center justify-between py-3 border-b">
            <div class="flex-1">
                <h4 class="font-semibold text-gray-800">${item.name}</h4>
                <p class="text-sm text-gray-600">$${item.price.toFixed(2)} each</p>
            </div>
            <div class="flex items-center">
                <button onclick="decreaseQuantity(${item.id})" class="w-8 h-8 bg-gray-200 rounded-full">
                    <i class="fas fa-minus text-gray-700"></i>
                </button>
                <span class="mx-3 font-bold">${item.quantity}</span>
                <button onclick="increaseQuantity(${item.id})" class="w-8 h-8 bg-blue-600 text-white rounded-full">
                    <i class="fas fa-plus"></i>
                </button>
                <button onclick="removeFromCart(${item.id})" class="ml-4 text-red-500 hover:text-red-700">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    // Update order button
    updateOrderButton();
}

function removeFromCart(itemId) {
    waiterCart = waiterCart.filter(item => item.id !== itemId);
    updateCartDisplay();
    updateMenuQuantity(itemId);
}

function updateOrderButton() {
    const orderButton = document.getElementById('place-order-waiter');
    if (!orderButton) return;
    
    orderButton.disabled = !(selectedTable && waiterCart.length > 0);
}

function clearCart() {
    if (waiterCart.length === 0) return;
    
    if (confirm('Clear all items from cart?')) {
        waiterCart = [];
        updateCartDisplay();
        
        // Reset menu quantities
        menuItems.forEach(item => {
            updateMenuQuantity(item.id);
        });
        
        showNotification('Cart cleared');
    }
}

function clearTable() {
    if (confirm('Clear table selection?')) {
        selectedTable = null;
        currentTable = null;
        
        document.getElementById('current-table').textContent = 'Select Table';
        document.getElementById('selected-table-info').classList.add('hidden');
        
        // Clear cart
        clearCart();
        
        // Clear orders display
        document.getElementById('table-orders-container').innerHTML = `
            <div class="text-center py-8">
                <i class="fas fa-clipboard-list text-4xl text-gray-300 mb-4"></i>
                <p class="text-gray-500">Select a table to view its orders</p>
            </div>
        `;
        
        // Reset table button styles
        const buttons = document.querySelectorAll('.table-btn');
        buttons.forEach(button => {
            button.classList.remove('bg-blue-600', 'text-white');
            button.classList.add('bg-gray-100', 'hover:bg-blue-100', 'text-gray-800');
        });
        
        // Hide order status controls
        document.getElementById('order-status-controls').classList.add('hidden');
    }
}

function placeWaiterOrder() {
    if (!selectedTable || waiterCart.length === 0) return;
    
    const subtotal = waiterCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.10;
    const total = subtotal + tax;
    
    const order = {
        table: selectedTable.toString(),
        items: waiterCart.map(item => ({
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            total: item.price * item.quantity
        })),
        subtotal: parseFloat(subtotal.toFixed(2)),
        tax: parseFloat(tax.toFixed(2)),
        total: parseFloat(total.toFixed(2)),
        instructions: document.getElementById('waiter-instructions')?.value || '',
        status: 'pending',
        waiterId: currentWaiter?.uid || 'unknown',
        waiterEmail: currentWaiter?.email || 'unknown',
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        createdAt: new Date().toISOString(),
        orderType: 'waiter' // Mark as waiter order
    };
    
    console.log('Placing waiter order:', order);
    
    // Show loading
    showLoading(true);
    
    // Save to Firestore
    window.db.collection('orders').add(order)
        .then(docRef => {
            console.log('Waiter order placed successfully:', docRef.id);
            
            // Clear cart
            waiterCart = [];
            updateCartDisplay();
            
            // Reset menu quantities
            menuItems.forEach(item => {
                updateMenuQuantity(item.id);
            });
            
            // Clear instructions
            const instructions = document.getElementById('waiter-instructions');
            if (instructions) instructions.value = '';
            
            showNotification(`Order placed for Table ${selectedTable}`);
            showLoading(false);
            
            // Refresh table orders
            if (selectedTable) {
                loadTableOrders(selectedTable);
            }
        })
        .catch(error => {
            console.error('Error placing waiter order:', error);
            showNotification(`Error: ${error.message}`, 'error');
            showLoading(false);
        });
}

function setupOrdersListener() {
    if (!window.db) return;
    
    window.db.collection('orders')
        .orderBy('timestamp', 'desc')
        .onSnapshot(snapshot => {
            tableOrders = [];
            snapshot.forEach(doc => {
                const order = {
                    id: doc.id,
                    ...doc.data()
                };
                tableOrders.push(order);
                
                // If we have a selected table, update its orders
                if (selectedTable && order.table === selectedTable.toString()) {
                    updateTableOrdersDisplay();
                }
            });
        }, error => {
            console.error('Error listening to orders:', error);
        });
}

function loadTableOrders(tableNumber) {
    if (!window.db) return;
    
    window.db.collection('orders')
        .where('table', '==', tableNumber.toString())
        .orderBy('timestamp', 'desc')
        .get()
        .then(snapshot => {
            const orders = [];
            snapshot.forEach(doc => {
                orders.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            
            tableOrders = orders;
            updateTableOrdersDisplay();
        })
        .catch(error => {
            console.error('Error loading table orders:', error);
        });
}

function updateTableOrdersDisplay() {
    const container = document.getElementById('table-orders-container');
    const ordersCount = document.getElementById('orders-count');
    
    if (!container || !ordersCount) return;
    
    if (!tableOrders || tableOrders.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8">
                <i class="fas fa-clipboard-list text-4xl text-gray-300 mb-4"></i>
                <p class="text-gray-500">No orders for this table yet</p>
            </div>
        `;
        ordersCount.textContent = '0 orders';
        return;
    }
    
    // Filter orders for current table
    const tableSpecificOrders = tableOrders.filter(order => 
        order.table === selectedTable.toString()
    );
    
    ordersCount.textContent = `${tableSpecificOrders.length} order${tableSpecificOrders.length !== 1 ? 's' : ''}`;
    
    container.innerHTML = tableSpecificOrders.map(order => {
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
        
        const statusLabels = {
            'pending': 'Pending',
            'preparing': 'Preparing',
            'ready': 'Ready',
            'served': 'Served',
            'completed': 'Completed'
        };
        
        return `
            <div class="order-item bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition" onclick="selectOrder('${order.id}')">
                <div class="flex justify-between items-start mb-3">
                    <div>
                        <span class="text-sm text-gray-500">${time}</span>
                        <h3 class="font-bold text-gray-800 mt-1">Order #${order.id.substring(0, 8)}</h3>
                        ${order.waiterEmail ? `<p class="text-xs text-gray-600">Taken by: ${order.waiterEmail}</p>` : ''}
                    </div>
                    <span class="px-3 py-1 rounded-full text-sm font-medium ${statusColors[order.status] || 'bg-gray-100 text-gray-800'}">
                        ${statusLabels[order.status] || order.status}
                    </span>
                </div>
                <div class="space-y-2 mb-3">
                    ${order.items.map(item => `
                        <div class="flex justify-between text-sm">
                            <span>${item.quantity}x ${item.name}</span>
                            <span class="font-medium">$${item.total.toFixed(2)}</span>
                        </div>
                    `).join('')}
                </div>
                ${order.instructions ? `
                    <div class="mb-3 p-2 bg-gray-50 rounded text-sm text-gray-600">
                        <i class="fas fa-sticky-note mr-1"></i> ${order.instructions}
                    </div>
                ` : ''}
                <div class="flex justify-between items-center">
                    <span class="font-bold">Total: $${order.total?.toFixed(2) || '0.00'}</span>
                    <button onclick="event.stopPropagation(); selectOrder('${order.id}')" 
                            class="text-sm text-blue-600 hover:text-blue-800">
                        <i class="fas fa-edit mr-1"></i> Update
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    // Show order status controls if we have orders
    const controls = document.getElementById('order-status-controls');
    if (controls && tableSpecificOrders.length > 0) {
        controls.classList.remove('hidden');
    }
}

function selectOrder(orderId) {
    selectedOrderId = orderId;
    document.getElementById('selected-order-id').textContent = orderId.substring(0, 8);
    showNotification('Order selected. Click a status button to update.');
}

function updateSelectedOrder(newStatus) {
    if (!selectedOrderId || !window.db) {
        showNotification('Please select an order first', 'error');
        return;
    }
    
    window.db.collection('orders').doc(selectedOrderId).update({
        status: newStatus,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedBy: currentWaiter?.email || 'waiter'
    })
    .then(() => {
        showNotification(`Order status updated to ${newStatus}`);
        
        // Refresh orders display
        if (selectedTable) {
            loadTableOrders(selectedTable);
        }
    })
    .catch(error => {
        console.error('Error updating order:', error);
        showNotification(`Error: ${error.message}`, 'error');
    });
}

function showAllOrders() {
    // This would open a modal or redirect to a full orders view
    showNotification('Showing all orders...');
    // In a full implementation, you might open a modal or new page
}

function showPendingOrders() {
    showNotification('Showing pending orders...');
    // Filter to show only pending orders
}

function markTableReady() {
    if (!selectedTable) {
        showNotification('Please select a table first', 'error');
        return;
    }
    
    // Mark all orders for this table as ready
    if (tableOrders.length > 0) {
        const batch = window.db.batch();
        let updatedCount = 0;
        
        tableOrders.forEach(order => {
            if (order.table === selectedTable.toString() && order.status !== 'completed') {
                const orderRef = window.db.collection('orders').doc(order.id);
                batch.update(orderRef, {
                    status: 'ready',
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                updatedCount++;
            }
        });
        
        if (updatedCount > 0) {
            batch.commit()
                .then(() => {
                    showNotification(`Marked ${updatedCount} order(s) as ready for Table ${selectedTable}`);
                })
                .catch(error => {
                    console.error('Error updating orders:', error);
                    showNotification(`Error: ${error.message}`, 'error');
                });
        } else {
            showNotification('No orders to mark as ready', 'info');
        }
    }
}

function printReceipt() {
    if (!selectedTable || waiterCart.length === 0) {
        showNotification('Please select a table and add items first', 'error');
        return;
    }
    
    // Create receipt content
    const subtotal = waiterCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const tax = subtotal * 0.10;
    const total = subtotal + tax;
    
    const receiptContent = `
        <div style="font-family: monospace; padding: 20px;">
            <h2 style="text-align: center; font-weight: bold;">RESTAURANT RECEIPT</h2>
            <p style="text-align: center;">Table: ${selectedTable}</p>
            <p style="text-align: center;">Date: ${new Date().toLocaleDateString()}</p>
            <p style="text-align: center;">Time: ${new Date().toLocaleTimeString()}</p>
            <hr style="margin: 10px 0;">
            ${waiterCart.map(item => `
                <div style="display: flex; justify-content: space-between; margin: 5px 0;">
                    <span>${item.quantity}x ${item.name}</span>
                    <span>$${(item.price * item.quantity).toFixed(2)}</span>
                </div>
            `).join('')}
            <hr style="margin: 10px 0;">
            <div style="display: flex; justify-content: space-between; margin: 5px 0;">
                <span>Subtotal:</span>
                <span>$${subtotal.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin: 5px 0;">
                <span>Tax (10%):</span>
                <span>$${tax.toFixed(2)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin: 5px 0; font-weight: bold;">
                <span>TOTAL:</span>
                <span>$${total.toFixed(2)}</span>
            </div>
            <hr style="margin: 10px 0;">
            <p style="text-align: center; font-style: italic;">Thank you for dining with us!</p>
        </div>
    `;
    
    // Open print window
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Receipt - Table ${selectedTable}</title>
            </head>
            <body>
                ${receiptContent}
                <script>
                    window.onload = function() {
                        window.print();
                        window.close();
                    }
                <\/script>
            </body>
        </html>
    `);
    printWindow.document.close();
}

// UI Helper functions
function showNotification(message, type = 'success') {
    const notification = document.getElementById('waiter-notification');
    const notificationText = document.getElementById('waiter-notification-text');
    
    if (!notification || !notificationText) return;
    
    // Set color based on type
    if (type === 'error') {
        notification.className = 'fixed bottom-4 right-4 bg-red-600 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    } else if (type === 'info') {
        notification.className = 'fixed bottom-4 right-4 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg z-50';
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
    const loading = document.getElementById('waiter-loading');
    if (loading) {
        if (show) {
            loading.classList.remove('hidden');
        } else {
            loading.classList.add('hidden');
        }
    }
}

// Logout function
function waiterLogout() {
    if (window.auth) {
        window.auth.signOut()
            .then(() => {
                console.log('Waiter signed out');
                window.location.href = 'waiter-login.html';
            })
            .catch((error) => {
                console.error('Waiter logout error:', error);
            });
    } else {
        window.location.href = 'waiter-login.html';
    }
}

// Initialize menu quantities
function initMenuQuantities() {
    menuItems.forEach(item => {
        updateMenuQuantity(item.id);
    });
}