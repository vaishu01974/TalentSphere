
let isSignUpMode = false;

function openAuth(mode) {
    document.getElementById("auth-overlay").classList.remove("hidden");
    isSignUpMode = mode === "signup";
    updateAuthForm();
}

function closeAuth() {
    document.getElementById("auth-overlay").classList.add("hidden");
    document.getElementById("auth-form").reset();
    document.getElementById("auth-error").innerText = "";
}

function toggleAuthMode(event) {
    event.preventDefault();
    isSignUpMode = !isSignUpMode;
    updateAuthForm();
}

function updateAuthForm() {
    const title = document.getElementById("auth-title");
    const subtitle = document.getElementById("auth-subtitle");
    const nameField = document.getElementById("name-field");
    const nameInput = document.getElementById("auth-name");
    const submitBtn = document.getElementById("auth-submit-btn");
    const switchText = document.getElementById("auth-switch");

    document.getElementById("auth-error").innerText = "";

    if (isSignUpMode) {
        title.innerText = "Create Account";
        subtitle.innerText = "Join TalentSphere and start your career journey.";
        nameField.classList.remove("hidden");
        nameInput.required = true;
        submitBtn.innerText = "Create Account";

        switchText.innerHTML =
            'Already have an account? <a href="#" onclick="toggleAuthMode(event)">Sign In</a>';
    } else {
        title.innerText = "Welcome Back!";
        subtitle.innerText = "Sign in to continue your career journey.";
        nameField.classList.add("hidden");
        nameInput.required = false;
        submitBtn.innerText = "Sign In";

        switchText.innerHTML =
            'Don\'t have an account? <a href="#" onclick="toggleAuthMode(event)">Sign Up</a>';
    }
}

// Close popup when clicking outside
document.getElementById("auth-overlay").addEventListener("click", function(event) {
    if (event.target === this) {
        closeAuth();
    }
});

// CONNECT TO FLASK BACKEND
document.getElementById("auth-form").addEventListener("submit", async function(event) {
    event.preventDefault();

    const name = document.getElementById("auth-name").value.trim();
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const error = document.getElementById("auth-error");
    const submitBtn = document.getElementById("auth-submit-btn");

    error.style.color = "#ff7777";

    if (isSignUpMode && !name) {
        error.innerText = "Please enter your full name.";
        return;
    }

    if (password.length < 6) {
        error.innerText = "Password must contain at least 6 characters.";
        return;
    }

    const endpoint = isSignUpMode
        ? "http://127.0.0.1:5000/api/register"
        : "http://127.0.0.1:5000/api/login";

    const userData = {
        email: email,
        password: password
    };

    if (isSignUpMode) {
        userData.name = name;
    }

    try {
        submitBtn.disabled = true;
        submitBtn.innerText = "Please wait...";

        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(userData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Something went wrong.");
        }

        
if (isSignUpMode) {

    error.style.color = "#54d6a0";
    error.innerText = result.message;

} else {

    // Save logged-in user information for this browser session
    sessionStorage.setItem(
        "talentsphereUser",
        JSON.stringify(result.user)
    );

    // Redirect to dashboard
    window.location.href = "dashboard.html";

}

    } catch (err) {
        error.innerText = err.message === "Failed to fetch"
            ? "Cannot connect to server. Make sure Flask is running."
            : err.message;

    } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = isSignUpMode ? "Create Account" : "Sign In";
    }
});
