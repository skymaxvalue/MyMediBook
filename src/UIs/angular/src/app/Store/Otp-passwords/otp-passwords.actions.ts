import { createAction, props } from "@ngrx/store";
import { otpRequestModel, OtpResponse, otpVerifyModel } from "../../core/Models/common/otp.model";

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
