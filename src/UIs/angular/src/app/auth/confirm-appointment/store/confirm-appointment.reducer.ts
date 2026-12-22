import { createReducer, on } from "@ngrx/store";
import * as ConfirmAppointmentActions from "./confirm-appointment.actions";
import {
  ConfirmAppointmentStatus,
  ConfirmedAppointment,
} from "../model/confirm-appointment.model";

export const CONFIRM_APPOINTMENT_FEATURE_KEY = "confirmAppointment";

export interface ConfirmAppointmentState {
  status: ConfirmAppointmentStatus;
  confirmedAppointment: ConfirmedAppointment | null;
  error: string | null;
}

export const initialState: ConfirmAppointmentState = {
  status: "idle",
  confirmedAppointment: null,
  error: null,
};

export const confirmAppointmentReducer = createReducer(
  initialState,

  on(ConfirmAppointmentActions.confirmAppointment, (state) => ({
    ...state,
    status: "confirming" as const,
    confirmedAppointment: null,
    error: null,
  })),
  on(ConfirmAppointmentActions.confirmAppointmentSuccess, (state, { response }) => ({
    ...state,
    status: "confirmed" as const,
    confirmedAppointment: response,
  })),
  on(ConfirmAppointmentActions.confirmAppointmentFailure, (state, { error }) => ({
    ...state,
    status: "failed" as const,
    error,
  })),

  on(ConfirmAppointmentActions.resetConfirmAppointment, () => ({ ...initialState }))
);
