import { createFeatureSelector, createSelector } from "@ngrx/store";
import { initialFlow, OtpState } from "./otp-passwords.reducer";

export const selectOtp = createFeatureSelector<OtpState>("otpPasswords");

export const selectLoginOtp = createSelector(selectOtp, (state) => state.login);

export const selectRegisterOtp = createSelector(selectOtp, (state) => state.register);

/** State of the flow for one OtpPurpose (purpose-based actions). */
export const selectOtpFlow = (purpose: number) =>
  createSelector(selectOtp, (state) => state.byPurpose?.[purpose] ?? initialFlow);
