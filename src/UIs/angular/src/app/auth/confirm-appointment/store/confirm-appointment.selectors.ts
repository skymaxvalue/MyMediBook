import { createFeatureSelector, createSelector } from "@ngrx/store";
import {
  CONFIRM_APPOINTMENT_FEATURE_KEY,
  ConfirmAppointmentState,
} from "./confirm-appointment.reducer";

export const selectConfirmAppointmentState = createFeatureSelector<ConfirmAppointmentState>(
  CONFIRM_APPOINTMENT_FEATURE_KEY
);

export const selectConfirmAppointmentStatus = createSelector(
  selectConfirmAppointmentState,
  (state) => state.status
);
export const selectConfirmedAppointment = createSelector(
  selectConfirmAppointmentState,
  (state) => state.confirmedAppointment
);
export const selectConfirmAppointmentError = createSelector(
  selectConfirmAppointmentState,
  (state) => state.error
);
