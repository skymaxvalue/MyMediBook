(() => {
    const data = window.HHAdminData;
    if (!data) return;
    const users = data.users();
    const roles = data.roles();
    document.getElementById('totalUsers').textContent = users.length;
    document.getElementById('activeUsers').textContent = users.filter(user => user.status === 'Active').length;
    document.getElementById('pendingUsers').textContent = users.filter(user => user.status === 'Pending').length;
    document.getElementById('roleCount').textContent = roles.length;
    const recentBody = document.getElementById('recentUsersBody');
    const recent = [...users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
    document.getElementById('recentEmpty').hidden = recent.length > 0;
    recentBody.innerHTML = recent.map(user => `<tr><td><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.email)}</small></td><td>${escapeHtml(user.role)}</td><td><span class="status-pill ${statusClass(user.status)}">${escapeHtml(user.status)}</span></td><td>${formatDate(user.createdAt)}</td></tr>`).join('');
    const distribution = document.getElementById('roleDistribution');
    distribution.innerHTML = roles.map(role => {
        const count = users.filter(user => user.role === role.name).length;
        const percent = users.length ? Math.round(count / users.length * 100) : 0;
        return `<div class="distribution-row"><div class="distribution-label"><span>${escapeHtml(role.name)}</span><strong>${count}</strong></div><div class="progress-track"><span class="progress-fill ${role.color}" style="width:${percent}%"></span></div></div>`;
    }).join('');
    function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
    function statusClass(status) { return status.toLowerCase(); }
    function formatDate(value) { return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value)); }
})();
