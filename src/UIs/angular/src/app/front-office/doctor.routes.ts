import { Routes } from '@angular/router';
import { DoctorLayoutComponent } from '../layouts/doctor-layout/doctor-layout.component';

export const DOCTOR_ROUTES: Routes = [
    {
        path: '',
        component: DoctorLayoutComponent,
        children: [
            {
                path: '',
                redirectTo: 'dashboard',
                pathMatch: 'full'
            },
            {
                path: 'dashboard',
                loadComponent: () =>
                    import('../Pages/Doctor-View/doctor-dashboard/doctor-dashboard.component')
                        .then(m => m.DoctorDashboardComponent)
            },
            {
                path: 'patient-details',
                loadComponent: () =>
                    import('../Pages/Doctor-View/doctor-patient/doctor-patient.component')
                        .then(m => m.DoctorPatientComponent)
            },
            {
                path: 'referrals',
                loadComponent: () =>
                    import('../Pages/Doctor-View/referrals/referrals.component')
                        .then(m => m.ReferralsComponent)
            },
            {
                path: 'inpatient',
                loadComponent: () =>
                    import('../Pages/Doctor-View/in-patient/in-patient.component')
                        .then(m => m.InPatientComponent)
            },
            {
                path: 'inpatient-workflow',
                loadComponent: () =>
                    import('../Pages/Doctor-View/inpatient-workflow/inpatient-workflow.component')
                        .then(m => m.InpatientWorkflowComponent)
            }
        ]
    }
];