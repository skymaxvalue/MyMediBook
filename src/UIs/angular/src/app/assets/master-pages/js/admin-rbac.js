(() => {
    const R = window.HHRbac, D = window.HHAdminData, e = R.esc, $ = id => document.getElementById(id);
    const cls = l => 'lvl l-' + l.split(' ')[0].toLowerCase();
    const cell = t => { const l = R.level(t); return `<span class="${cls(l)}">${l}</span>${t === l ? '' : `<small>${e(t)}</small>`}`; };
    const options = (list, sel) => list.map(([v, t]) => `<option value="${e(v)}"${v === sel ? ' selected' : ''}>${e(t)}</option>`).join('');

    if ($('matrix')) {
        const roles = R.roles();
        const draw = () => {
            const g = $('groupFilter').value;
            $('matrix').innerHTML = `<thead><tr><th scope="col">Operation</th>${roles.map(r => `<th scope="col">${e(r.name)}<small>${e(r.status)}</small></th>`).join('')}</tr></thead><tbody>` +
                R.groups.filter(x => !g || x[0] === g).map(([name, ops]) => `<tr class="group"><th colspan="${roles.length + 1}"><span>${e(name)}</span></th></tr>` +
                    ops.map(o => `<tr><th scope="row">${e(o[1])}</th>${roles.map(r => `<td>${cell(r.perms[o[0]])}</td>`).join('')}</tr>`).join('')).join('') + '</tbody>';
        };
        $('groupFilter').innerHTML += options(R.groups.map(g => [g[0], g[0]]));
        $('groupFilter').addEventListener('change', draw);
        draw();
    }

    if ($('roleForm')) {
        const id = new URLSearchParams(location.search).get('edit');
        const found = R.roles().find(r => r.id === id);
        const scopes = ['Own care-team patients','Assigned patients / care team','Assigned patients and tasks','Assigned operational areas','Front-desk patients and appointments','Administrative and financial records','Organization / hospital administration','System-wide technical','Own patient record'];
        if (found) scopes.unshift(found.scope);
        const perms = found ? { ...found.perms } : Object.fromEntries(R.ops.map(o => [o[0], 'No Access']));
        const form = $('roleForm'), f = form.elements;
        f.category.innerHTML = options(window.HHRolesDirectory.categories.map(c => [c, c]), found?.category);
        f.scope.innerHTML = options(scopes.map(s => [s, s]), found?.scope);
        f.template.innerHTML += options(R.roles().map(r => [r.id, r.name]));
        $('perms').innerHTML = R.groups.map(([name, ops]) => `<fieldset><legend>${e(name)}</legend>${ops.map(o => `<label class="perm"><span>${e(o[1])}</span><select data-op="${o[0]}"></select></label>`).join('')}</fieldset>`).join('');
        const fill = () => $('perms').querySelectorAll('select').forEach(s => {
            const current = perms[s.dataset.op];
            const values = R.levels.map(l => R.level(current) === l ? [current, current] : [l, l]);
            s.innerHTML = options(values, current);
        });
        const check = () => {
            const has = k => R.level(perms[k]) !== 'No Access';
            const cat = f.category.value, doctor = found?.id === 'doctor', admin = cat === 'Administrative' || cat === 'System';
            const out = [];
            if (has('releaseLab') && !doctor) out.push('Release lab results is reserved for the Doctor role.');
            if (['Full','Limited','Assigned'].includes(R.level(perms.prescribe)) && !doctor) out.push('Prescribing is Doctor-only. Other roles may have View or No Access.');
            if (has('userAdmin') && !admin) out.push('User / role administration needs an Administrative or System category.');
            if (has('auditMod') && cat !== 'System') out.push('Audit-log modification is limited to System roles.');
            if (R.level(perms.billing) === 'Full' && ['notesEdit','prescribe'].some(k => R.level(perms[k]) === 'Full')) out.push('Full billing with clinical signing breaks separation of duties.');
            if (!f.mfa.checked && ['notesView','notesEdit','viewLab','demo'].some(has)) out.push('Roles that reach patient records require MFA.');
            $('checks').innerHTML = out.length ? out.map(t => `<li class="bad">${e(t)}</li>`).join('') : '<li class="good">No policy conflicts.</li>';
            return out;
        };
        if (found) {
            $('formTitle').textContent = 'Edit role';
            f.name.value = found.name; f.name.readOnly = !!found.predefined;
            f.category.disabled = f.mfa.disabled = f.licence.disabled = !!found.predefined;
            f.description.value = found.description;
            f.mfa.checked = found.mfa; f.licence.checked = found.licence;
            $('templateRow').hidden = true;
        }
        f.template.addEventListener('change', () => {
            const t = R.roles().find(r => r.id === f.template.value);
            R.ops.forEach(o => perms[o[0]] = t ? t.perms[o[0]] : 'No Access');
            fill(); check();
        });
        form.addEventListener('change', ev => { if (ev.target.dataset.op) perms[ev.target.dataset.op] = ev.target.value; check(); });
        form.addEventListener('submit', ev => {
            ev.preventDefault();
            const name = f.name.value.trim(), description = f.description.value.trim(), errors = check().slice();
            const taken = [...R.roles(), ...D.roles()].some(r => r.id !== found?.id && r.name.toLowerCase() === name.toLowerCase());
            if (!name) errors.push('Enter a role name.');
            else if (taken) errors.push('A role with this name already exists.');
            if (!description) errors.push('Enter a description.');
            if (R.ops.every(o => R.level(perms[o[0]]) === 'No Access')) errors.push('Grant at least one permission.');
            if (errors.length) { $('formError').textContent = 'Not saved. ' + errors.join(' '); return; }
            const listFor = none => R.ops.filter(o => (R.level(perms[o[0]]) === 'No Access') === none).map(o => none ? o[1] : `${o[1]}: ${perms[o[0]]}`);
            const changed = !found || R.ops.some(o => found.perms[o[0]] !== perms[o[0]]);
            const role = { ...(found || { id: 'role-' + Date.now(), icon: 'shield-check', exampleUser: '', predefined: false, separation: '' }),
                name, description, category: f.category.value, scope: f.scope.value, mfa: f.mfa.checked, licence: f.licence.checked, perms: { ...perms },
                status: !found || changed || f.scope.value !== found.scope ? 'Needs Review' : found.status };
            if (changed) Object.assign(role, { permitted: listFor(false), restricted: listFor(true), restrictions: `No access to ${listFor(true).length} of ${R.ops.length} operations` });
            R.save(role);
            location.href = 'admin-roles.html?view=' + encodeURIComponent(role.id) + '&saved=1';
        });
        fill(); check();
    }

    if ($('assignForm')) {
        const user = $('assignUser'), role = $('assignRole'), dialog = $('confirmDialog');
        const pick = () => ({ u: D.users().find(x => x.id === user.value), r: R.roles().find(x => x.id === role.value) });
        const summary = name => {
            const r = R.roles().find(x => x.name === name);
            return r ? `<p>${e(r.scope)}</p><ul>${R.ops.filter(o => R.level(r.perms[o[0]]) !== 'No Access').map(o => `<li>${e(o[1])} ${cell(r.perms[o[0]])}</li>`).join('')}</ul><p><strong>Restrictions:</strong> ${e(r.restrictions)}</p>` : '<p>No permission definition exists for this role.</p>';
        };
        const draw = () => {
            const { u, r } = pick();
            $('current').innerHTML = u ? `<p><strong>${e(u.role)}</strong> · ${e(u.department)} · ${e(u.status)}</p>${summary(u.role)}` : '<p>Select a user to see existing access.</p>';
            $('result').innerHTML = r ? summary(r.name) : '<p>Select a role to see permissions.</p>';
            const warn = [];
            let block = !u || !r;
            if (u && u.role === 'Administrator') { warn.push('The Administrator account cannot be reassigned here.'); block = true; }
            else if (u && r && u.role === r.name) { warn.push('This user already has this role.'); block = true; }
            else if (u && r) warn.push(`This replaces the existing ${u.role} role.`);
            if (r && r.status !== 'Approved') warn.push(`${r.name} is not yet approved (${r.status}).`);
            $('warnings').innerHTML = warn.map(t => `<li class="bad">${e(t)}</li>`).join('');
            $('licenceRow').hidden = !r?.licence;
            $('assignButton').disabled = block || (r.licence && !$('licenceOk').checked);
            $('preview').textContent = u && r ? `Actor: Administrator. Action: assign role. User: ${u.name}. Role: ${r.name}. Replaces: ${u.role}.` : 'Choose a user and a role.';
        };
        const history = () => $('history').innerHTML = R.audit().slice(0, 5).map(a => `<li>${e(new Date(a.at).toLocaleString('en-IN'))}: ${e(a.user)} assigned ${e(a.role)} (was ${e(a.replaces)})${a.licenceAttested ? ', licence attested by administrator' : ''}</li>`).join('') || '<li>No assignments recorded yet.</li>';
        user.innerHTML += options(D.users().map(u => [u.id, `${u.name} (${u.employeeId})`]));
        role.innerHTML += options(R.roles().map(r => [r.id, r.name]));
        [user, role].forEach(n => n.addEventListener('change', () => { $('licenceOk').checked = false; $('done').textContent = ''; draw(); }));
        $('licenceOk').addEventListener('change', draw);
        $('assignForm').addEventListener('submit', ev => {
            ev.preventDefault();
            const { u, r } = pick();
            $('confirmText').textContent = `Assign ${r.name} to ${u.name}? This replaces ${u.role}.`;
            dialog.showModal();
        });
        $('confirmNo').addEventListener('click', () => dialog.close());
        $('confirmYes').addEventListener('click', () => {
            const { u, r } = pick();
            const a = R.assign(u.id, r);
            dialog.close(); draw(); history();
            $('done').textContent = `${a.user} now has the ${a.role} role.`;
        });
        draw(); history();
    }
})();
