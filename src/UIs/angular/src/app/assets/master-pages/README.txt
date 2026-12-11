HEALTH HEAVEN MEDICAL CENTER - ADMIN PORTAL PROTOTYPE

FILES
- master-login.html: shared portal selection page
- admin-login.html: separate administrator sign-in page
- admin-dashboard.html: administration overview
- admin-users.html: staff directory and user CRUD
- admin-roles.html: suggested roles and permission reference
- css/admin.css: Admin module styling
- js/admin-auth.js: demo sign-in and page guard
- js/admin-data.js: browser-local demo data store
- js/admin-dashboard.js: overview rendering
- js/admin-users.js: user management interactions
- js/admin-roles.js: role and permission reference rendering

RUN
Open assets/master-page/master-login.html through a local web server. Select Administration to open Admin Login.

DEMO SIGN-IN
Administrator ID: admin
Password: Admin@123

LIMITATIONS
This is a front-end prototype. Authentication is a hardcoded client-side demo check and must not be treated as secure. User records and role data are stored in the current browser's localStorage. The session is stored in sessionStorage. There is no backend, database, password provisioning, email invitation, server-side authorization, or audit logging. Do not use real credentials, patient information, or production hospital data. Before production, connect a secure authentication provider and backend API, hash passwords server-side, enforce authorization on every protected API, implement audit logging, and apply appropriate healthcare privacy/security controls.

All source files in this module were written without code comments.
