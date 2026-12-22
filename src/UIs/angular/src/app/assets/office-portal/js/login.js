const DEMO_ACCOUNTS = {
    "1024": "1234",
    "DOC1001": "Doc@1234"
};

const ADMIN_ACCOUNT = {
    username: "admin",
    password: "Admin@123",
    sessionKey: "hh.admin.demo.session"
};

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("loginForm");
    const username = document.getElementById("username");
    const password = document.getElementById("password");
    const remember = document.getElementById("remember");
    const togglePassword = document.getElementById("togglePassword");
    const toggleIcon = togglePassword.querySelector("img");
    const savedUser = localStorage.getItem("rememberedUsername");

    if (savedUser) {
        username.value = savedUser;
        remember.checked = true;
    }

    togglePassword.addEventListener("click", () => {
        const visible = password.type === "password";
        password.type = visible ? "text" : "password";
        toggleIcon.src = visible ? "../images/hide.png" : "../images/show.png";
        toggleIcon.alt = visible ? "Hide Password" : "Show Password";
    });

    form.addEventListener("submit", event => {
        event.preventDefault();

        const user = username.value.trim();
        const pass = password.value;
        const accountKey = user.toUpperCase();

        if (!user) {
            alert("Please enter Employee ID.");
            username.focus();
            return;
        }

        if (!pass) {
            alert("Please enter Password.");
            password.focus();
            return;
        }

        if (remember.checked) localStorage.setItem("rememberedUsername", user);
        else localStorage.removeItem("rememberedUsername");

        sessionStorage.removeItem(ADMIN_ACCOUNT.sessionKey);
        sessionStorage.removeItem("hhSession");
        localStorage.removeItem("pendingUser");
        localStorage.removeItem("isLoggedIn");

        if (user.toLowerCase() === ADMIN_ACCOUNT.username && pass === ADMIN_ACCOUNT.password) {
            sessionStorage.setItem(ADMIN_ACCOUNT.sessionKey, JSON.stringify({
                username: "Administrator",
                role: "administrator",
                signedInAt: new Date().toISOString(),
                demo: true
            }));
            window.location.replace("../master-pages/admin-dashboard.html");
            return;
        }

        if (Object.prototype.hasOwnProperty.call(DEMO_ACCOUNTS, accountKey) && DEMO_ACCOUNTS[accountKey] === pass) {
            localStorage.setItem("pendingUser", accountKey);
            window.location.href = "otp-verification.html";
            return;
        }

        shakeForm();
        alert("Invalid Employee ID or Password.");
    });

    [username, password].forEach(field => {
        field.addEventListener("keypress", event => {
            if (event.key === "Enter") form.requestSubmit();
        });
    });

    function shakeForm() {
        const card = document.querySelector(".login-card");
        card.classList.remove("shake");
        void card.offsetWidth;
        card.classList.add("shake");
    }
});
