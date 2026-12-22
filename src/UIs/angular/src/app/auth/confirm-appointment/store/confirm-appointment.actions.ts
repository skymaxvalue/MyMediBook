import { createAction, props } from "@ngrx/store";
import { ConfirmedAppointment } from "../model/confirm-appointment.model";

// ---------- Confirm Appointment ----------
export const confirmAppointment = createAction(
  "[Confirm Appointment] Confirm Appointment",
  props<{ token: string }>()
);
export const confirmAppointmentSuccess = createAction(
  "[Confirm Appointment] Confirm Appointment Success",
  props<{ response: ConfirmedAppointment }>()
);
export const confirmAppointmentFailure = createAction(
  "[Confirm Appointment] Confirm Appointment Failure",
  props<{ error: string }>()
);

// ---------- Reset ----------
export const resetConfirmAppointment = createAction("[Confirm Appointment] Reset");
