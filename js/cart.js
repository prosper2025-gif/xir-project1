// cart.js - Service Cart Management for ECU Tuning Platform

class ServiceCart {
    constructor() {
        this.storageKey = 'ecu_tuning_cart';
        this.fileStorageKey = 'ecu_upload_info';
        this.cart = this.loadCart();
        this.fileInfo = this.loadFileInfo();
        this.subscribers = [];
    }

    // Initialize cart from localStorage
    loadCart() {
        const savedCart = localStorage.getItem(this.storageKey);
        return savedCart ? JSON.parse(savedCart) : [];
    }

    // Initialize file info from localStorage
    loadFileInfo() {
        const savedFileInfo = localStorage.getItem(this.fileStorageKey);
        return savedFileInfo ? JSON.parse(savedFileInfo) : null;
    }

    // Save current cart state to localStorage
    saveCart() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.cart));
        this.notifySubscribers();
    }

    // Save file info to localStorage
    saveFileInfo() {
        if (this.fileInfo) {
            localStorage.setItem(this.fileStorageKey, JSON.stringify(this.fileInfo));
        } else {
            localStorage.removeItem(this.fileStorageKey);
        }
        this.notifySubscribers();
    }

    // Notify all UI subscribers about state changes
    notifySubscribers() {
        this.subscribers.forEach(callback => callback(this.getCartState()));
    }

    // Subscribe to cart changes (for UI updates)
    subscribe(callback) {
        this.subscribers.push(callback);
        callback(this.getCartState()); // Immediate callback with current state
        return () => {
            this.subscribers = this.subscribers.filter(cb => cb !== callback);
        };
    }

    // Get complete cart state
    getCartState() {
        return {
            items: [...this.cart],
            fileInfo: this.fileInfo ? { ...this.fileInfo } : null,
            total: this.getCartTotal(),
            itemCount: this.cart.length
        };
    }

    // Add a service to the cart (prevents duplicates)
    addToCart(serviceId, name, price) {
        // Validate inputs
        if (!serviceId || !name || typeof price !== 'number' || price < 0) {
            console.error('Invalid service data:', { serviceId, name, price });
            return false;
        }

        // Check for duplicate
        const exists = this.cart.some(item => item.serviceId === serviceId);
        if (exists) {
            console.warn(`Service "${name}" is already in cart`);
            return false;
        }

        // Add to cart
        this.cart.push({
            serviceId,
            name,
            price,
            addedAt: new Date().toISOString()
        });

        this.saveCart();
        console.log(`Added "${name}" to cart`);
        return true;
    }

    // Remove a service from cart
    removeFromCart(serviceId) {
        const initialLength = this.cart.length;
        this.cart = this.cart.filter(item => item.serviceId !== serviceId);
        
        if (this.cart.length !== initialLength) {
            this.saveCart();
            console.log(`Removed item with ID: ${serviceId}`);
            return true;
        }
        
        console.warn(`Item with ID ${serviceId} not found in cart`);
        return false;
    }

    // Update ECU file information
    updateFileInfo(fileName, fileSize, ecuType) {
        // Validate inputs
        if (!fileName || !ecuType) {
            console.error('File name and ECU type are required');
            return false;
        }

        this.fileInfo = {
            fileName: fileName,
            fileSize: this.formatFileSize(fileSize),
            fileSizeBytes: fileSize,
            ecuType: ecuType,
            uploadedAt: new Date().toISOString()
        };

        this.saveFileInfo();
        console.log('File info updated:', this.fileInfo);
        return true;
    }

    // Helper to format file size
    formatFileSize(bytes) {
        if (!bytes || bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Get cart total
    getCartTotal() {
        return this.cart.reduce((total, item) => total + item.price, 0);
    }

    // Clear everything (cart and file info)
    clearCart() {
        this.cart = [];
        this.fileInfo = null;
        localStorage.removeItem(this.storageKey);
        localStorage.removeItem(this.fileStorageKey);
        this.notifySubscribers();
        console.log('Cart and file info cleared');
        return true;
    }

    // Generate WhatsApp message text
    generateWhatsAppMessage() {
        let message = '*NEW ECU TUNING ORDER*%0A%0A';
        
        // Add file information if available
        if (this.fileInfo) {
            message += `*📁 File Details*%0A`;
            message += `File: ${this.fileInfo.fileName}%0A`;
            message += `Size: ${this.fileInfo.fileSize}%0A`;
            message += `ECU Type: ${this.fileInfo.ecuType}%0A`;
            message += `%0A`;
        } else {
            message += `*⚠️ No ECU File Uploaded*%0A`;
            message += `Please upload your ECU file%0A%0A`;
        }
        
        // Add services
        if (this.cart.length > 0) {
            message += `*🛒 Services Selected*%0A`;
            this.cart.forEach((item, index) => {
                message += `${index + 1}. ${item.name} - *$${item.price}*%0A`;
            });
            message += `%0A`;
            message += `*💰 Total: $${this.getCartTotal()}*%0A`;
        } else {
            message += `*❌ No Services Selected*%0A`;
        }
        
        // Add order instructions
        message += `%0A`;
        message += `*📋 Order Details*%0A`;
        message += `Order Date: ${new Date().toLocaleString()}%0A`;
        message += `%0A`;
        message += `*Please confirm this order and provide payment instructions.*`;
        
        return message;
    }

    // Generate WhatsApp link with phone number
    generateWhatsAppLink(phoneNumber) {
        // Clean phone number (remove spaces, dashes, etc.)
        const cleanNumber = phoneNumber.toString().replace(/[^\d+]/g, '');
        
        // Ensure number starts with country code (default to + if not present)
        const formattedNumber = cleanNumber.startsWith('+') ? cleanNumber : `+${cleanNumber}`;
        
        const message = this.generateWhatsAppMessage();
        const encodedMessage = encodeURIComponent(message);
        
        return `https://wa.me/${formattedNumber}?text=${encodedMessage}`;
    }

    // Get cart summary for UI badges
    getCartCount() {
        return this.cart.length;
    }

    // Check if cart has items and file
    isReadyForCheckout() {
        return this.cart.length > 0 && this.fileInfo !== null;
    }
}

// Create a singleton instance
const cart = new ServiceCart();

// ============================================
// UI Rendering Functions (for sidebar integration)
// ============================================

// Render cart items in the sidebar/checkout area
function renderCart() {
    const cartContainer = document.getElementById('cart-items-container');
    const cartCountBadge = document.getElementById('cart-count');
    const cartTotalElement = document.getElementById('cart-total');
    const checkoutButton = document.getElementById('checkout-btn');
    const fileStatusElement = document.getElementById('file-status');
    
    const state = cart.getCartState();
    
    // Update cart count badge
    if (cartCountBadge) {
        cartCountBadge.textContent = state.itemCount;
        cartCountBadge.style.display = state.itemCount > 0 ? 'inline-block' : 'none';
    }
    
    // Update file status display
    if (fileStatusElement) {
        if (state.fileInfo) {
            fileStatusElement.innerHTML = `
                <div class="file-info success">
                    ✅ File: ${state.fileInfo.fileName}<br>
                    ECU: ${state.fileInfo.ecuType}
                    <button class="remove-file-btn" onclick="removeFile()">Remove</button>
                </div>
            `;
        } else {
            fileStatusElement.innerHTML = `
                <div class="file-info warning">
                    ⚠️ No ECU file uploaded. Please upload your ECU file.
                </div>
            `;
        }
    }
    
    // Render cart items
    if (cartContainer) {
        if (state.items.length === 0) {
            cartContainer.innerHTML = `
                <div class="empty-cart">
                    🛒 Your cart is empty
                </div>
            `;
        } else {
            cartContainer.innerHTML = state.items.map(item => `
                <div class="cart-item" data-id="${item.serviceId}">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${escapeHtml(item.name)}</div>
                        <div class="cart-item-price">$${item.price}</div>
                    </div>
                    <button class="remove-item-btn" onclick="removeFromCart('${item.serviceId}')">
                        Remove
                    </button>
                </div>
            `).join('');
        }
    }
    
    // Update total
    if (cartTotalElement) {
        cartTotalElement.textContent = `$${state.total}`;
    }
    
    // Enable/disable checkout button
    if (checkoutButton) {
        const isReady = cart.isReadyForCheckout();
        checkoutButton.disabled = !isReady;
        checkoutButton.title = isReady ? 'Proceed to WhatsApp checkout' : 'Please add services and upload ECU file';
        
        if (!isReady && state.items.length === 0) {
            checkoutButton.textContent = 'Add Services to Cart';
        } else if (!isReady && !state.fileInfo) {
            checkoutButton.textContent = 'Upload ECU File First';
        } else {
            checkoutButton.textContent = 'Checkout via WhatsApp';
        }
    }
}

// Remove file info
function removeFile() {
    cart.updateFileInfo(null, null, null);
    renderCart();
}

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// Public API Functions (for global access)
// ============================================

// Add to cart wrapper
function addToCart(serviceId, name, price) {
    const success = cart.addToCart(serviceId, name, price);
    if (success) {
        renderCart();
        showNotification(`Added ${name} to cart!`, 'success');
    } else {
        showNotification(`${name} is already in your cart!`, 'warning');
    }
    return success;
}

// Remove from cart wrapper
function removeFromCart(serviceId) {
    const success = cart.removeFromCart(serviceId);
    if (success) {
        renderCart();
        showNotification('Item removed from cart', 'info');
    }
    return success;
}

// Update file info wrapper (call this after file upload)
function updateFileInfo(fileName, fileSize, ecuType) {
    const success = cart.updateFileInfo(fileName, fileSize, ecuType);
    if (success) {
        renderCart();
        showNotification('ECU file information saved!', 'success');
    } else {
        showNotification('Failed to save file information', 'error');
    }
    return success;
}

// Clear cart wrapper
function clearCart() {
    if (confirm('Are you sure you want to clear your cart?')) {
        cart.clearCart();
        renderCart();
        showNotification('Cart cleared successfully', 'info');
    }
}

// Checkout wrapper
function checkoutViaWhatsApp(phoneNumber) {
    const state = cart.getCartState();
    
    // Validate before checkout
    if (state.items.length === 0) {
        showNotification('Please add services to your cart first', 'warning');
        return false;
    }
    
    if (!state.fileInfo) {
        showNotification('Please upload your ECU file first', 'warning');
        return false;
    }
    
    const whatsappLink = cart.generateWhatsAppLink(phoneNumber);
    window.open(whatsappLink, '_blank');
    
    // Optional: Clear cart after successful redirect
    // cart.clearCart();
    // renderCart();
    
    return true;
}

// Show notification (simple implementation)
function showNotification(message, type = 'info') {
    // Create notification element if it doesn't exist
    let notification = document.getElementById('cart-notification');
    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'cart-notification';
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 8px;
            color: white;
            font-weight: bold;
            z-index: 10000;
            animation: slideIn 0.3s ease-out;
            max-width: 300px;
        `;
        document.body.appendChild(notification);
        
        // Add animation styles
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Set color based on type
    const colors = {
        success: '#4CAF50',
        error: '#f44336',
        warning: '#ff9800',
        info: '#2196F3'
    };
    
    notification.style.backgroundColor = colors[type] || colors.info;
    notification.textContent = message;
    notification.style.display = 'block';
    
    // Auto-hide after 3 seconds
    setTimeout(() => {
        notification.style.display = 'none';
    }, 3000);
}

// Subscribe to cart changes for real-time updates
cart.subscribe(() => {
    renderCart();
});

// Initialize render when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderCart);
} else {
    renderCart();
}

// Export for use in other modules (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { cart, addToCart, removeFromCart, updateFileInfo, clearCart, checkoutViaWhatsApp, renderCart };
}

// Make functions globally available for inline onclick handlers
window.cart = cart;
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateFileInfo = updateFileInfo;
window.clearCart = clearCart;
window.checkoutViaWhatsApp = checkoutViaWhatsApp;
window.removeFile = removeFile;