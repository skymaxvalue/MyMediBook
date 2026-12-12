/** Must match OtpPurpose in the API (Medicare.Application.Models.Authentication). */
export enum OtpPurpose {
  Login = 1,
  Register = 2,
  /** Email check before booking an appointment (requires a signed-in caller). */
  Appointment = 3,
}

export interface otpRequestModel {
  email: string;
  purpose?: number; // new, optional
  /** Appointment: the appointment id; the server sends the code to the account holder's email. */
  referenceId?: number;
}

export interface otpVerifyModel {
  email: string;
  otpCode: string;
  purpose?: number; // new, optional
  /** Appointment: the appointment id; the server checks the code against the account holder's email. */
  referenceId?: number;
}

export interface OtpResponse {
  // new
  status: number;
  isSuccess: number;
  responseMessage: string;
  responseId: number;
}
