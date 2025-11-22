// auth.js - Authentication System

let allUsers = JSON.parse(localStorage.getItem("facebookUser")) || [];
let currentUser = JSON.parse(localStorage.getItem("currentUser"));

// Check if user is already logged in
if (currentUser && window.location.pathname.includes("index.html")) {
    window.location.href = "dashboard.html";
}

// DOM Elements
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const createAccountBtn = document.getElementById("createAccountBtn");
const backToLoginBtn = document.getElementById("backToLoginBtn");

// Event Listeners
if (loginForm) {
    loginForm.addEventListener("submit", handleLogin);
}

if (signupForm) {
    signupForm.addEventListener("submit", handleSignup);
}

if (createAccountBtn) {
    createAccountBtn.addEventListener("click", showSignupForm);
}

if (backToLoginBtn) {
    backToLoginBtn.addEventListener("click", showLoginForm);
}

// Show Signup Form
function showSignupForm() {
    document.getElementById("loginForm").classList.add("hidden");
    document.getElementById("signupForm").classList.remove("hidden");
}

// Show Login Form
function showLoginForm() {
    document.getElementById("signupForm").classList.add("hidden");
    document.getElementById("loginForm").classList.remove("hidden");
}

// Handle Login
function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;
    
    // Find user
    const user = allUsers.find(u => u.email === email && u.password === password);
    
    if (user) {
        // Success
        currentUser = user;
        localStorage.setItem("currentUser", JSON.stringify(currentUser));
        showToast("Login successful!", "success");
        
        // Redirect to dashboard
        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 1000);
    } else {
        // Error
        showToast("Invalid email or password", "error");
    }
}

// Handle Signup
function handleSignup(e) {
    e.preventDefault();
    
    const firstName = document.getElementById("firstName").value;
    const lastName = document.getElementById("lastName").value;
    const email = document.getElementById("signupEmail").value;
    const password = document.getElementById("signupPassword").value;
    const bio = document.getElementById("bio").value;
    
    // Check if user already exists
    if (allUsers.find(u => u.email === email)) {
        showToast("User with this email already exists", "error");
        return;
    }
    
    // Create new user
    const newUser = {
        id: Date.now(),
        firstName: firstName,
        lastName: lastName,
        fullName: `${firstName} ${lastName}`,
        email: email,
        password: password,
        bio: bio,
        profilePicture: "profile.jpg",
        posts: [],
        savedPosts: []
    };
    
    // Add to users array
    allUsers.push(newUser);
    localStorage.setItem("facebookUser", JSON.stringify(allUsers));
    
    showToast("Account created successfully!", "success");
    
    // Switch to login form
    showLoginForm();
    
    // Clear form
    document.getElementById("signupForm").reset();
}

// Toast notification
function showToast(message, type = 'info') {
    // Remove existing toasts
    document.querySelectorAll('.toast').forEach(toast => toast.remove());
    
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500'}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    // Show toast
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    // Hide toast after 3 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                document.body.removeChild(toast);
            }
        }, 300);
    }, 3000);
}

// Add CSS for toast colors
const style = document.createElement('style');
style.textContent = `
    .bg-green-500 { background-color: #4caf50; }
    .bg-red-500 { background-color: #f44336; }
    .bg-blue-500 { background-color: #2196f3; }
`;
document.head.appendChild(style);