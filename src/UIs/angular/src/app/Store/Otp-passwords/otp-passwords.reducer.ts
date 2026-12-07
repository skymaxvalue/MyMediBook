import { Action, createReducer, on } from "@ngrx/store";
import * as A from "./otp-passwords.actions";

export const OTP_PASSWORDS_FEATURE_KEY = "otp-passwords";

export interface OtpFlowState {
  requesting: boolean;
  verifying: boolean;
  otpSent: boolean;
  verified: boolean;
  error: string | null;
}

export interface OtpState {
  login: OtpFlowState;
  register: OtpFlowState;
}

const initialFlow: OtpFlowState = {
  requesting: false,
  verifying: false,
  otpSent: false,
  verified: false,
  error: null,
};

export const initialState: OtpState = {
  login: initialFlow,
  register: initialFlow,
};

export const reducer = createReducer(
  initialState,

  // LOGIN
  on(A.loginRequestOtp, (s) => ({ ...s, login: { ...s.login, requesting: true, error: null } })),
  on(A.loginRequestOtpSuccess, (s) => ({
    ...s,
    login: { ...s.login, requesting: false, otpSent: true },
  })),
  on(A.loginRequestOtpFailure, (s, { error }) => ({
    ...s,
    login: { ...s.login, requesting: false, error },
  })),
  on(A.loginVerifyOtp, (s) => ({ ...s, login: { ...s.login, verifying: true, error: null } })),
  on(A.loginVerifyOtpSuccess, (s) => ({
    ...s,
    login: { ...s.login, verifying: false, verified: true },
  })),
  on(A.loginVerifyOtpFailure, (s, { error }) => ({
    ...s,
    login: { ...s.login, verifying: false, error },
  })),
  on(A.loginOtpReset, (s) => ({ ...s, login: initialFlow })),

  // REGISTER
  on(A.registerRequestOtp, (s) => ({
    ...s,
    register: { ...s.register, requesting: true, error: null },
  })),
  on(A.registerRequestOtpSuccess, (s) => ({
    ...s,
    register: { ...s.register, requesting: false, otpSent: true },
  })),
  on(A.registerRequestOtpFailure, (s, { error }) => ({
    ...s,
    register: { ...s.register, requesting: false, error },
  })),
  on(A.registerVerifyOtp, (s) => ({
    ...s,
    register: { ...s.register, verifying: true, error: null },
  })),
  on(A.registerVerifyOtpSuccess, (s) => ({
    ...s,
    register: { ...s.register, verifying: false, verified: true },
  })),
  on(A.registerVerifyOtpFailure, (s, { error }) => ({
    ...s,
    register: { ...s.register, verifying: false, error },
  })),
  on(A.registerOtpReset, (s) => ({ ...s, register: initialFlow }))
);

export function otpPasswordReducer(state: OtpState | undefined, action: Action) {
  return reducer(state, action);
}
