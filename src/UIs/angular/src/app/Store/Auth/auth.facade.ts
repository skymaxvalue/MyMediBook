import { Injectable } from "@angular/core";
import { select, Store } from "@ngrx/store";
import * as AuthSelector from "./auth.selectors";
import * as AuthActions from "./auth.actions";
import { otpRequestModel } from "../../core/Models/common/otp.model";
import { IPatientRegisterModel } from "../../core/Models/patient/patient.model";
import { IRegisterPatientProfileRequest } from "../../core/Models/patient/register-patient-receptionist.model";

@Injectable({
  providedIn: "root",
})
export class AuthFacade {
  selectLoggedInUser$ = this.store.pipe(select(AuthSelector.selectLoginUser));
  selectCountry$ = this.store.pipe(select(AuthSelector.selectCountry));
  selectCity$ = this.store.pipe(select(AuthSelector.selectCity));
  selectState$ = this.store.pipe(select(AuthSelector.selectState));

  constructor(private store: Store) {}
  registerSelfPatientAccount(payload: IPatientRegisterModel) {
    this.store.dispatch(AuthActions.registerSelfPatientAccount({ payload }));
  }
  registerPatientAccountByReceptionist(payload: IRegisterPatientProfileRequest) {
    this.store.dispatch(AuthActions.registerPatientAccountByReceptionist({ payload }));
  }
  logOut() {
    this.store.dispatch(AuthActions.LogOut());
  }
  getCountries() {
    this.store.dispatch(AuthActions.getCountries());
  }
  getCities(stateId: number) {
    this.store.dispatch(AuthActions.getCities({ stateId }));
  }
  getStates(countryId: number) {
    this.store.dispatch(AuthActions.getStates({ countryId }));
  }
  requestOtp(payload: otpRequestModel) {
    this.store.dispatch(AuthActions.requestOTP({ payload }));
  }
}
