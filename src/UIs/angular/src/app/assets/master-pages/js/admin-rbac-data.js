(() => {
    const KEY = 'hh.admin.rbac.v1', AUDIT = 'hh.admin.rbac.audit.v1';
    const F='Full',N='No Access',A='Assigned',V='View',L='Limited',AE='Assigned if enabled',T='Technical support only';
    const groups = [['Clinical care',[
        ['notesView','Clinical notes: view',[F,A,A,N,N,N,L,L,V]],
        ['notesEdit','Clinical notes: create / update / sign',[F,'Limited/Assigned','Assigned (task/observation only)',N,N,N,N,N,N]],
        ['prescribe','Prescribe medication',[F,'View access','View access',N,N,N,N,N,N]],
        ['vitals','Record vitals',[F,'Full/Assigned',A,N,N,N,N,N,V]]]],
    ['Orders and results',[
        ['orderLab','Order laboratory tests',[F,A,'Assigned if specifically authorized',N,N,N,N,N,V]],
        ['viewLab','View permitted lab results',[F,A,A,N,N,'View (administrative where applicable)',L,L,V]],
        ['releaseLab','Release lab results',[F,N,N,N,N,N,N,N,N]]]],
    ['Virtual care',[['video','Video consultation: host',[F,AE,N,N,N,N,N,T,'View/join own permitted visit']]]],
    ['Front desk',[
        ['register','Patient registration',['Assigned/Full',AE,AE,N,F,F,F,'Technical configuration only',N]],
        ['demo','Basic patient demographics update',[A,A,'Assigned where required',N,F,F,F,N,'Own permitted fields']],
        ['appt','Appointment schedule / reschedule / cancel',[A,AE,N,N,F,F,F,N,'Own appointments/request']],
        ['checkin','Check-in / check-out',[A,AE,N,N,F,F,F,N,N]]]],
    ['Finance',[['billing','Billing / invoices',[N,N,N,N,'Limited/View only as configured',F,F,T,'View own permitted bills']]]],
    ['Administration and audit',[
        ['userAdmin','User / role administration',[N,N,N,N,N,'No Access unless separately authorized','Full within authorized scope','Full system scope',N]],
        ['auditView','Audit-log access',[N,N,N,N,N,'No Access unless explicitly authorized','View authorized audit history','Full technical audit administration',N]],
        ['auditMod','Audit-log modification / deletion',[N,N,N,N,N,N,N,'Controlled system-level administration only',N]]]]];
    const level = t => { const s = t.toLowerCase(); return s.startsWith('no access') ? N : s.startsWith('full') ? F : /^(limited|technical|controlled)/.test(s) ? L : /^(assigned|own)/.test(s) ? A : V; };
    const ops = groups.flatMap(g => g[1]);
    const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : d; } catch (e) { return d; } };
    const seed = () => window.HHRolesDirectory.roles.map((r, i) => ({ ...r, predefined: true, mfa: true, licence: r.id === 'doctor',
        description: (window.HHAdminData.roles().find(x => x.name === r.name) || {}).description || `${r.category} role. ${r.scope}.`,
        perms: Object.fromEntries(ops.map(o => [o[0], o[2][i]])) }));
    const roles = () => {
        const stored = read(KEY, []).filter(r => r && r.id && r.name && r.perms && Array.isArray(r.permitted) && Array.isArray(r.restricted));
        const base = seed();
        return [...base.map(b => stored.find(r => r.id === b.id) || b), ...stored.filter(r => !base.some(b => b.id === r.id))];
    };
    const audit = () => read(AUDIT, []).filter(a => a && a.at && a.user);
    const log = entry => localStorage.setItem(AUDIT, JSON.stringify([entry, ...audit()]));
    const sync = list => {
        const shared = window.HHAdminData.roles().slice();
        list.forEach(r => {
            const i = shared.findIndex(x => x.id === r.id || x.name === r.name);
            const item = { id: r.id, name: r.name, description: r.description, color: i < 0 ? 'blue' : shared[i].color };
            if (i < 0) shared.push(item); else shared[i] = item;
        });
        window.HHAdminData.saveRoles(shared);
    };
    const save = role => {
        const list = roles(), i = list.findIndex(r => r.id === role.id), old = list[i];
        if (i < 0) list.push(role); else list[i] = role;
        localStorage.setItem(KEY, JSON.stringify(list));
        sync(list);
        if (old && old.name !== role.name) window.HHAdminData.saveUsers(window.HHAdminData.users().map(u => u.role === old.name ? { ...u, role: role.name } : u));
    };
    const assign = (userId, role) => {
        const users = window.HHAdminData.users(), u = users.find(x => x.id === userId);
        const entry = { at: new Date().toISOString(), actor: 'Administrator', user: u.name, role: role.name, replaces: u.role || 'None', licenceAttested: !!role.licence };
        u.role = role.name;
        window.HHAdminData.saveUsers(users);
        log(entry);
        return entry;
    };
    localStorage.setItem(KEY, JSON.stringify(roles()));
    sync(roles());
    const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    window.HHRbac = { groups, ops, level, roles, save, assign, audit, log, esc, levels: [F, L, A, V, N] };
})();
