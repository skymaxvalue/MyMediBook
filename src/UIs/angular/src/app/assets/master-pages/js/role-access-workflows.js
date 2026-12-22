(() => {
    const directory = window.HHRolesDirectory;
    const rolesKey = 'hh.roles.access.custom.v1';
    const permissions = [
        ['Patient records', 'View patient information'],
        ['Clinical notes', 'Create and update clinical notes'],
        ['Clinical note signing', 'Sign and finalize clinical notes'],
        ['Medication prescribing', 'Prescribe medication'],
        ['Laboratory orders', 'Create laboratory orders'],
        ['Laboratory results', 'View laboratory results'],
        ['Release lab results', 'Release final laboratory results'],
        ['Vitals and observations', 'Record vitals and observations'],
        ['Appointments', 'Create and manage appointments'],
        ['Patient registration', 'Register patients and update demographics'],
        ['Patient check-in/out', 'Check patients in and out'],
        ['Billing and invoices', 'Manage billing and invoices'],
        ['Financial transactions', 'Process financial transactions'],
        ['User administration', 'Create and manage user accounts'],
        ['Role and permission administration', 'Create roles and assign permissions'],
        ['Audit history', 'Review authorized audit history']
    ];
    const levels = ['Full', 'Limited', 'Assigned', 'View', 'No Access'];
    const readCustom = () => { try { const value = JSON.parse(localStorage.getItem(rolesKey)); return Array.isArray(value) ? value : []; } catch (error) { return []; } };
    const allRoles = () => { const map = new Map(directory.roles.map(role => [role.id, role])); readCustom().forEach(role => map.set(role.id, role)); return [...map.values()]; };
    const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    const permissionMap = role => role.permissions || {};
    const levelFor = (role, index) => {
        if (permissionMap(role)[String(index)] !== undefined) return permissionMap(role)[String(index)];
        const name = role.name.toLowerCase();
        const clinical = [0,1,2,3,4,5,6,7].includes(index);
        const front = [0,8,9,10].includes(index);
        const finance = [11,12].includes(index);
        const admin = [13,14,15].includes(index);
        if (name.includes('system administrator')) return admin ? 'Full' : 'No Access';
        if (name.includes('organization administrator') || name.includes('administrator')) return admin ? 'Full' : 'No Access';
        if (name === 'doctor') return ({0:'Assigned',1:'Full',2:'Full',3:'Full',4:'Full',5:'View',6:'Full',7:'Full'})[index] || 'No Access';
        if (name === 'nurse') return ({0:'Assigned',1:'Limited',5:'View',7:'Full'})[index] || 'No Access';
        if (name.includes('healthcare worker')) return ({0:'Assigned',7:'Assigned'})[index] || 'No Access';
        if (name.includes('receptionist')) return front ? (index === 0 ? 'View' : 'Full') : 'No Access';
        if (name.includes('back office')) return finance ? 'Full' : 'No Access';
        if (name.includes('cleaning')) return 'No Access';
        if (name === 'patient') return index === 0 || index === 5 || index === 8 ? 'View' : 'No Access';
        return 'No Access';
    };
    const page = location.pathname.split('/').pop();
    if (page === 'admin-role-create.html') initCreate();
    if (page === 'admin-access-assign.html') initAssign();
    if (page === 'admin-permission-matrix.html') initMatrix();

    function initCreate() {
        const list = document.getElementById('createPermissionList');
        const form = document.getElementById('createRoleForm');
        const editId = new URLSearchParams(location.search).get('edit');
        const existing = editId ? allRoles().find(role => role.id === editId) : null;
        const existingPermissions = existing ? permissionMap(existing) : {};
        list.innerHTML = permissions.map(([title, desc], i) => `<div class="role-permission-row"><div><strong>${esc(title)}</strong><small>${esc(desc)}</small></div><div class="role-level-segments" role="group" aria-label="${esc(title)} permission" data-permission="${i}" data-value="No Access">${levels.map(level => `<button type="button" class="role-level-button ${level === 'Full' ? 'level-full' : level === 'Limited' ? 'level-limited' : level === 'Assigned' ? 'level-assigned' : level === 'View' ? 'level-view' : 'level-none'}" data-level="${level}" aria-pressed="${level === 'No Access' ? 'true' : 'false'}">${level}</button>`).join('')}</div></div>`).join('');
        list.addEventListener('click', event => {
            const button = event.target.closest('[data-level]');
            if (!button) return;
            const group = button.closest('[data-permission]');
            group.dataset.value = button.dataset.level;
            group.querySelectorAll('[data-level]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
            updateRoleSummary();
        });
        function updateRoleSummary() {
            const counts = Object.fromEntries(levels.map(level => [level, 0]));
            list.querySelectorAll('[data-permission]').forEach(group => counts[group.dataset.value]++);
            const target = document.getElementById('roleSummaryCounts');
            if (target) target.innerHTML = levels.map(level => `<div><i class="${level === 'No Access' ? 'no-access' : level.toLowerCase()}"></i><span>${level}</span><b>${counts[level]}</b></div>`).join('');
        }
        if (existing) {
            document.querySelector('.page-head h1').textContent = 'Edit Role';
            document.querySelector('.page-head p').textContent = 'Update the role details, access scope and permissions.';
            document.getElementById('newRoleName').value = existing.name;
            document.getElementById('newRoleCategory').value = existing.category || 'Operations';
            document.getElementById('newRoleDescription').value = existing.description || '';
            const scope = document.querySelector(`input[name="scope"][value="${CSS.escape(existing.scope || '')}"]`);
            if (scope) scope.checked = true;
            document.getElementById('mfaRequired').checked = !!existing.mfa;
            document.getElementById('workstationOnly').checked = !!existing.workstationOnly;
            list.querySelectorAll('[data-permission]').forEach(group => {
                const selected = existingPermissions[group.dataset.permission] || 'No Access';
                group.dataset.value = selected;
                group.querySelectorAll('[data-level]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.level === selected)));
            });
            if (existing.predefined) document.getElementById('newRoleName').readOnly = true;
        }
        updateRoleSummary();
        form.addEventListener('submit', event => {
            event.preventDefault();
            const name = document.getElementById('newRoleName').value.trim();
            const message = document.getElementById('createRoleMessage');
            const roles = readCustom();
            if (!name) return;
            if (allRoles().some(role => role.id !== editId && role.name.toLowerCase() === name.toLowerCase())) { message.textContent = 'A role with this name already exists.'; return; }
            const role = {
                ...(existing || {}),
                id: existing ? existing.id : `custom-${Date.now()}`,
                name, category: document.getElementById('newRoleCategory').value,
                icon: existing?.icon || 'shield-check', exampleUser: existing?.exampleUser || 'Not assigned',
                status: 'Needs Review',
                description: document.getElementById('newRoleDescription').value.trim(),
                scope: document.querySelector('input[name="scope"]:checked')?.value || existing?.scope || 'Organization-wide',
                mfa: document.getElementById('mfaRequired').checked,
                workstationOnly: document.getElementById('workstationOnly').checked,
                permissions: Object.fromEntries([...list.querySelectorAll('[data-permission]')].map(group => [group.dataset.permission, group.dataset.value])),
                restrictions: 'Access is limited to the permissions configured for this role.', permitted: [], restricted: [], separation: existing?.separation || 'Review role permissions before assigning this role.'
            };
            const index = roles.findIndex(item => item.id === role.id);
            if (index >= 0) roles[index] = role; else roles.push(role);
            localStorage.setItem(rolesKey, JSON.stringify(roles));
            message.textContent = existing ? 'Role updated successfully.' : 'Role saved. It is now available in the Roles Directory and Assign Access.';
            setTimeout(() => { location.href = 'admin-roles.html'; }, 650);
        });
    }

    function initAssign() {
        const users = window.HHAdminData ? window.HHAdminData.users() : [];
        const roles = [...directory.roles, ...readCustom()];
        const selectedUsers = new Set();
        let selectedRole = roles.find(role => role.name.toLowerCase() === 'doctor') || roles[0];
        const list = document.getElementById('assignUsersList');
        const search = document.getElementById('assignSearch');
        const roleOptions = document.getElementById('assignRoleOptions');
        const escHtml = esc;
        const categoryFor = role => role.category || (role.name.toLowerCase().includes('doctor') || role.name.toLowerCase().includes('nurse') || role.name.toLowerCase().includes('healthcare') ? 'Clinical' : role.name.toLowerCase().includes('reception') ? 'Front desk' : role.name.toLowerCase().includes('clean') ? 'Operations' : 'Administrative');
        const userInitials = user => user.name.split(/\s+/).map(part => part[0]).slice(0,2).join('').toUpperCase();
        const renderUsers = () => {
            const query = search.value.trim().toLowerCase();
            const visible = users.filter(user => `${user.name} ${user.employeeId || ''} ${user.department || ''}`.toLowerCase().includes(query));
            list.innerHTML = visible.length ? visible.map(user => {
                const active = selectedUsers.has(user.id);
                const licence = /doctor|nurse|healthcare/i.test(user.role || '');
                return `<label class="assign-user-row ${active ? 'is-selected' : ''}"><input type="checkbox" data-user="${escHtml(user.id)}" ${active ? 'checked' : ''}><span class="assign-user-name"><span class="assign-user-initials">${escHtml(userInitials(user))}</span><span>${escHtml(user.name)}<small class="assign-user-sub">${escHtml(user.department || user.employeeId || 'Staff member')}</small></span></span><span><span class="assign-pill">MFA</span>${licence ? '<span class="assign-pill">Licence verified</span>' : ''}</span><span>${user.role ? `<span class="assign-pill">${escHtml(user.role)}</span>` : '<span class="assign-pill">No access here yet</span>'}</span></label>`;
            }).join('') : '<div class="assign-empty">No matching users found.</div>';
            list.querySelectorAll('[data-user]').forEach(input => input.addEventListener('change', () => {
                if (input.checked) selectedUsers.add(input.dataset.user); else selectedUsers.delete(input.dataset.user);
                renderAll();
            }));
        };
        const renderRoles = () => {
            roleOptions.innerHTML = roles.map(role => `<label class="assign-role-option ${selectedRole && role.id === selectedRole.id ? 'selected' : ''}"><input type="radio" name="approvedRole" value="${escHtml(role.id)}" ${selectedRole && role.id === selectedRole.id ? 'checked' : ''}><span><strong>${escHtml(role.name)}</strong><small>${escHtml(categoryFor(role))}</small></span></label>`).join('');
            roleOptions.querySelectorAll('input').forEach(input => input.addEventListener('change', () => {
                selectedRole = roles.find(role => role.id === input.value) || roles[0];
                renderAll();
            }));
        };
        const renderPreview = () => {
            const chosen = users.filter(user => selectedUsers.has(user.id));
            document.getElementById('previewRoleName').textContent = selectedRole ? selectedRole.name : 'Select a role';
            document.getElementById('previewUserCount').textContent = `For ${chosen.length} user(s)`;
            const allow = selectedRole ? (selectedRole.permitted?.length ? selectedRole.permitted : ['Access according to the selected role permissions.', 'Actions are restricted to the configured data scope.']) : [];
            const deny = selectedRole ? (selectedRole.restricted?.length ? selectedRole.restricted : ['Operations not granted by the selected role.', 'Administrative actions outside the assigned scope.']) : [];
            document.getElementById('previewAllow').innerHTML = allow.slice(0,5).map(item => `<div class="assign-preview-item"><span>✓</span><span>${escHtml(typeof item === 'string' ? item : item.text || item.name || '')}</span></div>`).join('');
            document.getElementById('previewDeny').innerHTML = deny.slice(0,5).map(item => `<div class="assign-preview-item"><span>×</span><span>${escHtml(typeof item === 'string' ? item : item.text || item.name || '')}</span></div>`).join('');
            document.getElementById('assignScopeText').textContent = `Role default: ${selectedRole?.scope || 'scope is determined by the selected role permissions.'}`;
            document.getElementById('auditUsers').textContent = chosen.length ? chosen.map(user => user.name).join(', ') : 'None selected';
            document.getElementById('auditRole').textContent = selectedRole?.name || '—';
            document.getElementById('auditReplaces').textContent = chosen.some(user => user.role && user.role !== selectedRole?.name) ? 'Existing role' : 'Nothing';
            document.getElementById('auditBreakglass').textContent = document.getElementById('assignBreakglass').checked ? 'Allowed' : 'Not allowed';
            document.getElementById('confirmAssignment').disabled = !chosen.length || !selectedRole;
            document.getElementById('selectedCount').textContent = `${chosen.length} selected`;
            document.getElementById('selectedChips').innerHTML = chosen.map(user => `<span class="assign-chip">${escHtml(user.name)}<button type="button" data-remove="${escHtml(user.id)}" aria-label="Remove ${escHtml(user.name)}">×</button></span>`).join('');
            document.getElementById('selectedChips').querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', () => { selectedUsers.delete(button.dataset.remove); renderAll(); }));
        };
        const renderAll = () => { renderUsers(); renderRoles(); renderPreview(); };
        search.addEventListener('input', renderUsers);
        document.getElementById('assignBreakglass').addEventListener('change', renderPreview);
        document.getElementById('confirmAssignment').addEventListener('click', () => {
            const chosen = users.filter(user => selectedUsers.has(user.id));
            const message = document.getElementById('assignmentMessage');
            if (!chosen.length || !selectedRole) { message.textContent = 'Select at least one user and an approved role.'; return; }
            const replacements = chosen.filter(user => user.role && user.role !== selectedRole.name);
            if (replacements.length && !confirm(`Assign ${selectedRole.name} to ${chosen.length} selected user(s)? This will replace their current role.`)) return;
            chosen.forEach(user => { user.role = selectedRole.name; user.status = user.status || 'Active'; });
            if (window.HHAdminData) window.HHAdminData.saveUsers(users);
            message.textContent = `Successfully assigned ${selectedRole.name} to ${chosen.length} user(s).`;
            selectedUsers.clear();
            renderAll();
        });
        renderAll();
    }

    function initMatrix() {
        const roles = allRoles();
        const grid = document.getElementById('matrixGrid');
        const exportButton = document.getElementById('exportMatrix');
        const matrixGroups = [
            { name: 'Clinical care', rows: [
                ['Clinical notes: view', ['Full', 'Assigned', 'Assigned', 'No Access', 'No Access', 'No Access', 'Limited', 'Limited', 'View']],
                ['Clinical notes: create / update / sign', ['Full', 'Limited', 'Assigned', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access'], ['Limited/Assigned', '', 'Assigned (task/observation only)']],
                ['Prescribe medication', ['Full', 'View', 'View', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access']],
                ['Record vitals', ['Full', 'Full', 'Assigned', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'View']]
            ]},
            { name: 'Orders and results', rows: [
                ['Order laboratory tests', ['Full', 'Assigned', 'Assigned', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'View']],
                ['View permitted lab results', ['Full', 'Assigned', 'Assigned', 'No Access', 'No Access', 'View', 'Limited', 'Limited', 'View']],
                ['Release lab results', ['Full', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access']]
            ]},
            { name: 'Virtual care', rows: [
                ['Video consultation: host', ['Full', 'Assigned', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'Limited', 'View'], ['', 'Assigned if enabled', '', '', '', '', '', 'Technical support only', 'Join own permitted visit']]
            ]},
            { name: 'Front desk', rows: [
                ['Patient registration', ['Assigned', 'Assigned', 'Assigned', 'No Access', 'Full', 'Full', 'Full', 'Limited', 'No Access'], ['Assigned/Full', 'Assigned if enabled', 'Assigned if enabled', '', '', '', '', 'Technical configuration only', '']],
                ['Basic patient demographics update', ['Assigned', 'Assigned', 'Assigned', 'No Access', 'Full', 'Full', 'Full', 'No Access', 'Assigned'], ['', '', 'Assigned where required', '', '', '', '', '', 'Own permitted fields']],
                ['Appointment schedule / reschedule / cancel', ['Assigned', 'Assigned', 'No Access', 'No Access', 'Full', 'Full', 'Full', 'No Access', 'Assigned'], ['', 'Assigned if enabled', '', '', '', '', '', '', 'Own appointments/request']],
                ['Check-in / check-out', ['Assigned', 'Assigned', 'No Access', 'No Access', 'Full', 'Full', 'Full', 'No Access', 'No Access'], ['', 'Assigned if enabled']]
            ]},
            { name: 'Finance', rows: [
                ['Billing / invoices', ['No Access', 'No Access', 'No Access', 'No Access', 'Limited', 'Full', 'Full', 'Limited', 'View'], ['', '', '', '', 'Limited/View only as configured', '', '', 'Technical support only', 'View own permitted bills']]
            ]},
            { name: 'Administration and audit', rows: [
                ['User / role administration', ['No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'Full', 'Full', 'No Access'], ['', '', '', '', '', 'No Access unless separately authorized', 'Full within authorized scope', 'Full system scope']],
                ['Audit-log access', ['No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'View', 'Full', 'No Access'], ['', '', '', '', '', 'No Access unless explicitly authorized', 'View authorized audit history', 'Full technical audit administration']],
                ['Audit-log modification / deletion', ['No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'No Access', 'Limited', 'No Access'], ['', '', '', '', '', '', '', 'Controlled system-level administration only']]
            ]}
        ];
        const roleOrder = ['doctor', 'nurse', 'healthcare worker', 'cleaning staff', 'receptionist', 'back office', 'organization administrator', 'system administrator', 'patient'];
        const orderedRoles = roleOrder.map(name => roles.find(role => role.name.toLowerCase() === name)).filter(Boolean);
        roles.filter(role => !orderedRoles.includes(role)).forEach(role => orderedRoles.push(role));
        const roleLabel = role => role.name;
        const statusLabel = role => role.name.toLowerCase() === 'doctor' ? 'Approved' : 'Proposed';
        const levelClass = level => ({'Full':'level-full','Limited':'level-limited','Assigned':'level-assigned','View':'level-view','No Access':'level-no-access'})[level] || 'level-no-access';
        const roleCell = (role, row, index) => {
            const roleIndex = roleOrder.indexOf(role.name.toLowerCase());
            const level = roleIndex >= 0 && row[1][roleIndex] ? row[1][roleIndex] : 'No Access';
            const note = roleIndex >= 0 && row[2] && row[2][roleIndex] ? row[2][roleIndex] : '';
            return `<div class="matrix-cell" role="cell"><span class="permission-level ${levelClass(level)}">${esc(level)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`;
        };
        const render = () => {
            const query = (document.getElementById('matrixSearch')?.value || '').trim().toLowerCase();
            let html = `<div class="matrix-heading matrix-operation" role="columnheader">Operation</div>`;
            orderedRoles.forEach(role => { html += `<div class="matrix-heading" role="columnheader">${esc(roleLabel(role))}<small class="${statusLabel(role) === 'Approved' ? 'approved' : 'proposed'}">${statusLabel(role)}</small></div>`; });
            matrixGroups.forEach(group => {
                const rows = group.rows.filter(row => !query || `${group.name} ${row[0]}`.toLowerCase().includes(query));
                if (!rows.length) return;
                html += `<div class="matrix-group" role="rowgroup">${esc(group.name)}</div>`;
                rows.forEach(row => {
                    html += `<div class="matrix-operation" role="rowheader">${esc(row[0])}</div>`;
                    orderedRoles.forEach(role => { const originalIndex = roleOrder.indexOf(role.name.toLowerCase()); const level = originalIndex >= 0 ? row[1][originalIndex] : 'No Access'; const note = originalIndex >= 0 && row[2] ? row[2][originalIndex] : ''; html += `<div class="matrix-cell" role="cell"><span class="permission-level ${levelClass(level)}">${esc(level)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`; });
                });
            });
            grid.style.setProperty('--matrix-role-count', orderedRoles.length);
            grid.innerHTML = html;
        };
        const search = document.getElementById('matrixSearch');
        if (search) search.addEventListener('input', render);
        if (exportButton) exportButton.addEventListener('click', () => {
            const rows = [['Operation', ...orderedRoles.map(roleLabel)]];
            matrixGroups.forEach(group => group.rows.forEach(row => rows.push([`${group.name}: ${row[0]}`, ...orderedRoles.map(role => { const index = roleOrder.indexOf(role.name.toLowerCase()); return index >= 0 ? row[1][index] : 'No Access'; })])));
            const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\r\n');
            const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'}); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'permission-matrix.csv'; link.click(); URL.revokeObjectURL(url);
        });
        render();
    }
})();
