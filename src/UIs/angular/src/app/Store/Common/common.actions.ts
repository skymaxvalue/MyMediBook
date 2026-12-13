import { createAction, props } from "@ngrx/store";
import {
  IPatientAccountSearchRequestModel,
  IPatientAccountSearchResponseModel,
  ISearchPatientRequestModel,
  ISearchPatientResponseModel,
} from "../../core/Models/common/search-patient.model";
import { PatientProfileResult, PatientSearchRequest } from "../../core/Models/common/search-patient-profiles.model";

export const searchByFromAndEndDate = createAction(
  "[Common] Select Filter By From And End Date",
  props<{ fromDate: string; endDate: string }>()
);
export const searchByName = createAction("[Common] Search By Name", props<{ name: string }>());
export const searchByPhoneNumber = createAction(
  "[Common] Search By Phone Number",
  props<{ phoneNumber: number }>()
);
export const searchByDOB = createAction("[Common] Search By DOB", props<{ DOB: string }>());

export const searchPatients = createAction(
  "[Common] Search Patients",
  props<{ payload: ISearchPatientRequestModel }>()
);
export const searchPatientsSuccess = createAction(
  "[Common] Search Patients Success",
  props<{ response: ISearchPatientResponseModel[] }>()
);
export const searchPatientsFailure = createAction(
  "[Common] Search Patients Failure",
  props<{ error: any }>()
);

export const searchPatientProfiles = createAction(
  "[Patient Search] Search",
  props<{ payload: PatientSearchRequest }>()
);
export const searchPatientProfilesSuccess = createAction(
  "[Patient Search] Success",
  props<{ response: PatientProfileResult[] }>()
);
export const searchPatientProfilesFailure = createAction(
  "[Patient Search] Failure",
  props<{ error: string }>()
);

export const searchPatientAccount = createAction(
  "[Patient Account Search] Search",
  props<{ payload: IPatientAccountSearchRequestModel }>()
);

export const searchPatientAccountSuccess = createAction(
  "[Patient Account Search] Search Success",
  props<{ response: IPatientAccountSearchResponseModel[] }>()
);

export const searchPatientAccountFailure = createAction(
  "[Patient Account Search] Search Failure",
  props<{ error: string }>()
);

export const clearPatientAccountSearch = createAction("[Patient Account Search] Clear");

export const clearPatientSearch = createAction("[Common] Clear Patient Search");

export const openPatientSwitchDialog = createAction("[Common] Open Patient Switch Dialog");

export const patientSelectedFromSearch = createAction(
  "[Common] Patient Selected From Search",
  props<{ patient: ISearchPatientResponseModel }>()
);

export const redirectToOtpVerificationPage = createAction(
  "[Common] Redirect To Otp Verification Page"
);

export const redirectToBookingInfoPage = createAction(
  "[Common] Redirect To Patient Booking Info Page"
);

export const redirectToPatientRegistration = createAction(
  "[Common] Redirect To Patient Registration"
);
