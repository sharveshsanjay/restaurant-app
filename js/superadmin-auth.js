// js/superadmin-auth.js
// Super Admin Authentication System

document.addEventListener('DOMContentLoaded', function() {
    console.log('Super Admin login page loading...');
    
    const loginForm = document.getElementById('superadmin-login-form');
    if (!loginForm) {
        console.log('Not on super admin login page');
        return;
    }
    
    // Check if auth is available
    if (!window.auth) {
        showSuperAdminError('Authentication service not loaded.');
        return;
    }
    
    // Check if already logged in as super admin
    window.auth.onAuthStateChanged((user) => {
        if (user) {
            // Check if user has super admin privileges
            checkSuperAdminRole(user);
        }
    });
    
    // Handle login form submission
    loginForm.addEventListener('submit', handleSuperAdminLogin);
    
    // Auto-login demo if requested
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('demo') === 'true') {
        autoSuperAdminLoginDemo();
    }
});

function handleSuperAdminLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('superadmin-email').value;
    const password = document.getElementById('superadmin-password').value;
    const twoFactorCode = document.getElementById('superadmin-2fa').value;
    
    if (!window.auth) {
        showSuperAdminError('Authentication not available.');
        return;
    }
    
    // Basic validation
    if (!email.includes('superadmin') && !email.includes('admin')) {
        showSuperAdminError('Super admin email required.');
        return;
    }
    
    // Show loading
    showSuperAdminLoading(true);
    hideSuperAdminError();
    
    // Simulate two-factor authentication check
    if (twoFactorCode && twoFactorCode !== '000000') {
        showSuperAdminLoading(false);
        showSuperAdminError('Invalid verification code.');
        return;
    }
    
    // Sign in with email and password
    window.auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            console.log('Super admin login successful:', user.email);
            
            // Set persistence to LOCAL for super admin
            return window.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL)
                .then(() => {
                    // Check super admin role
                    return checkSuperAdminRole(user);
                });
        })
        .catch((error) => {
            showSuperAdminLoading(false);
            showSuperAdminError(getSuperAdminErrorMessage(error.code));
            console.error('Super admin login error:', error);
            
            // Log failed login attempt (in real app, send to server)
            logSecurityEvent('failed_login_attempt', {
                email: email,
                error: error.code,
                timestamp: new Date().toISOString()
            });
        });
}

function checkSuperAdminRole(user) {
    const email = user.email.toLowerCase();
    
    // Check if user has super admin privileges
    // In a real app, you would check custom claims or Firestore user document
    const superAdminEmails = [
        'superadmin@restaurant.com',
        'owner@restaurant.com',
        'master@restaurant.com'
    ];
    
    if (superAdminEmails.includes(email) || email.includes('superadmin')) {
        console.log('Super admin access granted for:', email);
        
        // Log successful super admin login
        logSecurityEvent('super_admin_login_success', {
            email: email,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent
        });
        
        // Redirect to super admin dashboard
        window.location.href = 'superadmin.html';
    } else if (email.includes('admin')) {
        // Regular admin - redirect to admin dashboard
        console.log('Regular admin detected, redirecting to admin panel');
        window.location.href = 'admin.html';
    } else if (email.includes('waiter')) {
        // Waiter - redirect to waiter interface
        console.log('Waiter detected, redirecting to waiter panel');
        window.location.href = 'waiter.html';
    } else {
        // Unknown role - log out
        console.log('Unknown role, logging out');
        window.auth.signOut();
        showSuperAdminError('Insufficient privileges for super admin access.');
    }
}

function logSecurityEvent(eventType, data) {
    // In a real app, send this to your server or Firestore
    console.log('Security Event:', eventType, data);
    
    // You can also store in localStorage for client-side logging
    const logEntry = {
        type: eventType,
        data: data,
        timestamp: new Date().toISOString()
    };
    
    // Get existing logs or create new array
    const existingLogs = JSON.parse(localStorage.getItem('security_logs') || '[]');
    
    // Add new log entry
    existingLogs.push(logEntry);
    
    // Keep only last 100 logs
    if (existingLogs.length > 100) {
        existingLogs.shift();
    }
    
    // Save back to localStorage
    localStorage.setItem('security_logs', JSON.stringify(existingLogs));
}

function toggleSuperAdminPassword() {
    const passwordInput = document.getElementById('superadmin-password');
    const eyeIcon = document.getElementById('superadmin-password-eye');
    
    if (passwordInput && eyeIcon) {
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            eyeIcon.className = 'fas fa-eye-slash';
        } else {
            passwordInput.type = 'password';
            eyeIcon.className = 'fas fa-eye';
        }
    }
}

function autoSuperAdminLoginDemo() {
    const emailInput = document.getElementById('superadmin-email');
    const passwordInput = document.getElementById('superadmin-password');
    
    if (emailInput && passwordInput) {
        emailInput.value = 'superadmin@restaurant.com';
        passwordInput.value = 'superadmin123';
        
        console.log('Demo super admin credentials loaded');
        
        // Auto-login after 1 second
        setTimeout(() => {
            const loginForm = document.getElementById('superadmin-login-form');
            if (loginForm) {
                const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
                loginForm.dispatchEvent(submitEvent);
            }
        }, 1000);
    }
}

function getSuperAdminErrorMessage(errorCode) {
    const errorMessages = {
        'auth/invalid-email': 'Invalid email address.',
        'auth/user-disabled': 'Account disabled by administrator.',
        'auth/user-not-found': 'No super admin account found.',
        'auth/wrong-password': 'Incorrect password.',
        'auth/too-many-requests': 'Too many attempts. Account temporarily locked.',
        'auth/network-request-failed': 'Network error. Check connection.',
        'auth/email-already-in-use': 'Email already in use.',
        'auth/weak-password': 'Password too weak.',
        'auth/operation-not-allowed': 'Sign-in method not enabled.'
    };
    
    return errorMessages[errorCode] || 'Authentication failed. Contact system administrator.';
}

// UI Helper functions
function showSuperAdminLoading(show) {
    const spinner = document.getElementById('superadmin-loading-spinner');
    const form = document.getElementById('superadmin-login-form');
    
    if (show) {
        if (spinner) spinner.classList.remove('hidden');
        if (form) form.classList.add('opacity-50', 'pointer-events-none');
    } else {
        if (spinner) spinner.classList.add('hidden');
        if (form) form.classList.remove('opacity-50', 'pointer-events-none');
    }
}

function showSuperAdminError(message) {
    const errorDiv = document.getElementById('superadmin-error-message');
    const errorText = document.getElementById('superadmin-error-text');
    
    if (errorDiv && errorText) {
        errorText.textContent = message;
        errorDiv.classList.remove('hidden');
        
        setTimeout(() => {
            hideSuperAdminError();
        }, 5000);
    } else {
        alert(message); // Fallback
    }
}

function hideSuperAdminError() {
    const errorDiv = document.getElementById('superadmin-error-message');
    if (errorDiv) {
        errorDiv.classList.add('hidden');
    }
}

// Super admin logout
function superAdminLogout() {
    if (window.auth) {
        // Log logout event
        const user = window.auth.currentUser;
        if (user) {
            logSecurityEvent('super_admin_logout', {
                email: user.email,
                timestamp: new Date().toISOString()
            });
        }
        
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