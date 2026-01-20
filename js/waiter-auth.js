// js/waiter-auth.js
// Waiter Authentication System

document.addEventListener('DOMContentLoaded', function() {
    console.log('Waiter login page loading...');
    
    const loginForm = document.getElementById('waiter-login-form');
    if (!loginForm) {
        console.log('Not on waiter login page');
        return;
    }
    
    // Check if auth is available
    if (!window.auth) {
        showWaiterError('Authentication service not loaded. Please refresh.');
        return;
    }
    
    // Check if already logged in
    window.auth.onAuthStateChanged((user) => {
        if (user) {
            console.log('Waiter already logged in, checking role...');
            checkUserRole(user);
        }
    });
    
    // Handle login form submission
    loginForm.addEventListener('submit', handleWaiterLogin);
    
    // Check remember me
    const remember = localStorage.getItem('waiterRememberMe') === 'true';
    if (remember) {
        document.getElementById('waiter-remember').checked = true;
    }
    
    // Auto-login demo if requested
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('demo') === 'true') {
        autoWaiterLoginDemo();
    }
});

function handleWaiterLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('waiter-email').value;
    const password = document.getElementById('waiter-password').value;
    const remember = document.getElementById('waiter-remember').checked;
    
    if (!window.auth) {
        showWaiterError('Authentication not available.');
        return;
    }
    
    // Show loading
    showWaiterLoading(true);
    hideWaiterError();
    
    // Sign in with email and password
    window.auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            console.log('Waiter login successful:', user.email);
            
            // Save remember me preference
            localStorage.setItem('waiterRememberMe', remember);
            
            // Set persistence
            const persistence = remember ? 
                firebase.auth.Auth.Persistence.LOCAL : 
                firebase.auth.Auth.Persistence.SESSION;
            
            return window.auth.setPersistence(persistence)
                .then(() => {
                    // Check user role before redirecting
                    return checkUserRole(user);
                });
        })
        .catch((error) => {
            showWaiterLoading(false);
            showWaiterError(getWaiterErrorMessage(error.code));
            console.error('Waiter login error:', error);
        });
}

// Check if user has waiter or admin role
function checkUserRole(user) {
    // In a real app, you would check custom claims or Firestore user document
    // For simplicity, we'll check based on email pattern
    const email = user.email.toLowerCase();
    
    if (email.includes('admin')) {
        // Admin users should go to admin dashboard
        console.log('Admin user detected, redirecting to admin');
        window.location.href = 'admin.html';
    } else if (email.includes('waiter') || email.includes('staff')) {
        // Waiter users go to waiter interface
        console.log('Waiter user detected, redirecting to waiter');
        window.location.href = 'waiter.html';
    } else {
        // Default to waiter if not specified
        console.log('User role not specified, defaulting to waiter');
        window.location.href = 'waiter.html';
    }
}

// Toggle password visibility
function toggleWaiterPassword() {
    const passwordInput = document.getElementById('waiter-password');
    const eyeIcon = document.getElementById('waiter-password-eye');
    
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

// Demo auto-login
function autoWaiterLoginDemo() {
    const emailInput = document.getElementById('waiter-email');
    const passwordInput = document.getElementById('waiter-password');
    const rememberInput = document.getElementById('waiter-remember');
    
    if (emailInput && passwordInput && rememberInput) {
        emailInput.value = 'waiter@restaurant.com';
        passwordInput.value = 'waiter123';
        rememberInput.checked = true;
        
        console.log('Demo waiter credentials loaded');
        
        // Auto-login after 1 second
        setTimeout(() => {
            const loginForm = document.getElementById('waiter-login-form');
            if (loginForm) {
                const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
                loginForm.dispatchEvent(submitEvent);
            }
        }, 1000);
    }
}

// Error message mapping
function getWaiterErrorMessage(errorCode) {
    const errorMessages = {
        'auth/invalid-email': 'Invalid email address.',
        'auth/user-disabled': 'Account disabled.',
        'auth/user-not-found': 'No account found.',
        'auth/wrong-password': 'Incorrect password.',
        'auth/too-many-requests': 'Too many attempts. Try later.',
        'auth/network-request-failed': 'Network error.',
        'auth/email-already-in-use': 'Email already in use.',
        'auth/weak-password': 'Password too weak.',
        'auth/operation-not-allowed': 'Sign-in method not enabled.'
    };
    
    return errorMessages[errorCode] || 'Login failed. Please try again.';
}

// UI Helper functions
function showWaiterLoading(show) {
    const spinner = document.getElementById('waiter-loading-spinner');
    const form = document.getElementById('waiter-login-form');
    
    if (show) {
        if (spinner) spinner.classList.remove('hidden');
        if (form) form.classList.add('opacity-50', 'pointer-events-none');
    } else {
        if (spinner) spinner.classList.add('hidden');
        if (form) form.classList.remove('opacity-50', 'pointer-events-none');
    }
}

function showWaiterError(message) {
    const errorDiv = document.getElementById('waiter-error-message');
    const errorText = document.getElementById('waiter-error-text');
    
    if (errorDiv && errorText) {
        errorText.textContent = message;
        errorDiv.classList.remove('hidden');
        
        setTimeout(() => {
            hideWaiterError();
        }, 5000);
    } else {
        alert(message); // Fallback
    }
}

function hideWaiterError() {
    const errorDiv = document.getElementById('waiter-error-message');
    if (errorDiv) {
        errorDiv.classList.add('hidden');
    }
}

// Logout function for waiter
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