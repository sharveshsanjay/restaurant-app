// js/menu.js (Updated)
let currentTable = null;
let cart = [];

// Initialize on page load
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Customer menu page loading...');
    
    // Get table number
    const urlParams = new URLSearchParams(window.location.search);
    currentTable = urlParams.get('table') || '1';
    
    // Update display
    document.getElementById('table-info').textContent = `Table ${currentTable}`;
    
    // Initialize menu system
    await MenuSystem.initializeMenuSystem();
    
    // Load menu
    loadMenu();
    
    // Load cart
    loadCartFromStorage();
    updateCartDisplay();
});

function loadMenu() {
    const menuContainer = document.getElementById('menu-container');
    
    // Check if menu system is initialized
    if (!window.MenuSystem) {
        menuContainer.innerHTML = `
            <div class="col-span-full text-center py-12">
                <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p class="mt-4 text-gray-600">Initializing menu system...</p>
            </div>
        `;
        return;
    }
    
    const categories = MenuSystem.getAllCategories();
    const availableItems = MenuSystem.getAvailableMenuItems();
    
    if (availableItems.length === 0) {
        menuContainer.innerHTML = `
            <div class="col-span-full text-center py-12">
                <i class="fas fa-utensils text-4xl text-gray-300 mb-4"></i>
                <p class="text-gray-600">No menu items available</p>
                <p class="text-sm text-gray-500 mt-2">Please check back later</p>
            </div>
        `;
        return;
    }
    
    // Render categories filter
    const categoriesContainer = document.querySelector('.flex-wrap');
    if (categoriesContainer) {
        categoriesContainer.innerHTML = `
            <button onclick="filterCategory('all')" class="category-btn bg-blue-600 text-white px-4 py-2 rounded-lg">All</button>
            ${categories.map(cat => `
                <button onclick="filterCategory('${cat.id}')" class="category-btn bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300">
                    ${cat.name}
                </button>
            `).join('')}
        `;
    }
    
    // Render menu items
    menuContainer.innerHTML = availableItems.map(item => {
        const settings = MenuSystem.getMenuSettings();
        const isLowStock = settings.enableStock && item.stock <= settings.lowStockThreshold;
        const stockMessage = isLowStock ? `Only ${item.stock} left!` : '';
        
        return `
            <div class="menu-item bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition duration-300" data-category="${item.category}">
                <div class="h-48 bg-gray-200 flex items-center justify-center relative">
                    <div class="text-gray-400">
                        <i class="fas fa-utensils text-4xl"></i>
                        <p class="mt-2">${item.name}</p>
                    </div>
                    ${isLowStock ? `
                        <div class="absolute top-2 right-2 bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded">
                            <i class="fas fa-exclamation-triangle mr-1"></i>Low Stock
                        </div>
                    ` : ''}
                    ${item.stock <= 0 ? `
                        <div class="absolute top-2 right-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                            <i class="fas fa-times mr-1"></i>Out of Stock
                        </div>
                    ` : ''}
                </div>
                <div class="p-6">
                    <div class="flex justify-between items-start mb-2">
                        <h3 class="font-bold text-xl text-gray-800">${item.name}</h3>
                        <div class="text-right">
                            <span class="font-bold text-green-600">$${item.price.toFixed(2)}</span>
                            ${settings.enableStock ? `
                                <div class="text-xs ${isLowStock ? 'text-yellow-600' : 'text-gray-500'}">
                                    ${item.stock > 0 ? `${item.stock} available` : 'Out of stock'}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                    <p class="text-gray-600 mb-4">${item.description}</p>
                    
                    ${settings.showCalories && item.calories ? `
                        <div class="flex items-center text-sm text-gray-500 mb-2">
                            <i class="fas fa-fire mr-2"></i>
                            <span>${item.calories} calories</span>
                        </div>
                    ` : ''}
                    
                    ${settings.showPrepTime && item.prepTime ? `
                        <div class="flex items-center text-sm text-gray-500 mb-4">
                            <i class="fas fa-clock mr-2"></i>
                            <span>${item.prepTime} min</span>
                        </div>
                    ` : ''}
                    
                    <div class="flex items-center justify-between">
                        <div class="flex space-x-1">
                            ${item.vegetarian ? `
                                <span class="text-xs px-2 py-1 bg-green-100 text-green-800 rounded">Vegetarian</span>
                            ` : ''}
                            ${item.spicy ? `
                                <span class="text-xs px-2 py-1 bg-red-100 text-red-800 rounded">Spicy</span>
                            ` : ''}
                        </div>
                        <button onclick="addToCart(${item.id})" 
                                class="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-300 ${item.stock <= 0 ? 'opacity-50 cursor-not-allowed' : ''}"
                                ${item.stock <= 0 ? 'disabled' : ''}>
                            <i class="fas fa-plus mr-1"></i> Add to Cart
                        </button>
                    </div>
                    ${stockMessage ? `
                        <div class="mt-2 text-xs text-yellow-600">
                            <i class="fas fa-info-circle mr-1"></i>${stockMessage}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function filterCategory(category) {
    const items = document.querySelectorAll('.menu-item');
    const buttons = document.querySelectorAll('.category-btn');
    
    // Update active button
    buttons.forEach(btn => {
        if (btn.textContent.trim().toLowerCase() === category || 
            (category === 'all' && btn.textContent === 'All')) {
            btn.classList.add('bg-blue-600', 'text-white');
            btn.classList.remove('bg-gray-200', 'text-gray-800');
        } else {
            btn.classList.remove('bg-blue-600', 'text-white');
            btn.classList.add('bg-gray-200', 'text-gray-800');
        }
    });
    
    // Filter items
    items.forEach(item => {
        if (category === 'all' || item.dataset.category === category) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function addToCart(itemId) {
    const item = MenuSystem.getMenuItemById(itemId);
    const settings = MenuSystem.getMenuSettings();
    
    if (!item) {
        showNotification('Item not found', 'error');
        return;
    }
    
    if (!item.available) {
        showNotification('This item is currently unavailable', 'error');
        return;
    }
    
    if (settings.enableStock && item.stock <= 0) {
        showNotification('Item out of stock', 'error');
        return;
    }
    
    const existingItem = cart.find(i => i.id === itemId);
    
    if (existingItem) {
        // Check if adding more exceeds stock
        if (settings.enableStock && existingItem.quantity >= item.stock) {
            showNotification(`Only ${item.stock} items available`, 'error');
            return;
        }
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: item.id,
            name: item.name,
            price: item.price,
            stock: item.stock,
            quantity: 1
        });
    }
    
    saveCartToStorage();
    updateCartDisplay();
    showNotification(`${item.name} added to cart!`);
}

function showNotification(message, type = 'success') {
    // Create notification element
    const notification = document.createElement('div');
    const bgColor = type === 'error' ? 'bg-red-600' : 'bg-green-600';
    const icon = type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle';
    
    notification.className = `fixed top-4 right-4 ${bgColor} text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-slide-in`;
    notification.innerHTML = `
        <div class="flex items-center">
            <i class="fas ${icon} mr-3"></i>
            <span>${message}</span>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Remove after appropriate time
    const duration = type === 'error' ? 5000 : 3000;
    setTimeout(() => {
        notification.classList.add('animate-fade-out');
        setTimeout(() => {
            if (notification.parentNode) {
                document.body.removeChild(notification);
            }
        }, 500);
    }, duration);
}

// Add CSS animations if not already present
if (!document.querySelector('#menu-animations')) {
    const style = document.createElement('style');
    style.id = 'menu-animations';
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
}

// Cart functions
function saveCartToStorage() {
    if (currentTable) {
        localStorage.setItem(`restaurant_cart_table_${currentTable}`, JSON.stringify(cart));
    }
}

function loadCartFromStorage() {
    if (currentTable) {
        const savedCart = localStorage.getItem(`restaurant_cart_table_${currentTable}`);
        if (savedCart) {
            try {
                cart = JSON.parse(savedCart);
            } catch (e) {
                cart = [];
            }
        }
    }
}

function updateCartDisplay() {
    const cartContainer = document.getElementById('cart-items');
    const subtotalElement = document.getElementById('subtotal');
    const taxElement = document.getElementById('tax');
    const totalElement = document.getElementById('total');
    const orderButton = document.getElementById('place-order-btn');
    
    if (!cartContainer || !subtotalElement || !taxElement || !totalElement || !orderButton) return;
    
    if (cart.length === 0) {
        cartContainer.innerHTML = '<p class="text-gray-500 text-center py-4">Your cart is empty</p>';
        subtotalElement.textContent = '$0.00';
        taxElement.textContent = '$0.00';
        totalElement.textContent = '$0.00';
        orderButton.disabled = true;
        return;
    }
    
    // Calculate totals
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const taxRate = MenuSystem.getMenuSettings().taxRate || 0.10;
    const tax = subtotal * taxRate;
    const total = subtotal + tax;
    
    // Update totals
    subtotalElement.textContent = `$${subtotal.toFixed(2)}`;
    taxElement.textContent = `$${tax.toFixed(2)}`;
    totalElement.textContent = `$${total.toFixed(2)}`;
    orderButton.disabled = false;
    
    // Render cart items
    cartContainer.innerHTML = cart.map(item => `
        <div class="cart-item flex items-center justify-between py-3 border-b">
            <div class="flex-1">
                <h4 class="font-semibold text-gray-800">${item.name}</h4>
                <p class="text-sm text-gray-600">$${item.price.toFixed(2)} each</p>
            </div>
            <div class="flex items-center">
                <button onclick="updateQuantity(${item.id}, -1)" class="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300">
                    <i class="fas fa-minus text-gray-700"></i>
                </button>
                <span class="mx-3 font-bold">${item.quantity}</span>
                <button onclick="updateQuantity(${item.id}, 1)" class="w-8 h-8 rounded-full bg-gray-200 hover:bg-gray-300">
                    <i class="fas fa-plus text-gray-700"></i>
                </button>
                <button onclick="removeFromCart(${item.id})" class="ml-4 text-red-500 hover:text-red-700">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function updateQuantity(itemId, change) {
    const item = cart.find(i => i.id === itemId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(itemId);
        } else {
            // Check stock limit
            const menuItem = MenuSystem.getMenuItemById(itemId);
            const settings = MenuSystem.getMenuSettings();
            
            if (settings.enableStock && menuItem && item.quantity > menuItem.stock) {
                item.quantity = menuItem.stock;
                showNotification(`Only ${menuItem.stock} items available`, 'error');
            }
            
            saveCartToStorage();
            updateCartDisplay();
        }
    }
}

function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    saveCartToStorage();
    updateCartDisplay();
    showNotification('Item removed from cart');
}

function placeOrder() {
    if (cart.length === 0) {
        showNotification('Your cart is empty!', 'error');
        return;
    }
    
    // Check stock availability before placing order
    const unavailableItems = [];
    cart.forEach(cartItem => {
        const menuItem = MenuSystem.getMenuItemById(cartItem.id);
        const settings = MenuSystem.getMenuSettings();
        
        if (settings.enableStock && menuItem && cartItem.quantity > menuItem.stock) {
            unavailableItems.push({
                name: menuItem.name,
                available: menuItem.stock,
                requested: cartItem.quantity
            });
        }
    });
    
    if (unavailableItems.length > 0) {
        let message = 'Some items are not available in requested quantity:\n';
        unavailableItems.forEach(item => {
            message += `${item.name}: ${item.available} available (requested ${item.requested})\n`;
        });
        alert(message);
        return;
    }
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const taxRate = MenuSystem.getMenuSettings().taxRate || 0.10;
    const tax = subtotal * taxRate;
    const total = subtotal + tax;
    
    const order = {
        table: currentTable,
        items: cart.map(item => ({
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            total: item.price * item.quantity
        })),
        subtotal: parseFloat(subtotal.toFixed(2)),
        tax: parseFloat(tax.toFixed(2)),
        total: parseFloat(total.toFixed(2)),
        instructions: document.getElementById('instructions').value || '',
        status: 'pending',
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        createdAt: new Date().toISOString()
    };
    
    console.log('Attempting to place order:', order);
    
    // Check if Firestore is available
    if (!window.db) {
        showNotification('Database connection error. Please refresh.', 'error');
        console.error('Firestore not available');
        return;
    }
    
    // Disable button during submission
    const orderBtn = document.getElementById('place-order-btn');
    if (orderBtn) {
        orderBtn.disabled = true;
        orderBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Processing...';
    }
    
    // Save to Firestore
    window.db.collection('orders').add(order)
        .then(docRef => {
            console.log('Order placed successfully! ID:', docRef.id);
            showNotification('Order placed successfully!', 'success');
            
            // Clear cart
            cart = [];
            saveCartToStorage();
            updateCartDisplay();
            
            // Show confirmation
            const confirmation = document.getElementById('order-confirmation');
            if (confirmation) confirmation.classList.remove('hidden');
            
            // Hide order button
            if (orderBtn) orderBtn.classList.add('hidden');
        })
        .catch(error => {
            console.error('Error placing order:', error);
            let errorMsg = 'Failed to place order. ';
            
            if (error.code === 'permission-denied') {
                errorMsg += 'Please check Firebase security rules.';
            } else if (error.code === 'unavailable') {
                errorMsg += 'Network error. Check connection.';
            } else {
                errorMsg += error.message;
            }
            
            showNotification(errorMsg, 'error');
            
            // Re-enable button
            if (orderBtn) {
                orderBtn.disabled = false;
                orderBtn.innerHTML = '<i class="fas fa-paper-plane mr-2"></i> Place Order';
            }
        });
}

function resetCart() {
    const confirmation = document.getElementById('order-confirmation');
    const orderBtn = document.getElementById('place-order-btn');
    
    if (confirmation) confirmation.classList.add('hidden');
    if (orderBtn) orderBtn.classList.remove('hidden');
    
    document.getElementById('instructions').value = '';
}