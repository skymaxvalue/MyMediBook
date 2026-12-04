import { Injectable, inject } from "@angular/core";
import { Store } from "@ngrx/store";
import * as A from "./otp-passwords.actions";
import { selectLoginOtp, selectRegisterOtp } from "./otp-passwords.selectors";

@Injectable({ providedIn: "root" })
export class OtpPasswordsFacade {
  constructor(private store: Store) {}
  // state streams
  login$ = this.store.select(selectLoginOtp);
  register$ = this.store.select(selectRegisterOtp);

  // login
  requestLoginOtp(email: string) {
    this.store.dispatch(A.loginRequestOtp({ payload: { email } }));
  }
  verifyLoginOtp(email: string, otpCode: string) {
    this.store.dispatch(A.loginVerifyOtp({ payload: { email, otpCode } }));
  }
  resetLogin() {
    this.store.dispatch(A.loginOtpReset());
  }

  // register
  requestRegisterOtp(email: string) {
    this.store.dispatch(A.registerRequestOtp({ payload: { email } }));
  }
  verifyRegisterOtp(email: string, otpCode: string) {
    this.store.dispatch(A.registerVerifyOtp({ payload: { email, otpCode } }));
  }
  resetRegister() {
    this.store.dispatch(A.registerOtpReset());
  }
}
