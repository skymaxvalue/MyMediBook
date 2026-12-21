(() => {
    const roles = [
        {
            id: 'doctor', name: 'Doctor', category: 'Clinical', icon: 'stethoscope', exampleUser: 'Dr. Amit', status: 'Approved',
<<<<<<< HEAD
            scope: 'Own care-team patients within assigned department',
            restrictions: 'No billing, user/role or audit-log administration',
            permitted: ['Read, create, update and sign clinical notes', 'Prescribe medication and order labs', 'Release permitted results and record vitals', 'Host video consultations'],
            restricted: ['Billing and invoice operations', 'User and role administration', 'Audit-log administration'],
            separation: 'Least privilege: the doctor sees only patients on their own care team within the assigned scope.'
        },
        {
            id: 'nurse', name: 'Nurse', category: 'Clinical', icon: 'heart-pulse', exampleUser: 'Nurse Priya', status: 'Needs Review',
            scope: 'Assigned patients / care team',
            restrictions: 'No prescribing, no final lab-result release, no administration',
            permitted: ['View patient information', 'Record and update vitals and nursing observations', 'View permitted lab results', 'Perform assigned care tasks'],
            restricted: ['Prescribing', 'Final lab-result release', 'Staff, role or audit-log administration'],
            separation: 'Least privilege: limited to patients on the assigned care team within the assigned scope.'
=======
            scope: 'Own care-team patients within assigned hospital / department',
            restrictions: 'No billing, user/role or audit-log administration',
            permitted: ['Read, create, update and sign clinical notes', 'Prescribe medication and order labs', 'Release permitted results and record vitals', 'Host video consultations'],
            restricted: ['Billing and invoice operations', 'User and role administration', 'Audit-log administration'],
            separation: 'Least privilege: the doctor sees only patients on their own care team at this hospital.'
        },
        {
            id: 'nurse', name: 'Nurse', category: 'Clinical', icon: 'heart-pulse', exampleUser: 'Nurse Priya', status: 'Needs Review',
            scope: 'Assigned patients / care team within hospital',
            restrictions: 'No prescribing, no final lab-result release, no administration',
            permitted: ['View patient information', 'Record and update vitals and nursing observations', 'View permitted lab results', 'Perform assigned care tasks'],
            restricted: ['Prescribing', 'Final lab-result release', 'Staff, role or audit-log administration'],
            separation: 'Least privilege: limited to patients on the assigned care team at this hospital.'
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
        },
        {
            id: 'healthcare-worker', name: 'Healthcare Worker', category: 'Clinical', icon: 'briefcase-medical', exampleUser: 'Worker Rahul', status: 'Needs Review',
            scope: 'Patients and tasks explicitly assigned to the worker',
            restrictions: 'No prescribing, no unrestricted clinical-note signing',
            permitted: ['View the patient information needed for assigned work', 'Record assigned observations and tasks', 'Update task status'],
            restricted: ['Prescribing', 'Unrestricted clinical-note signing', 'Staff or role administration'],
            separation: 'Access follows assignments: nothing is visible until a task or patient is assigned.'
        },
        {
            id: 'cleaning-staff', name: 'Cleaning Staff', category: 'Operations', icon: 'sparkles', exampleUser: 'Staff Sunita', status: 'Needs Review',
<<<<<<< HEAD
            scope: 'Assigned operational areas and tasks',
=======
            scope: 'Assigned operational areas and tasks within hospital',
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
            restrictions: 'No clinical records, prescriptions, lab results or billing',
            permitted: ['View assigned cleaning tasks and room status', 'Update cleaning-task completion'],
            restricted: ['Patient clinical records, prescriptions and lab results', 'Billing', 'Staff or role administration'],
            separation: 'No patient data: this role sees rooms and tasks only.'
        },
        {
            id: 'receptionist', name: 'Receptionist', category: 'Front Desk', icon: 'user', exampleUser: 'Receptionist Neha', status: 'Needs Review',
<<<<<<< HEAD
            scope: 'Front-desk patients and appointments in assigned scope',
=======
            scope: 'Front-desk patients and appointments in assigned hospital',
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
            restrictions: 'No clinical notes, prescribing, lab release or clinical decisions',
            permitted: ['Register patients and update contact details', 'Schedule, reschedule and cancel appointments', 'Check patients in and out'],
            restricted: ['Editing or signing clinical notes', 'Prescribing or releasing lab results', 'Clinical decisions and any administration'],
            separation: 'Administrative patient details only. Clinical content stays hidden.'
        },
        {
            id: 'back-office', name: 'Back Office', category: 'Administrative', icon: 'file-text', exampleUser: 'Admin Neha', status: 'Needs Review',
            scope: 'Administrative and financial records in assigned scope',
            restrictions: 'No clinical decisions; no role admin unless authorized',
            permitted: ['Create and update administrative records', 'Manage billing and invoices', 'Process permitted financial transactions and reports'],
            restricted: ['Prescribing, clinical decisions or note signing', 'User and role administration unless separately authorized'],
            separation: 'Back Office cannot assign roles or change RBAC unless also authorized as an administrator.'
        },
        {
            id: 'organization-administrator', name: 'Organization Administrator', category: 'Administrative', icon: 'users', exampleUser: 'Org Admin', status: 'Needs Review',
<<<<<<< HEAD
            scope: 'Assigned organization administration scope',
            restrictions: 'No clinical privileges; cannot act outside granted scope',
            permitted: ['Create, modify and deactivate users within the assigned scope', 'Assign approved roles and set data scope', 'Manage department access', 'Review authorized audit history'],
=======
            scope: 'Assigned organization / hospital administration scope',
            restrictions: 'No clinical privileges; cannot act outside granted scope',
            permitted: ['Create, modify and deactivate users at this hospital', 'Assign approved roles and set data scope', 'Manage department access', 'Review authorized audit history'],
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
            restricted: ['Clinical prescribing or decisions without a clinical role', 'Acting outside the authorized hospital'],
            separation: 'Admin roles grant no clinical privilege. Assign a clinical role separately if this person also treats patients.'
        },
        {
            id: 'system-administrator', name: 'System Administrator', category: 'System', icon: 'settings', exampleUser: 'System Admin', status: 'Needs Review',
            scope: 'System-wide technical scope',
            restrictions: 'No routine clinical or financial work with technical privileges',
            permitted: ['Configure system RBAC, role templates and security', 'Manage identity and MFA integrations', 'Technical audit administration'],
            restricted: ['Routine clinical or financial work', 'Patient data beyond authorized support or audit'],
<<<<<<< HEAD
            separation: 'System Administrator is system-wide, so the scope selection does not limit it. Only a System Administrator can grant it.'
=======
            separation: 'System Administrator is system-wide, so the hospital choice does not limit it. Only a System Administrator can grant it.'
>>>>>>> 5ba21a24e38ed5e4ea175574a7f47744b54123be
        },
        {
            id: 'patient', name: 'Patient', category: 'Patient', icon: 'user-round', exampleUser: 'Patient Rohan', status: 'Needs Review',
            scope: 'Own patient record and permitted services only',
            restrictions: 'No access to any other patient records or administration',
            permitted: ['View clinical notes and recorded vitals', 'View laboratory orders and permitted lab results', 'View or join own permitted video consultation', 'Update own permitted demographic fields', 'View own appointments and submit appointment requests', 'View own permitted bills'],
            restricted: ['Any other patient records or administration', 'Create, update or sign clinical notes', 'Prescribe medication', 'Release lab results', 'Patient registration and check-in / check-out', 'User / role administration', 'Audit-log access and modification'],
            separation: ''
        }
    ];
    window.HHRolesDirectory = {
        categories: ['Clinical', 'Front Desk', 'Operations', 'Administrative', 'System', 'Patient'],
        roles
    };
})();
