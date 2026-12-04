import { createFeatureSelector, createSelector } from "@ngrx/store";
import { OtpState } from "./otp-passwords.reducer";

export const selectOtp = createFeatureSelector<OtpState>("otpPasswords");

export const selectLoginOtp = createSelector(selectOtp, (state) => state.login);

export const selectRegisterOtp = createSelector(selectOtp, (state) => state.register);
