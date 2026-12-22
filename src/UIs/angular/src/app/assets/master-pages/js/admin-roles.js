(() => {
    const directory = window.HHRolesDirectory;
    if (!directory) return;
    const adminRoles = window.HHAdminData ? window.HHAdminData.roles() : [];
<<<<<<< HEAD
    const customRoles = (() => { try { const value = JSON.parse(localStorage.getItem('hh.roles.access.custom.v1')); return Array.isArray(value) ? value : []; } catch (error) { return []; } })();
    const roles = [...directory.roles, ...customRoles].map(role => ({ ...role, description: role.description || describe(role) }));
=======
    const roles = directory.roles.map(role => ({ ...role, description: describe(role) }));
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
    const state = { query: '', category: 'All', selectedId: null };
    const drawerQuery = window.matchMedia('(max-width: 1279px)');

    const layout = document.getElementById('rolesLayout');
    const body = document.getElementById('rolesBody');
    const chipsHost = document.getElementById('categoryChips');
    const searchInput = document.getElementById('roleSearch');
    const countNode = document.getElementById('rolesCount');
    const emptyState = document.getElementById('rolesEmpty');
    const tableWrap = document.getElementById('rolesTableWrap');
    const panel = document.getElementById('rolePanel');
    const panelBody = document.getElementById('rolePanelBody');
    const panelClose = document.getElementById('rolePanelClose');
    const scrim = document.getElementById('rolesScrim');
    const resetButton = document.getElementById('resetRoleFilters');
    let lastViewId = null;

    document.getElementById('totalRoles').textContent = roles.length;
    document.getElementById('approvedRoles').textContent = roles.filter(role => role.status === 'Approved').length;
    document.getElementById('reviewRoles').textContent = roles.filter(role => role.status === 'Needs Review').length;

    renderChips();
    renderRows();
    applyMode();

    searchInput.addEventListener('input', () => {
        state.query = searchInput.value;
        renderRows();
    });

    chipsHost.addEventListener('click', event => {
        const chip = event.target.closest('[data-category]');
        if (!chip) return;
        state.category = chip.getAttribute('data-category');
        renderChips();
        renderRows();
    });

    body.addEventListener('click', event => {
        const trigger = event.target.closest('[data-view]');
        if (!trigger) return;
        lastViewId = trigger.getAttribute('data-view');
        openPanel(trigger.getAttribute('data-view'));
    });

    resetButton.addEventListener('click', () => {
        state.query = '';
        state.category = 'All';
        searchInput.value = '';
        renderChips();
        renderRows();
        searchInput.focus();
    });

    panelClose.addEventListener('click', closePanel);
    scrim.addEventListener('click', closePanel);
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !panel.hidden) closePanel();
    });
    drawerQuery.addEventListener('change', applyMode);

    function describe(role) {
        const existing = adminRoles.find(item => item.name.toLowerCase() === role.name.toLowerCase());
        if (existing && existing.description) return existing.description;
        const scope = role.scope.charAt(0).toLowerCase() + role.scope.slice(1);
        const category = role.category.toLowerCase();
        return `${/^[aeiou]/.test(category) ? 'An' : 'A'} ${category} role with access to ${scope}.`;
    }

    function icon(name, extra) {
        return `<svg class="ico ${extra || ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
    }

    function categoryClass(category) {
        return 'cat-' + category.toLowerCase().replace(/\s+/g, '-');
    }

    function statusBadge(status) {
        const approved = status === 'Approved';
        return `<span class="hh-status ${approved ? 'is-approved' : 'is-review'}">${icon(approved ? 'check-circle' : 'hourglass')}${escapeHtml(status)}</span>`;
    }

    function matches(role) {
        const query = state.query.trim().toLowerCase();
        const categoryOk = state.category === 'All' || role.category === state.category;
        return categoryOk && (!query || role.name.toLowerCase().includes(query));
    }

    function renderChips() {
        const entries = ['All', ...directory.categories];
        chipsHost.innerHTML = entries.map(category => {
            const count = category === 'All' ? roles.length : roles.filter(role => role.category === category).length;
            const active = state.category === category;
            return `<button class="filter-chip${active ? ' is-active' : ''}" type="button" data-category="${escapeHtml(category)}" aria-pressed="${active}">${escapeHtml(category)} (${count})</button>`;
        }).join('');
    }

    function renderRows() {
        const visible = roles.filter(matches);
        body.innerHTML = visible.map(role => `<tr class="${role.id === state.selectedId && !panel.hidden ? 'is-selected' : ''}">
            <td class="cell-role"><span class="role-name">${icon(role.icon, 'role-ico')}<strong>${escapeHtml(role.name)}</strong></span></td>
            <td data-label="Category"><span class="cat-pill ${categoryClass(role.category)}">${escapeHtml(role.category)}</span></td>
            <td data-label="Assigned Users" class="col-assigned"><span class="assigned-user">${escapeHtml(role.exampleUser)}</span><small>Example user</small></td>
            <td data-label="Access Scope" class="col-scope">${escapeHtml(role.scope)}</td>
            <td data-label="Restrictions" class="col-restr">${escapeHtml(role.restrictions)}</td>
            <td data-label="Status">${statusBadge(role.status)}</td>
<<<<<<< HEAD
            <td data-label="Actions" class="col-actions"><a class="row-action" href="admin-role-create.html?edit=${encodeURIComponent(role.id)}" aria-label="Edit ${escapeHtml(role.name)} role">${icon('settings')}<span>Edit</span></a></td>
=======
            <td data-label="Actions" class="col-actions"><button class="row-action" type="button" data-view="${role.id}" aria-label="View ${escapeHtml(role.name)} role details">${icon('eye')}<span>View</span></button></td>
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
        </tr>`).join('');
        countNode.textContent = `Showing ${visible.length} of ${roles.length} roles`;
        emptyState.hidden = visible.length > 0;
        tableWrap.hidden = visible.length === 0;
    }

    function list(items, empty) {
        if (!items.length) return `<p class="rp-empty">${escapeHtml(empty)}</p>`;
        return `<ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
    }

    function renderPanel(role) {
        panelBody.innerHTML = `<div class="rp-identity"><span class="rp-icon">${icon(role.icon)}</span><div><div class="rp-title-row"><h3 id="rolePanelName">${escapeHtml(role.name)}</h3>${statusBadge(role.status)}</div><p>Category: ${escapeHtml(role.category)}</p></div></div>
        <section class="rp-section rp-description">${icon('file-text')}<div><h4>Description</h4><p>${escapeHtml(role.description)}</p></div></section>
        <section class="rp-section">${icon('target')}<div><h4>Access Scope</h4><p>${escapeHtml(role.scope)}</p></div></section>
        <section class="rp-section rp-permitted">${icon('check-circle')}<div><h4>Permitted Activities</h4>${list(role.permitted, 'No permitted activities are defined in the source data.')}</div></section>
        <section class="rp-section rp-restricted">${icon('ban')}<div><h4>Restricted Activities</h4>${list(role.restricted, 'No restricted activities are defined in the source data.')}</div></section>
<<<<<<< HEAD
        <section class="rp-section">${icon('scale')}<div><h4>Separation of Duties</h4><p>${role.separation ? escapeHtml(role.separation) : 'Not defined in the source data for this role.'}</p></div></section><div class="rp-edit-action"><a class="button-primary" href="admin-role-create.html?edit=${encodeURIComponent(role.id)}">Edit Role</a></div>`;
=======
        <section class="rp-section">${icon('scale')}<div><h4>Separation of Duties</h4><p>${role.separation ? escapeHtml(role.separation) : 'Not defined in the source data for this role.'}</p></div></section>`;
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
    }

    function openPanel(id) {
        const role = roles.find(item => item.id === id);
        if (!role) return;
        state.selectedId = id;
        renderPanel(role);
        panel.hidden = false;
        layout.classList.add('has-panel');
        panelBody.scrollTop = 0;
        applyMode();
        renderRows();
        panelClose.focus();
    }

    function closePanel() {
        panel.hidden = true;
        layout.classList.remove('has-panel');
        state.selectedId = null;
        applyMode();
        renderRows();
        const returnTo = lastViewId ? body.querySelector(`[data-view="${lastViewId}"]`) : null;
        if (returnTo) returnTo.focus();
        lastViewId = null;
    }

    function applyMode() {
        const drawer = drawerQuery.matches;
        const open = !panel.hidden;
        scrim.hidden = !(drawer && open);
        document.body.classList.toggle('drawer-open', drawer && open);
        if (drawer) {
            panel.setAttribute('role', 'dialog');
            panel.setAttribute('aria-modal', 'true');
        } else {
            panel.removeAttribute('role');
            panel.removeAttribute('aria-modal');
        }
    }

    function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }
})();
