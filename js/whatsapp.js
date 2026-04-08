// ============================================
// WHATSAPP CHECKOUT ENGINE v3.0
// Professional Order Receipt Generator
// For ECU Tuning Platform
// ============================================

// ============================================
// CONFIGURATION - MODIFY THIS SECTION ONLY
// ============================================

const WHATSAPP_CONFIG = {
    // WhatsApp Business Number (include country code, no plus sign or spaces)
    // Example: "1234567890" for US/Canada, "447123456789" for UK
    BUSINESS_NUMBER: "2349034388861", // 👈 CHANGE THIS TO YOUR BUSINESS NUMBER
    
    // Storage Keys (must match cart.js)
    STORAGE_KEYS: {
        CART: 'ecu_tuning_cart'
    },
    
    // Order Settings
    CURRENCY_SYMBOL: "$",
    TURNAROUND_TIME: "< 24 Hours",
    
    // UI Elements IDs
    UI_ELEMENTS: {
        FILE_NAME_INPUT: 'fileName',
        ECU_TYPE_INPUT: 'ecuType'
    }
};

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Generates a unique order ID
 * Format: ECU-[4 digits]-[5 random uppercase letters]
 * Example: ECU-6109-EEA6E
 * @returns {string} Unique order ID
 */
function generateID() {
    // Generate 4 random digits (1000-9999)
    const randomDigits = Math.floor(1000 + Math.random() * 9000);
    
    // Generate 5 random uppercase letters
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let randomLetters = '';
    for (let i = 0; i < 5; i++) {
        randomLetters += letters.charAt(Math.floor(Math.random() * letters.length));
    }
    
    return `ECU-${randomDigits}-${randomLetters}`;
}

/**
 * Gets current date in DD/MM/YYYY format
 * @returns {string} Formatted date
 */
function getCurrentDate() {
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const year = now.getFullYear();
    return `${day}/${month}/${year}`;
}

/**
 * Gets current time in HH:MM format (24-hour)
 * @returns {string} Formatted time
 */
function getCurrentTime() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
}

/**
 * Creates a border line with specified character
 * @param {string} char - Character to use for border
 * @param {number} length - Length of border
 * @returns {string} Border line
 */
function createBorder(char = '─', length = 36) {
    return char.repeat(length);
}

/**
 * Formats a line with label and price using dots for alignment
 * @param {string} label - Service name/label
 * @param {number} price - Price amount
 * @param {number} maxLabelLength - Maximum length for label (default: 25)
 * @returns {string} Formatted line with aligned price
 */
function formatLine(label, price, maxLabelLength = 25) {
    // Truncate label if too long
    let truncatedLabel = label.length > maxLabelLength ? 
        label.substring(0, maxLabelLength - 3) + '...' : 
        label;
    
    // Calculate dots needed
    const dotsNeeded = maxLabelLength - truncatedLabel.length;
    const dots = '.'.repeat(Math.max(0, dotsNeeded));
    
    // Format price with 2 decimal places
    const formattedPrice = `${WHATSAPP_CONFIG.CURRENCY_SYMBOL}${price.toFixed(2)}`;
    
    // Return aligned line
    return `  ${truncatedLabel} ${dots} ${formattedPrice}`;
}

/**
 * Retrieves cart items from localStorage
 * @returns {Array} Array of cart items or empty array
 */
function getCartItems() {
    try {
        const cartData = localStorage.getItem(WHATSAPP_CONFIG.STORAGE_KEYS.CART);
        if (!cartData) return [];
        
        const items = JSON.parse(cartData);
        return Array.isArray(items) ? items : [];
    } catch (error) {
        console.error('Error retrieving cart:', error);
        return [];
    }
}

/**
 * Calculates cart total from items
 * @param {Array} cartItems - Array of cart items
 * @returns {number} Total amount
 */
function calculateCartTotal(cartItems) {
    return cartItems.reduce((total, item) => {
        const price = typeof item.price === 'number' ? item.price : parseFloat(item.price);
        return total + (isNaN(price) ? 0 : price);
    }, 0);
}

/**
 * Clears cart from localStorage
 */
function clearCart() {
    try {
        localStorage.removeItem(WHATSAPP_CONFIG.STORAGE_KEYS.CART);
        console.log('Cart cleared successfully');
    } catch (error) {
        console.error('Error clearing cart:', error);
    }
}

/**
 * Shows a professional alert/notification
 * @param {string} message - Message to display
 * @param {string} type - Type: 'error', 'warning', 'info'
 */
function showAlert(message, type = 'error') {
    // Check if custom alert container exists
    let alertContainer = document.getElementById('whatsapp-alert');
    
    if (!alertContainer) {
        alertContainer = document.createElement('div');
        alertContainer.id = 'whatsapp-alert';
        alertContainer.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            min-width: 300px;
            max-width: 500px;
        `;
        document.body.appendChild(alertContainer);
    }
    
    const alert = document.createElement('div');
    const colors = {
        error: '#f44336',
        warning: '#ff9800',
        info: '#2196F3'
    };
    
    alert.style.cssText = `
        background: ${colors[type] || colors.error};
        color: white;
        padding: 15px 20px;
        margin-bottom: 10px;
        border-radius: 8px;
        font-weight: 500;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        animation: slideInRight 0.3s ease-out;
        cursor: pointer;
        font-family: 'Inter', monospace;
    `;
    alert.textContent = message;
    
    alert.onclick = () => alert.remove();
    
    alertContainer.appendChild(alert);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        if (alert.parentNode) alert.remove();
    }, 4000);
}

/**
 * Adds animation styles if not present
 */
function addAnimationStyles() {
    if (!document.querySelector('#whatsapp-alert-styles')) {
        const style = document.createElement('style');
        style.id = 'whatsapp-alert-styles';
        style.textContent = `
            @keyframes slideInRight {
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
}

// ============================================
// CORE RECEIPT CONSTRUCTION
// ============================================

/**
 * Validates all required data before order processing
 * @returns {Object} Validation result with status and message
 */
function validateOrderData() {
    // Get form inputs
    const fileNameInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.FILE_NAME_INPUT);
    const ecuTypeInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.ECU_TYPE_INPUT);
    
    const fileName = fileNameInput ? fileNameInput.value.trim() : '';
    const ecuType = ecuTypeInput ? ecuTypeInput.value.trim() : '';
    
    // Get cart items
    const cartItems = getCartItems();
    
    // Validation checks
    if (cartItems.length === 0) {
        return {
            isValid: false,
            message: '❌ Your cart is empty. Please add services before checking out.'
        };
    }
    
    if (!fileName) {
        return {
            isValid: false,
            message: '❌ Please enter the FILE NAME (e.g., BMW_F80_Stage1.bin)'
        };
    }
    
    if (!ecuType) {
        return {
            isValid: false,
            message: '❌ Please enter the ECU TYPE (e.g., Bosch EDC17C64)'
        };
    }
    
    return {
        isValid: true,
        message: 'Order validation passed',
        data: {
            fileName,
            ecuType,
            cartItems
        }
    };
}

/**
 * Constructs the complete professional receipt
 * @returns {string} Formatted receipt string
 */
function constructReceipt() {
    // Get form inputs
    const fileNameInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.FILE_NAME_INPUT);
    const ecuTypeInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.ECU_TYPE_INPUT);
    
    const fileName = fileNameInput ? fileNameInput.value.trim() : '';
    const ecuType = ecuTypeInput ? ecuTypeInput.value.trim() : '';
    
    // Get cart data
    const cartItems = getCartItems();
    const total = calculateCartTotal(cartItems);
    
    // Generate order metadata
    const orderId = generateID();
    const currentDate = getCurrentDate();
    const currentTime = getCurrentTime();
    const borderLine = createBorder('─', 36);
    const doubleBorderLine = createBorder('═', 36);
    
    // Start building receipt
    let receipt = [];
    
    // Header
    receipt.push(`RECEIPT: ${orderId}`);
    receipt.push(doubleBorderLine);
    receipt.push(`DATE: ${currentDate}           TIME: ${currentTime}`);
    receipt.push(doubleBorderLine);
    receipt.push('');
    
    // File Information
    receipt.push(`FILE: ${fileName}`);
    receipt.push(`TYPE: ${ecuType}`);
    receipt.push('');
    
    // Services Section
    receipt.push('SERVICES:');
    
    if (cartItems.length > 0) {
        cartItems.forEach(item => {
            const price = typeof item.price === 'number' ? item.price : parseFloat(item.price);
            receipt.push(formatLine(item.name, price));
        });
    } else {
        receipt.push('  No services selected');
    }
    
    receipt.push('');
    receipt.push(borderLine);
    
    // Total
    const totalFormatted = `${WHATSAPP_CONFIG.CURRENCY_SYMBOL}${total.toFixed(2)}`;
    const totalPadding = 29; // Total width for alignment
    const totalSpaces = ' '.repeat(Math.max(0, totalPadding - totalFormatted.length));
    receipt.push(`TOTAL:${totalSpaces}${totalFormatted}`);
    receipt.push(borderLine);
    receipt.push('');
    
    // Next Steps
    receipt.push('NEXT STEPS:');
    receipt.push('1. Reply "CONFIRM"');
    receipt.push('2. Receive payment details');
    receipt.push(`3. Turnaround: ${WHATSAPP_CONFIG.TURNAROUND_TIME}`);
    receipt.push('');
    receipt.push('Powered by ECU Tuning Pro');
    
    // Join with line breaks
    return receipt.join('\n');
}

// ============================================
// MAIN EXECUTION FUNCTION
// ============================================

/**
 * Main function to send order via WhatsApp
 * Validates data, constructs receipt, and redirects to WhatsApp
 * @returns {Promise<boolean>} Success status
 */
async function sendOrder() {
    // Add animation styles
    addAnimationStyles();
    
    // Validate order data
    const validation = validateOrderData();
    
    if (!validation.isValid) {
        showAlert(validation.message, 'error');
        return false;
    }
    
    // Get checkout button for loading state
    const checkoutBtn = document.querySelector('.checkout-btn, [onclick="sendOrder()"], #checkout-btn');
    let originalText = null;
    let originalDisabled = false;
    
    if (checkoutBtn) {
        originalText = checkoutBtn.innerHTML;
        originalDisabled = checkoutBtn.disabled;
        checkoutBtn.innerHTML = '<span style="display: inline-block; width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.3); border-radius: 50%; border-top-color: white; animation: spin 0.6s linear infinite; margin-right: 8px;"></span> Processing...';
        checkoutBtn.disabled = true;
    }
    
    try {
        // Construct the receipt
        const receipt = constructReceipt();
        
        // Debug log (remove in production)
        console.log('=' .repeat(50));
        console.log('ORDER RECEIPT:');
        console.log('=' .repeat(50));
        console.log(receipt);
        console.log('=' .repeat(50));
        
        // Encode the message for URL
        const encodedMessage = encodeURIComponent(receipt);
        
        // Clean phone number (remove any non-digit characters except +)
        let cleanNumber = WHATSAPP_CONFIG.BUSINESS_NUMBER.toString().replace(/[^\d+]/g, '');
        if (!cleanNumber.startsWith('+')) {
            cleanNumber = '+' + cleanNumber;
        }
        
        // Create WhatsApp URL
        const whatsappUrl = `https://wa.me/${cleanNumber}?text=${encodedMessage}`;
        
        // Open WhatsApp in new tab
        window.open(whatsappUrl, '_blank');
        
        // Show success message
        showAlert('✓ Order receipt generated! Redirecting to WhatsApp...', 'info');
        
        // Clear cart after successful redirect (with delay)
        setTimeout(() => {
            clearCart();
            
            // Dispatch custom event for UI updates
            const orderCompleteEvent = new CustomEvent('orderComplete', {
                detail: {
                    orderId: generateID(),
                    timestamp: new Date().toISOString()
                }
            });
            window.dispatchEvent(orderCompleteEvent);
            
            // Optionally trigger cart UI refresh
            if (typeof window.renderCart === 'function') {
                window.renderCart();
            }
            if (typeof window.updateCartBadge === 'function') {
                window.updateCartBadge();
            }
            
            console.log('Order completed and cart cleared');
        }, 2000);
        
        return true;
        
    } catch (error) {
        console.error('Error sending order:', error);
        showAlert('Error creating order receipt. Please try again.', 'error');
        return false;
        
    } finally {
        // Restore button state after delay
        if (checkoutBtn && originalText) {
            setTimeout(() => {
                checkoutBtn.innerHTML = originalText;
                checkoutBtn.disabled = originalDisabled;
            }, 2000);
        }
    }
}

// ============================================
// HELPER FUNCTIONS FOR UI INTEGRATION
// ============================================

/**
 * Preview the receipt in console (for testing)
 */
function previewReceipt() {
    const validation = validateOrderData();
    
    if (!validation.isValid) {
        console.error('Cannot preview:', validation.message);
        showAlert(validation.message, 'error');
        return null;
    }
    
    const receipt = constructReceipt();
    console.log('=' .repeat(50));
    console.log('RECEIPT PREVIEW:');
    console.log('=' .repeat(50));
    console.log(receipt);
    console.log('=' .repeat(50));
    
    return receipt;
}

/**
 * Get order summary for UI display
 * @returns {Object} Order summary
 */
function getOrderSummary() {
    const fileNameInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.FILE_NAME_INPUT);
    const ecuTypeInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.ECU_TYPE_INPUT);
    
    const cartItems = getCartItems();
    const total = calculateCartTotal(cartItems);
    
    return {
        orderId: generateID(),
        date: getCurrentDate(),
        time: getCurrentTime(),
        fileName: fileNameInput ? fileNameInput.value.trim() : '',
        ecuType: ecuTypeInput ? ecuTypeInput.value.trim() : '',
        itemCount: cartItems.length,
        total: total,
        totalFormatted: `${WHATSAPP_CONFIG.CURRENCY_SYMBOL}${total.toFixed(2)}`,
        items: cartItems,
        isValid: cartItems.length > 0 && 
                 (fileNameInput ? fileNameInput.value.trim() : '') !== '' && 
                 (ecuTypeInput ? ecuTypeInput.value.trim() : '') !== ''
    };
}

/**
 * Auto-save form data to localStorage (optional feature)
 */
function saveFormData() {
    const fileNameInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.FILE_NAME_INPUT);
    const ecuTypeInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.ECU_TYPE_INPUT);
    
    if (fileNameInput) {
        localStorage.setItem('saved_fileName', fileNameInput.value);
    }
    if (ecuTypeInput) {
        localStorage.setItem('saved_ecuType', ecuTypeInput.value);
    }
}

/**
 * Load saved form data from localStorage (optional feature)
 */
function loadFormData() {
    const fileNameInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.FILE_NAME_INPUT);
    const ecuTypeInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.ECU_TYPE_INPUT);
    
    if (fileNameInput) {
        const saved = localStorage.getItem('saved_fileName');
        if (saved) fileNameInput.value = saved;
    }
    if (ecuTypeInput) {
        const saved = localStorage.getItem('saved_ecuType');
        if (saved) ecuTypeInput.value = saved;
    }
}

// ============================================
// INITIALIZATION & EVENT LISTENERS
// ============================================

/**
 * Initialize WhatsApp module
 */
function initWhatsAppModule() {
    console.log('WhatsApp module initialized');
    
    // Load saved form data (optional)
    loadFormData();
    
    // Add input event listeners to auto-save form data
    const fileNameInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.FILE_NAME_INPUT);
    const ecuTypeInput = document.getElementById(WHATSAPP_CONFIG.UI_ELEMENTS.ECU_TYPE_INPUT);
    
    if (fileNameInput) {
        fileNameInput.addEventListener('input', saveFormData);
    }
    if (ecuTypeInput) {
        ecuTypeInput.addEventListener('input', saveFormData);
    }
    
    // Listen for storage events to sync across tabs
    window.addEventListener('storage', (e) => {
        if (e.key === WHATSAPP_CONFIG.STORAGE_KEYS.CART) {
            // Update UI if needed
            if (typeof window.renderCart === 'function') {
                window.renderCart();
            }
            if (typeof window.updateCartBadge === 'function') {
                window.updateCartBadge();
            }
        }
    });
    
    // Add spin animation keyframes if not present
    if (!document.querySelector('#spin-keyframes')) {
        const style = document.createElement('style');
        style.id = 'spin-keyframes';
        style.textContent = `
            @keyframes spin {
                to { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWhatsAppModule);
} else {
    initWhatsAppModule();
}

// ============================================
// EXPORTS (Global & Module Systems)
// ============================================

// Make functions globally available
window.whatsapp = {
    sendOrder: sendOrder,
    previewReceipt: previewReceipt,
    getOrderSummary: getOrderSummary,
    generateID: generateID,
    config: WHATSAPP_CONFIG
};

// Main function for easy integration
window.sendOrder = sendOrder;
window.previewReceipt = previewReceipt;
window.getOrderSummary = getOrderSummary;

// For testing/debugging
window.debugWhatsApp = {
    preview: previewReceipt,
    summary: getOrderSummary,
    validate: validateOrderData,
    generateID: generateID,
    config: WHATSAPP_CONFIG
};

// CommonJS/Node.js export (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        sendOrder,
        constructReceipt,
        generateID,
        getOrderSummary,
        previewReceipt,
        validateOrderData,
        WHATSAPP_CONFIG
    };
}