import { Injectable } from "@angular/core";
import { Store, select } from "@ngrx/store";
import * as A from "./common.actions";
import * as S from "./common.selectors";
import {
  IPatientAccountSearchRequestModel,
  ISearchPatientRequestModel,
} from "../../core/Models/common/search-patient.model";
import { PatientSearchRequest } from "../../core/Models/common/search-patient-profiles.model";

@Injectable({ providedIn: "root" })
export class CommonFacade {
  searchedPatient$ = this.store.pipe(select(S.selectSearchedPatientList));
  searchedpatientsProfiles$ = this.store.pipe(select(S.selectSearchPatientProfiles))
  patientSearchLoadingStatus$ = this.store.pipe(select(S.selectLoadStatus));
  searchPatientAccount$ = this.store.pipe(select(S.selectPatientAccountResults));

  constructor(private store: Store) {}

  searchPatient(payload: ISearchPatientRequestModel) {
    this.store.dispatch(A.searchPatients({ payload }));
  }
  searchPatientProfiles(payload: PatientSearchRequest) {
    this.store.dispatch(A.searchPatientProfiles({ payload }));
  }
  searchByFromAndEndDate(fromDate: string, endDate: string) {
    this.store.dispatch(A.searchByFromAndEndDate({ fromDate, endDate }));
  }

  searchByDOB(DOB: string) {
    this.store.dispatch(A.searchByDOB({ DOB }));
  }

  searchByName(name: string) {
    this.store.dispatch(A.searchByName({ name }));
  }

  searchByPhoneNumber(phoneNumber: number) {
    this.store.dispatch(A.searchByPhoneNumber({ phoneNumber }));
  }

  clearPatientSearch() {
    this.store.dispatch(A.clearPatientSearch());
  }
  openPatientSwitchDialog() {
    this.store.dispatch(A.openPatientSwitchDialog());
  }
  redirectToOtpVerificationPage() {
    this.store.dispatch(A.redirectToOtpVerificationPage());
  }
  redirectToBookingInfoPage() {
    this.store.dispatch(A.redirectToBookingInfoPage());
  }
  redirectToPatientRegistration(): void {
    this.store.dispatch(A.redirectToPatientRegistration());
  }
  searchPatientAccount(payload: IPatientAccountSearchRequestModel): void {
    this.store.dispatch(A.searchPatientAccount({ payload }));
  }
  clear(): void {
    this.store.dispatch(A.clearPatientAccountSearch());
  }
}
