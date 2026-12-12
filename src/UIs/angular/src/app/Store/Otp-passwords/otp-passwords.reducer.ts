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
  /** Flows started with the purpose-based actions, keyed by OtpPurpose */
  byPurpose: Record<number, OtpFlowState>;
}

export const initialFlow: OtpFlowState = {
  requesting: false,
  verifying: false,
  otpSent: false,
  verified: false,
  error: null,
};

export const initialState: OtpState = {
  login: initialFlow,
  register: initialFlow,
  byPurpose: {},
};

const patchFlow = (s: OtpState, purpose: number, patch: Partial<OtpFlowState>): OtpState => ({
  ...s,
  byPurpose: {
    ...s.byPurpose,
    [purpose]: { ...(s.byPurpose[purpose] ?? initialFlow), ...patch },
  },
});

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
  on(A.registerOtpReset, (s) => ({ ...s, register: initialFlow })),

  // ANY PURPOSE
  on(A.requestOtp, (s, { purpose }) =>
    patchFlow(s, purpose, { requesting: true, otpSent: false, verified: false, error: null })
  ),
  on(A.requestOtpSuccess, (s, { purpose }) => patchFlow(s, purpose, { requesting: false, otpSent: true })),
  on(A.requestOtpFailure, (s, { purpose, error }) => patchFlow(s, purpose, { requesting: false, error })),
  on(A.verifyOtp, (s, { purpose }) => patchFlow(s, purpose, { verifying: true, error: null })),
  on(A.verifyOtpSuccess, (s, { purpose }) => patchFlow(s, purpose, { verifying: false, verified: true })),
  on(A.verifyOtpFailure, (s, { purpose, error }) => patchFlow(s, purpose, { verifying: false, error })),
  on(A.otpReset, (s, { purpose }) => patchFlow(s, purpose, initialFlow))
);

export function otpPasswordReducer(state: OtpState | undefined, action: Action) {
  return reducer(state, action);
}
