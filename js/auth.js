

// Check if user is already logged in
auth.onAuthStateChanged((user) => {
    if (user && window.location.pathname.includes('login.html')) {
        // User is logged in and on login page, redirect to admin
        window.location.href = 'admin.html';
    } else if (!user && window.location.pathname.includes('admin.html')) {
        // User is not logged in and trying to access admin, redirect to login
        window.location.href = 'login.html';
    }
});

// Handle login form submission
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
        
        // Check if remember me was checked
        const remember = localStorage.getItem('rememberMe') === 'true';
        if (remember) {
            document.getElementById('remember').checked = true;
        }
    }
});

function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const remember = document.getElementById('remember').checked;
    
    // Save remember me preference
    localStorage.setItem('rememberMe', remember);
    
    // Show loading
    showLoading(true);
    hideError();
    
    // Sign in with email and password
    auth.signInWithEmailAndPassword(email, password)
        .then((userCredential) => {
            // Signed in successfully
            const user = userCredential.user;
            console.log('User logged in:', user.email);
            
            // Set session persistence
            const persistence = remember ? 
                firebase.auth.Auth.Persistence.LOCAL : 
                firebase.auth.Auth.Persistence.SESSION;
            
            return auth.setPersistence(persistence)
                .then(() => {
                    // Redirect to admin page
                    window.location.href = 'admin.html';
                });
        })
        .catch((error) => {
            // Handle errors
            showLoading(false);
            showError(getErrorMessage(error.code));
            console.error('Login error:', error);
        });
}

// Handle logout
function logout() {
    auth.signOut()
        .then(() => {
            console.log('User signed out');
            window.location.href = 'login.html';
        })
        .catch((error) => {
            console.error('Logout error:', error);
        });
}

// Check admin authentication status
function checkAuth() {
    return new Promise((resolve, reject) => {
        auth.onAuthStateChanged((user) => {
            if (user) {
                resolve(user);
            } else {
                reject(new Error('Not authenticated'));
            }
        });
    });
}

// Forgot password functionality
function showForgotPassword() {
    document.getElementById('forgot-password-modal').classList.remove('hidden');
}

function hideForgotPassword() {
    document.getElementById('forgot-password-modal').classList.add('hidden');
    document.getElementById('reset-message').classList.add('hidden');
    document.getElementById('reset-email').value = '';
}

function sendPasswordReset() {
    const email = document.getElementById('reset-email').value;
    const resetMessage = document.getElementById('reset-message');
    
    if (!email) {
        resetMessage.textContent = 'Please enter your email address';
        resetMessage.className = 'text-red-600';
        resetMessage.classList.remove('hidden');
        return;
    }
    
    auth.sendPasswordResetEmail(email)
        .then(() => {
            resetMessage.textContent = 'Password reset email sent! Check your inbox.';
            resetMessage.className = 'text-green-600';
            resetMessage.classList.remove('hidden');
            
            // Hide modal after 3 seconds
            setTimeout(() => {
                hideForgotPassword();
            }, 3000);
        })
        .catch((error) => {
            resetMessage.textContent = getErrorMessage(error.code);
            resetMessage.className = 'text-red-600';
            resetMessage.classList.remove('hidden');
        });
}

// Toggle password visibility
function togglePassword() {
    const passwordInput = document.getElementById('password');
    const eyeIcon = document.getElementById('password-eye');
    
    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        eyeIcon.className = 'fas fa-eye-slash';
    } else {
        passwordInput.type = 'password';
        eyeIcon.className = 'fas fa-eye';
    }
}

// UI Helper functions
function showLoading(show) {
    const spinner = document.getElementById('loading-spinner');
    const form = document.getElementById('login-form');
    
    if (show) {
        spinner.classList.remove('hidden');
        form.classList.add('opacity-50', 'pointer-events-none');
    } else {
        spinner.classList.add('hidden');
        form.classList.remove('opacity-50', 'pointer-events-none');
    }
}

function showError(message) {
    const errorDiv = document.getElementById('error-message');
    const errorText = document.getElementById('error-text');
    
    errorText.textContent = message;
    errorDiv.classList.remove('hidden');
    
    // Auto-hide error after 5 seconds
    setTimeout(() => {
        hideError();
    }, 5000);
}

function hideError() {
    document.getElementById('error-message').classList.add('hidden');
}

// Firebase error code to user-friendly messages
function getErrorMessage(errorCode) {
    const errorMessages = {
        'auth/invalid-email': 'Invalid email address format.',
        'auth/user-disabled': 'This account has been disabled.',
        'auth/user-not-found': 'No account found with this email.',
        'auth/wrong-password': 'Incorrect password. Please try again.',
        'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
        'auth/network-request-failed': 'Network error. Please check your connection.',
        'auth/email-already-in-use': 'Email already in use.',
        'auth/weak-password': 'Password should be at least 6 characters.',
        'auth/operation-not-allowed': 'Email/password sign-in is not enabled.'
    };
    
    return errorMessages[errorCode] || 'An error occurred. Please try again.';
}

// Auto-login for demo (optional - remove in production)
function autoLoginDemo() {
    // Only auto-login if on login page and no user is logged in
    if (window.location.pathname.includes('login.html')) {
        const urlParams = new URLSearchParams(window.location.search);
        const demo = urlParams.get('demo');
        
        if (demo === 'true') {
            document.getElementById('email').value = 'admin@restaurant.com';
            document.getElementById('password').value = 'admin123';
            document.getElementById('remember').checked = true;
            
            // Auto-submit after 1 second
            setTimeout(() => {
                document.getElementById('login-form').dispatchEvent(new Event('submit'));
            }, 1000);
        }
    }
}

// Initialize auto-login for demo
document.addEventListener('DOMContentLoaded', function() {
    autoLoginDemo();
});