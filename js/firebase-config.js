// js/firebase-config.js
if (typeof firebase === 'undefined') {
    console.error('Firebase is not loaded. Check script order.');
} else {
    console.log('Firebase loaded successfully');
}

const firebaseConfig = {
  apiKey: "AIzaSyAP6CXt4ZGtnliU7Xm0N9W8E7Bbz-KRnmI",
  authDomain: "restaurant-app-4aa70.firebaseapp.com",
  projectId: "restaurant-app-4aa70",
  storageBucket: "restaurant-app-4aa70.firebasestorage.app",
  messagingSenderId: "315578967134",
  appId: "1:315578967134:web:8745fe11dea98a6524c0cf",
  measurementId: "G-RG9N8F5ZN6"
};

// Initialize Firebase only once
try {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
        console.log('Firebase initialized successfully');
    } else {
        console.log('Firebase already initialized, using existing app');
        firebase.app(); // Use existing instance
    }
} catch (error) {
    console.error('Error initializing Firebase:', error);
}

// Initialize services only if they exist
let db = null;
let auth = null;

// Initialize Firestore if available
if (typeof firebase.firestore !== 'undefined') {
    db = firebase.firestore();
    
    // Optional: Enable offline persistence
    db.enablePersistence()
        .catch((err) => {
            console.warn('Firestore persistence error:', err.code);
        });
    
    console.log('Firestore initialized');
} else {
    console.warn('Firestore not loaded');
}

// Initialize Auth if available
if (typeof firebase.auth !== 'undefined') {
    auth = firebase.auth();
    console.log('Auth initialized');
} else {
    console.warn('Auth not loaded');
}

// Export globally
window.firebase = firebase;
window.db = db;
window.auth = auth;