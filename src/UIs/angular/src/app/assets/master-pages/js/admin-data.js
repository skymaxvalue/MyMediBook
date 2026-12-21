(() => {
    const USERS_KEY = 'hh.admin.users.v1';
    const ROLES_KEY = 'hh.admin.roles.v1';
    const defaultRoles = [
        { id: 'administrator', name: 'Administrator', description: 'Manages staff accounts and access configuration.', color: 'blue' },
        { id: 'doctor', name: 'Doctor', description: 'Accesses assigned patient consultations and clinical workflows.', color: 'purple' },
        { id: 'nurse', name: 'Nurse', description: 'Accesses nursing workflows and assigned patient care tasks.', color: 'teal' },
        { id: 'receptionist', name: 'Receptionist', description: 'Manages registration, appointments and patient check-in.', color: 'amber' },
        { id: 'billing', name: 'Billing Executive', description: 'Handles billing and payment-related workflows.', color: 'green' }
    ];
    const defaultUsers = [
        { id: 'u-1001', name: 'Aarav Sharma', employeeId: 'HH-1001', email: 'aarav.sharma@example.test', phone: '', department: 'Administration', role: 'Administrator', status: 'Active', createdAt: '2026-11-28T09:00:00.000Z' },
        { id: 'u-1002', name: 'Dr. Meera Sen', employeeId: 'HH-1002', email: 'meera.sen@example.test', phone: '', department: 'Consultation', role: 'Doctor', status: 'Active', createdAt: '2026-11-29T09:00:00.000Z' },
        { id: 'u-1003', name: 'Ananya Das', employeeId: 'HH-1003', email: 'ananya.das@example.test', phone: '', department: 'Nursing', role: 'Nurse', status: 'Pending', createdAt: '2026-12-01T09:00:00.000Z' },
        { id: 'u-1004', name: 'Rohan Roy', employeeId: 'HH-1004', email: 'rohan.roy@example.test', phone: '', department: 'Front Office', role: 'Receptionist', status: 'Active', createdAt: '2026-12-02T09:00:00.000Z' },
        { id: 'u-1005', name: 'Ishita Ghosh', employeeId: 'HH-1005', email: 'ishita.ghosh@example.test', phone: '', department: 'Accounts', role: 'Billing Executive', status: 'Inactive', createdAt: '2026-12-03T09:00:00.000Z' }
    ];
    const read = (key, fallback) => {
        try {
            const value = JSON.parse(localStorage.getItem(key));
<<<<<<< HEAD
            const valid = Array.isArray(value) ? value.filter(x => x && x.id && x.name && (key !== USERS_KEY || (x.status && x.role))) : [];
            return valid.length ? valid : fallback;
=======
            return Array.isArray(value) ? value : fallback;
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
        } catch (error) { return fallback; }
    };
    const roles = () => read(ROLES_KEY, defaultRoles);
    const users = () => read(USERS_KEY, defaultUsers);
    const saveUsers = value => localStorage.setItem(USERS_KEY, JSON.stringify(value));
    const saveRoles = value => localStorage.setItem(ROLES_KEY, JSON.stringify(value));
    if (!localStorage.getItem(ROLES_KEY)) saveRoles(defaultRoles);
    if (!localStorage.getItem(USERS_KEY)) saveUsers(defaultUsers);
    window.HHAdminData = { roles, users, saveUsers, saveRoles };
})();
