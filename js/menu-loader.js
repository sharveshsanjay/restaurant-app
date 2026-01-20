// js/menu-loader.js
// Central menu loading and management utility

// Declare variables without initialization
let menuData = null;
let categories = [];
let menuItems = [];
let menuSettings = {};

// Load menu data from JSON file
async function loadMenuData() {
    try {
        const response = await fetch('data/menu.json');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        
        // Assign to the outer variables
        menuData = data;
        categories = data.categories || [];
        menuItems = data.items || [];
        menuSettings = data.settings || {};
        
        console.log('Menu data loaded successfully:', {
            categories: categories.length,
            items: menuItems.length,
            settings: menuSettings
        });
        
        return menuData;
    } catch (error) {
        console.error('Error loading menu data:', error);
        
        // Fallback to default data if JSON fails to load
        const fallbackData = getDefaultMenuData();
        menuData = fallbackData;
        categories = fallbackData.categories || [];
        menuItems = fallbackData.items || [];
        menuSettings = fallbackData.settings || {};
        
        console.log('Using fallback menu data');
        return menuData;
    }
}

// Get default menu data (fallback)
function getDefaultMenuData() {
    return {
        categories: [
            { id: 'appetizers', name: 'Appetizers', description: 'Start your meal right' },
            { id: 'main', name: 'Main Course', description: 'Hearty main dishes' },
            { id: 'desserts', name: 'Desserts', description: 'Sweet endings' },
            { id: 'drinks', name: 'Drinks', description: 'Refreshing beverages' }
        ],
        items: [
            { id: 1, name: "Garlic Bread", description: "Freshly baked", price: 5.99, category: "appetizers", available: true, stock: 50 },
            { id: 2, name: "Classic Burger", description: "Beef patty with cheese", price: 12.99, category: "main", available: true, stock: 25 },
            { id: 3, name: "Chocolate Cake", description: "Warm cake with molten center", price: 8.99, category: "desserts", available: true, stock: 40 },
            { id: 4, name: "Coca Cola", description: "330ml can", price: 2.99, category: "drinks", available: true, stock: 100 }
        ],
        settings: {
            taxRate: 0.10,
            currency: "$",
            enableStock: true,
            lowStockThreshold: 10
        }
    };
}

// Get all menu items
function getAllMenuItems() {
    return menuItems || [];
}

// Get available menu items (filtered by stock and availability)
function getAvailableMenuItems() {
    if (!menuItems || menuItems.length === 0) return [];
    
    if (menuSettings.enableStock) {
        return menuItems.filter(item => item.available && item.stock > 0);
    }
    return menuItems.filter(item => item.available);
}

// Get items by category
function getItemsByCategory(categoryId) {
    if (!menuItems || menuItems.length === 0) return [];
    
    const items = menuSettings.enableStock 
        ? menuItems.filter(item => item.category === categoryId && item.available && item.stock > 0)
        : menuItems.filter(item => item.category === categoryId && item.available);
    
    return items;
}

// Get all categories
function getAllCategories() {
    return categories || [];
}

// Get menu item by ID
function getMenuItemById(itemId) {
    if (!menuItems || menuItems.length === 0) return null;
    return menuItems.find(item => item.id == itemId);
}

// Get menu settings
function getMenuSettings() {
    return menuSettings || {};
}

// Update item stock (for super admin)
function updateItemStock(itemId, newStock) {
    if (!menuItems || menuItems.length === 0) return false;
    
    const itemIndex = menuItems.findIndex(item => item.id == itemId);
    if (itemIndex !== -1) {
        menuItems[itemIndex].stock = parseInt(newStock);
        menuItems[itemIndex].available = newStock > 0;
        return true;
    }
    return false;
}

// Toggle item availability
function toggleItemAvailability(itemId) {
    if (!menuItems || menuItems.length === 0) return false;
    
    const itemIndex = menuItems.findIndex(item => item.id == itemId);
    if (itemIndex !== -1) {
        menuItems[itemIndex].available = !menuItems[itemIndex].available;
        return menuItems[itemIndex].available;
    }
    return false;
}

// Update item price
function updateItemPrice(itemId, newPrice) {
    if (!menuItems || menuItems.length === 0) return false;
    
    const itemIndex = menuItems.findIndex(item => item.id == itemId);
    if (itemIndex !== -1) {
        menuItems[itemIndex].price = parseFloat(newPrice);
        return true;
    }
    return false;
}

// Add new menu item
function addMenuItem(newItem) {
    if (!menuItems) menuItems = [];
    
    const maxId = Math.max(...menuItems.map(item => item.id), 0);
    newItem.id = maxId + 1;
    menuItems.push(newItem);
    return newItem.id;
}

// Remove menu item
function removeMenuItem(itemId) {
    if (!menuItems || menuItems.length === 0) return false;
    
    const itemIndex = menuItems.findIndex(item => item.id == itemId);
    if (itemIndex !== -1) {
        menuItems.splice(itemIndex, 1);
        return true;
    }
    return false;
}

// Save menu data back to JSON (in a real app, this would save to server/Firestore)
async function saveMenuData() {
    try {
        // In a real application, you would send this to your server
        // For now, we'll just update the local object and log it
        menuData = {
            categories: categories,
            items: menuItems,
            settings: menuSettings
        };
        
        console.log('Menu data updated:', menuData);
        
        // If you have a backend API, you would do:
        // const response = await fetch('/api/menu/update', {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify(menuData)
        // });
        
        return true;
    } catch (error) {
        console.error('Error saving menu data:', error);
        return false;
    }
}

// Get items with low stock
function getLowStockItems() {
    if (!menuItems || menuItems.length === 0) return [];
    if (!menuSettings.enableStock) return [];
    
    return menuItems.filter(item => 
        item.stock > 0 && 
        item.stock <= menuSettings.lowStockThreshold
    );
}

// Get out of stock items
function getOutOfStockItems() {
    if (!menuItems || menuItems.length === 0) return [];
    if (!menuSettings.enableStock) return [];
    
    return menuItems.filter(item => item.stock <= 0);
}

// Get popular items
function getPopularItems() {
    if (!menuItems || menuItems.length === 0) return [];
    return menuItems.filter(item => item.popular);
}

// Get vegetarian items
function getVegetarianItems() {
    if (!menuItems || menuItems.length === 0) return [];
    return menuItems.filter(item => item.vegetarian);
}

// Get spicy items
function getSpicyItems() {
    if (!menuItems || menuItems.length === 0) return [];
    return menuItems.filter(item => item.spicy);
}

// Filter items by multiple criteria
function filterItems(criteria) {
    if (!menuItems || menuItems.length === 0) return [];
    
    return menuItems.filter(item => {
        let match = true;
        
        if (criteria.category && item.category !== criteria.category) {
            match = false;
        }
        
        if (criteria.available !== undefined && item.available !== criteria.available) {
            match = false;
        }
        
        if (criteria.vegetarian !== undefined && item.vegetarian !== criteria.vegetarian) {
            match = false;
        }
        
        if (criteria.spicy !== undefined && item.spicy !== criteria.spicy) {
            match = false;
        }
        
        if (criteria.maxPrice && item.price > criteria.maxPrice) {
            match = false;
        }
        
        if (criteria.minPrice && item.price < criteria.minPrice) {
            match = false;
        }
        
        if (criteria.searchTerm) {
            const searchLower = criteria.searchTerm.toLowerCase();
            if (!item.name.toLowerCase().includes(searchLower) && 
                !item.description.toLowerCase().includes(searchLower)) {
                match = false;
            }
        }
        
        return match;
    });
}

// Initialize menu system
async function initializeMenuSystem() {
    await loadMenuData();
    console.log('Menu system initialized');
    return menuData;
}

// Export for use in other files
window.MenuSystem = {
    loadMenuData,
    getAllMenuItems,
    getAvailableMenuItems,
    getItemsByCategory,
    getAllCategories,
    getMenuItemById,
    getMenuSettings,
    updateItemStock,
    toggleItemAvailability,
    updateItemPrice,
    addMenuItem,
    removeMenuItem,
    saveMenuData,
    getLowStockItems,
    getOutOfStockItems,
    getPopularItems,
    getVegetarianItems,
    getSpicyItems,
    filterItems,
    initializeMenuSystem
};