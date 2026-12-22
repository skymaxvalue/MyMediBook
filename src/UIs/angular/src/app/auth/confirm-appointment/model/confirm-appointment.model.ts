/** data of Appointment/Patient/ConfirmAppointmentStatus. */
export interface ConfirmAppointmentResponse {
  responseMessage: string | null;
  isSuccess: number;
  status: number;
  /** The confirmed appointment's id. */
  responseId: number | null;
}

export interface ConfirmedAppointment {
  appointmentId: number | null;
  message: string;
  /** The link was used before: the API answers "Already confirmed." with id 0. */
  alreadyConfirmed: boolean;
}

/** idle: nothing sent yet; confirming: waiting for the API. */
export type ConfirmAppointmentStatus = "idle" | "confirming" | "confirmed" | "failed";
