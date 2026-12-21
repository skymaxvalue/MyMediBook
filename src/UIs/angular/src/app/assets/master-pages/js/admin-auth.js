(() => {
    const DEMO_USERNAME = 'admin';
    const DEMO_PASSWORD = 'Admin@123';
    const SESSION_KEY = 'hh.admin.demo.session';
    const REMEMBER_KEY = 'hh.admin.remembered';
    const form = document.getElementById('adminLoginForm');
    if (form) {
        const username = document.getElementById('adminUsername');
        const password = document.getElementById('adminPassword');
        const message = document.getElementById('loginMessage');
        const remember = document.getElementById('rememberAdmin');
        const remembered = localStorage.getItem(REMEMBER_KEY);
        if (remembered) {
            username.value = remembered;
            remember.checked = true;
        }
        const toggle = document.getElementById('toggleAdminPassword');
        toggle.addEventListener('click', () => {
            const visible = password.type === 'password';
            password.type = visible ? 'text' : 'password';
            toggle.setAttribute('aria-label', visible ? 'Hide password' : 'Show password');
            const icon = toggle.querySelector('img');
            if (icon) icon.src = visible ? '../images/hide.png' : '../images/show.png';
        });
        form.addEventListener('submit', event => {
            event.preventDefault();
            message.textContent = '';
            const user = username.value.trim();
            const pass = password.value;
            if (!user || !pass) {
                message.textContent = 'Enter your administrator ID and password.';
                return;
            }
            if (user.toLowerCase() !== DEMO_USERNAME || pass !== DEMO_PASSWORD) {
                message.textContent = 'The administrator ID or password is incorrect.';
                password.value = '';
                password.focus();
                return;
            }
            if (remember.checked) localStorage.setItem(REMEMBER_KEY, user);
            else localStorage.removeItem(REMEMBER_KEY);
            sessionStorage.setItem(SESSION_KEY, JSON.stringify({ username: 'Administrator', signedInAt: new Date().toISOString(), demo: true }));
            window.location.href = 'admin-dashboard.html';
        });
    }

    const protectedPage = document.body.classList.contains('admin-app');
    if (protectedPage) {
        let session = null;
        try { session = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null'); } catch (error) { session = null; }
        if (!session || !session.demo) {
<<<<<<< HEAD
            window.location.replace('master-login.html');
=======
            window.location.replace('admin-login.html');
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
            return;
        }
        document.querySelectorAll('#sidebarAdminName, #welcomeAdminName').forEach(node => node.textContent = session.username || 'Administrator');
        const logout = document.getElementById('sidebarLogout');
        if (logout) logout.addEventListener('click', () => {
            sessionStorage.removeItem(SESSION_KEY);
<<<<<<< HEAD
            window.location.replace('master-login.html');
=======
            window.location.replace('admin-login.html');
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
        });
        const menu = document.getElementById('mobileMenu');
        const sidebar = document.getElementById('sidebar');
        if (menu && sidebar) menu.addEventListener('click', () => sidebar.classList.toggle('sidebar-open'));
    }
})();
