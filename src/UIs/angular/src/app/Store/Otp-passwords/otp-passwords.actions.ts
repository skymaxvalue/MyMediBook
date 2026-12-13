import { createAction, props } from "@ngrx/store";
import {
  OtpPurpose,
  otpRequestModel,
  OtpResponse,
  otpVerifyModel,
} from "../../core/Models/common/otp.model";

// ── LOGIN ──
export const loginRequestOtp = createAction(
  "[OTP Login] Request",
  props<{ payload: otpRequestModel }>()
);
export const loginRequestOtpSuccess = createAction(
  "[OTP Login] Request Success",
  props<{ response: OtpResponse }>()
);
export const loginRequestOtpFailure = createAction(
  "[OTP Login] Request Failure",
  props<{ error: string }>()
);

export const loginVerifyOtp = createAction(
  "[OTP Login] Verify",
  props<{ payload: otpVerifyModel }>()
);

export const loginVerifyOtpSuccess = createAction(
  "[OTP Login] Verify Success",
  props<{ response: OtpResponse }>()
);
export const loginVerifyOtpFailure = createAction(
  "[OTP Login] Verify Failure",
  props<{ error: string }>()
);

export const loginOtpReset = createAction("[OTP Login] Reset");

// ── REGISTER ──
export const registerRequestOtp = createAction(
  "[OTP Register] Request",
  props<{ payload: otpRequestModel }>()
);
export const registerRequestOtpSuccess = createAction(
  "[OTP Register] Request Success",
  props<{ response: OtpResponse }>()
);
export const registerRequestOtpFailure = createAction(
  "[OTP Register] Request Failure",
  props<{ error: string }>()
);

export const registerVerifyOtp = createAction(
  "[OTP Register] Verify",
  props<{ payload: otpVerifyModel }>()
);
export const registerVerifyOtpSuccess = createAction(
  "[OTP Register] Verify Success",
  props<{ response: OtpResponse }>()
);
export const registerVerifyOtpFailure = createAction(
  "[OTP Register] Verify Failure",
  props<{ error: string }>()
);

export const registerOtpReset = createAction("[OTP Register] Reset");

// ── ANY PURPOSE ──
// One set of actions for every OTP use (Auth/RequestOtp + Auth/VerifyOtp with a purpose).
// State is kept per purpose, so flows never interfere with each other.
export const requestOtp = createAction(
  "[OTP] Request",
  props<{ email: string; purpose: OtpPurpose; referenceId?: number }>()
);
export const requestOtpSuccess = createAction(
  "[OTP] Request Success",
  props<{ purpose: OtpPurpose; response: OtpResponse }>()
);
export const requestOtpFailure = createAction(
  "[OTP] Request Failure",
  props<{ purpose: OtpPurpose; error: string }>()
);

export const verifyOtp = createAction(
  "[OTP] Verify",
  props<{ email: string; otpCode: string; purpose: OtpPurpose; referenceId?: number }>()
);
export const verifyOtpSuccess = createAction(
  "[OTP] Verify Success",
  props<{ purpose: OtpPurpose; response: OtpResponse }>()
);
export const verifyOtpFailure = createAction(
  "[OTP] Verify Failure",
  props<{ purpose: OtpPurpose; error: string }>()
);

export const otpReset = createAction("[OTP] Reset", props<{ purpose: OtpPurpose }>());
