(() => {
    const data = window.HHAdminData;
    const body = document.getElementById('usersTableBody');
    const modal = document.getElementById('userModal');
    const form = document.getElementById('userForm');
    const message = document.getElementById('userFormMessage');
    const toast = document.getElementById('toast');
    const roleSelect = document.getElementById('userRole');
    const roleFilter = document.getElementById('roleFilter');
    const search = document.getElementById('userSearch');
    const statusFilter = document.getElementById('statusFilter');
    let toastTimer;

    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
    const roles = data.roles();
    roleSelect.innerHTML = roles.filter(role => role.id !== 'administrator').map(role => `<option value="${escapeHtml(role.name)}">${escapeHtml(role.name)}</option>`).join('');
    roleFilter.insertAdjacentHTML('beforeend', roles.map(role => `<option value="${escapeHtml(role.name)}">${escapeHtml(role.name)}</option>`).join(''));

    function render() {
        const query = search.value.trim().toLowerCase();
        const role = roleFilter.value;
        const status = statusFilter.value;
        const filtered = data.users().filter(user => {
            const matchesText = [user.name, user.employeeId, user.email, user.department].some(value => String(value || '').toLowerCase().includes(query));
            return matchesText && (!role || user.role === role) && (!status || user.status === status);
        });
        body.innerHTML = filtered.map(user => `<tr><td><div class="person-cell"><span class="person-avatar">${escapeHtml(user.name.slice(0, 1).toUpperCase())}</span><span><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.email)}</small></span></div></td><td>${escapeHtml(user.employeeId)}</td><td>${escapeHtml(user.role)}</td><td>${escapeHtml(user.department)}</td><td><span class="status-pill ${user.status.toLowerCase()}">${escapeHtml(user.status)}</span></td><td><div class="table-actions"><button class="action-button" data-action="edit" data-id="${escapeHtml(user.id)}" type="button">Edit</button><button class="action-button ${user.status === 'Active' ? 'danger-text' : 'success-text'}" data-action="toggle" data-id="${escapeHtml(user.id)}" type="button">${user.status === 'Active' ? 'Deactivate' : 'Activate'}</button></div></td></tr>`).join('');
        document.getElementById('usersEmpty').hidden = filtered.length > 0;
    }
    function openModal(user) {
        form.reset();
        message.textContent = '';
        document.getElementById('editingUserId').value = user?.id || '';
        document.getElementById('userModalTitle').textContent = user ? 'Edit staff user' : 'Create staff user';
<<<<<<< HEAD
        roleSelect.disabled = !!user;
        roleSelect.title = user ? 'Change roles in Roles & Access > Assign Access' : '';
        if (user && ![...roleSelect.options].some(o => o.value === user.role)) roleSelect.add(new Option(user.role, user.role));
=======
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
        if (user) {
            document.getElementById('fullName').value = user.name;
            document.getElementById('employeeId').value = user.employeeId;
            document.getElementById('email').value = user.email;
            document.getElementById('phone').value = user.phone || '';
            document.getElementById('department').value = user.department;
            roleSelect.value = user.role;
            document.getElementById('userStatus').value = user.status;
        } else {
            document.getElementById('userStatus').value = 'Pending';
        }
        modal.hidden = false;
        document.getElementById('fullName').focus();
    }
    function closeModal() { modal.hidden = true; }
    function showToast(text) {
        toast.textContent = text;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
    }
    document.getElementById('addUserButton').addEventListener('click', () => openModal(null));
    document.getElementById('closeUserModal').addEventListener('click', closeModal);
    document.getElementById('cancelUserModal').addEventListener('click', closeModal);
    modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
    [search, roleFilter, statusFilter].forEach(element => element.addEventListener('input', render));
    body.addEventListener('click', event => {
        const button = event.target.closest('button[data-action]');
        if (!button) return;
        const users = data.users();
        const index = users.findIndex(user => user.id === button.dataset.id);
        if (index < 0) return;
        if (button.dataset.action === 'edit') openModal(users[index]);
        if (button.dataset.action === 'toggle') {
            if (users[index].role === 'Administrator') { showToast('Administrator account status cannot be changed here.'); return; }
            users[index].status = users[index].status === 'Active' ? 'Inactive' : 'Active';
            data.saveUsers(users);
            render();
            showToast(`Account ${users[index].status.toLowerCase()}.`);
        }
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        message.textContent = '';
        const users = data.users();
        const editingId = document.getElementById('editingUserId').value;
        const record = {
            id: editingId || `u-${Date.now()}`,
            name: document.getElementById('fullName').value.trim(),
            employeeId: document.getElementById('employeeId').value.trim().toUpperCase(),
            email: document.getElementById('email').value.trim().toLowerCase(),
            phone: document.getElementById('phone').value.trim(),
            department: document.getElementById('department').value.trim(),
            role: roleSelect.value,
            status: document.getElementById('userStatus').value,
            createdAt: editingId ? users.find(user => user.id === editingId)?.createdAt || new Date().toISOString() : new Date().toISOString()
        };
        const duplicate = users.find(user => user.id !== editingId && (user.employeeId.toLowerCase() === record.employeeId.toLowerCase() || user.email.toLowerCase() === record.email.toLowerCase()));
        if (duplicate) { message.textContent = 'An account already uses this Employee ID or email address.'; return; }
<<<<<<< HEAD
        const chosen = window.HHRbac.roles().find(r => r.name === record.role);
        if (!editingId && chosen?.licence && !window.confirm(`Have you verified this user's professional licence for the ${record.role} role?`)) { message.textContent = 'Not created. Licence verification is required for this role.'; return; }
        if (!editingId) window.HHRbac.log({ at: new Date().toISOString(), actor: 'Administrator', user: record.name, role: record.role, replaces: 'None', licenceAttested: !!chosen?.licence });
=======
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
        if (editingId) {
            const index = users.findIndex(user => user.id === editingId);
            if (index >= 0) users[index] = record;
        } else users.unshift(record);
        data.saveUsers(users);
        closeModal();
        render();
        showToast(editingId ? 'Staff account updated.' : 'Staff account created.');
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !modal.hidden) closeModal(); });
    render();
})();
