// js/admin.js
let allOrders = [];
let currentFilter = 'all';



// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', function () {

    // Check if user is authenticated
    auth.onAuthStateChanged((user) => {
        if (user) {
            // User is signed in
            document.getElementById('user-info').classList.remove('hidden');
            document.getElementById('user-email').textContent = user.email;

            // Load orders
            loadOrders();

            // Set up real-time listener
            setupRealtimeListener();
        } else {
            // User is not signed in, redirect to login
            window.location.href = 'login.html';
        }
    });
});

function setupRealtimeListener() {
    db.collection('orders')
        .orderBy('timestamp', 'desc')
        .onSnapshot(snapshot => {
            allOrders = [];
            snapshot.forEach(doc => {
                allOrders.push({
                    id: doc.id,
                    ...doc.data()
                });
            });
            updateStats();
            renderOrders();
        }, error => {
            console.error('Error listening to orders:', error);
            showNotification('Error connecting to server', 'error');
        });
}

// Add logout function to admin.js
function logout() {
    auth.signOut()
        .then(() => {
            window.location.href = 'login.html';
        })
        .catch(error => {
            console.error('Logout error:', error);
            showNotification('Error logging out', 'error');
        });
}
loadOrders();

// Set up real-time listener
db.collection('orders')
    .orderBy('timestamp', 'desc')
    .onSnapshot(snapshot => {
        allOrders = [];
        snapshot.forEach(doc => {
            allOrders.push({
                id: doc.id,
                ...doc.data()
            });
        });
        updateStats();
        renderOrders();
    }, error => {
        console.error('Error listening to orders:', error);
    });

function loadOrders() {
    db.collection('orders')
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
            updateStats();
            renderOrders();
        })
        .catch(error => {
            console.error('Error loading orders:', error);
            alert('Error loading orders. Please refresh the page.');
        });
}

function updateStats() {
    const pendingCount = allOrders.filter(order => order.status === 'pending').length;
    const today = new Date().toDateString();
    const todayOrders = allOrders.filter(order => {
        const orderDate = new Date(order.createdAt).toDateString();
        return orderDate === today && order.status === 'completed';
    });
    const todayRevenue = todayOrders.reduce((sum, order) => sum + order.total, 0);

    document.getElementById('pending-count').textContent = pendingCount;
    document.getElementById('completed-count').textContent = todayOrders.length;
    document.getElementById('revenue').textContent = `$${todayRevenue.toFixed(2)}`;
}

function renderOrders() {
    const ordersList = document.getElementById('orders-list');
    const filteredOrders = currentFilter === 'all'
        ? allOrders
        : allOrders.filter(order => order.status === currentFilter);

    if (filteredOrders.length === 0) {
        ordersList.innerHTML = `
            <tr>
                <td colspan="6" class="py-8 text-center text-gray-500">
                    <i class="fas fa-clipboard-list text-4xl mb-4"></i>
                    <p>No orders found</p>
                </td>
            </tr>
        `;
        return;
    }

    ordersList.innerHTML = filteredOrders.map(order => {
        const time = order.createdAt ? new Date(order.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
        }) : 'Just now';

        const statusColors = {
            'pending': 'bg-yellow-100 text-yellow-800',
            'preparing': 'bg-orange-100 text-orange-800',
            'ready': 'bg-green-100 text-green-800',
            'completed': 'bg-gray-100 text-gray-800'
        };

        const statusLabels = {
            'pending': 'Pending',
            'preparing': 'Preparing',
            'ready': 'Ready',
            'completed': 'Completed'
        };

        return `
            <tr class="hover:bg-gray-50 transition duration-150">
                <td class="py-4 px-6">${time}</td>
                <td class="py-4 px-6">
                    <span class="inline-flex items-center justify-center w-10 h-10 bg-blue-100 text-blue-800 rounded-full font-bold">
                        ${order.table}
                    </span>
                </td>
                <td class="py-4 px-6">
                    <div class="space-y-1">
                        ${order.items.map(item => `
                            <div class="text-sm">
                                <span class="font-medium">${item.quantity}x</span> ${item.name}
                                <span class="text-gray-500 ml-2">$${(item.total).toFixed(2)}</span>
                            </div>
                        `).join('')}
                        ${order.instructions ? `
                            <div class="mt-2 text-xs text-gray-600">
                                <i class="fas fa-sticky-note mr-1"></i>
                                ${order.instructions}
                            </div>
                        ` : ''}
                    </div>
                </td>
                <td class="py-4 px-6 font-bold">$${order.total.toFixed(2)}</td>
                <td class="py-4 px-6">
                    <span class="px-3 py-1 rounded-full text-sm font-medium ${statusColors[order.status]}">
                        ${statusLabels[order.status]}
                    </span>
                </td>
                <td class="py-4 px-6">
                    <div class="flex space-x-2">
                        ${order.status !== 'completed' ? `
                            <button onclick="updateOrderStatus('${order.id}', 'preparing')" 
                                    class="px-3 py-1 bg-orange-100 text-orange-700 rounded hover:bg-orange-200 ${order.status === 'preparing' ? 'ring-2 ring-orange-300' : ''}">
                                <i class="fas fa-fire mr-1"></i> Preparing
                            </button>
                            <button onclick="updateOrderStatus('${order.id}', 'ready')" 
                                    class="px-3 py-1 bg-green-100 text-green-700 rounded hover:bg-green-200 ${order.status === 'ready' ? 'ring-2 ring-green-300' : ''}">
                                <i class="fas fa-check mr-1"></i> Ready
                            </button>
                            <button onclick="updateOrderStatus('${order.id}', 'completed')" 
                                    class="px-3 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200">
                                <i class="fas fa-flag-checkered mr-1"></i> Complete
                            </button>
                        ` : `
                            <button onclick="deleteOrder('${order.id}')" 
                                    class="px-3 py-1 bg-red-100 text-red-700 rounded hover:bg-red-200">
                                <i class="fas fa-trash mr-1"></i> Remove
                            </button>
                        `}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function filterOrders(status) {
    currentFilter = status;
    renderOrders();

    // Update button styles
    document.querySelectorAll('.flex-wrap button').forEach(btn => {
        btn.classList.remove('ring-2', 'ring-blue-300');
        if (btn.textContent.toLowerCase().includes(status)) {
            btn.classList.add('ring-2', 'ring-blue-300');
        }
    });
}

function updateOrderStatus(orderId, newStatus) {
    db.collection('orders').doc(orderId).update({
        status: newStatus,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    })
        .then(() => {
            console.log(`Order ${orderId} updated to ${newStatus}`);
            showNotification(`Order status updated to ${newStatus}`);
        })
        .catch(error => {
            console.error('Error updating order:', error);
            alert('Error updating order. Please try again.');
        });
}

function deleteOrder(orderId) {
    if (confirm('Are you sure you want to delete this order?')) {
        db.collection('orders').doc(orderId).delete()
            .then(() => {
                console.log(`Order ${orderId} deleted`);
                showNotification('Order deleted successfully');
            })
            .catch(error => {
                console.error('Error deleting order:', error);
                alert('Error deleting order. Please try again.');
            });
    }
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'fixed top-4 right-4 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-slide-in';
    notification.innerHTML = `
        <div class="flex items-center">
            <i class="fas fa-check-circle mr-3"></i>
            <span>${message}</span>
        </div>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('animate-fade-out');
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 500);
    }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes fadeOut {
        from { opacity: 1; }
        to { opacity: 0; }
    }
    .animate-slide-in {
        animation: slideIn 0.3s ease-out;
    }
    .animate-fade-out {
        animation: fadeOut 0.5s ease-out forwards;
    }
`;
document.head.appendChild(style);