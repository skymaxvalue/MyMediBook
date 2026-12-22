import { Routes } from '@angular/router';

export const routes: Routes = [

  {
    path: '',
    loadComponent: () =>
      import('./auth/login-selection/login-selection.component')
        .then(m => m.LoginSelectionComponent)
  },

  // "Set My Password" link from the welcome email: /set-password?token=<jwt>
  {
    path: 'set-password',
    loadComponent: () =>
      import('./auth/frontoffice-login/reset-password/reset-password.component')
        .then(m => m.ResetPasswordComponent)
  },

  // "Confirm My Appointment" button in the booking email: /confirm-appointment?token=<jwt>
  {
    path: 'confirm-appointment',
    loadComponent: () =>
      import('./auth/confirm-appointment/confirm-appointment.component')
        .then(m => m.ConfirmAppointmentComponent)
  },

  {
    path: 'patient',
    loadChildren: () =>
      import('./patient/patient.routes')
        .then(m => m.PATIENT_ROUTES)
  },

  {
    path: 'front-office',
    loadChildren: () =>
      import('./front-office/front-office.routes')
        .then(m => m.FRONT_OFFICE_ROUTES)
  },

  {
    path: 'admin',
    loadChildren: () =>
      import('./admin/admin.routes')
        .then(m => m.ADMIN_ROUTES)
  },

  {
    path: '**',
    redirectTo: ''
  }

];