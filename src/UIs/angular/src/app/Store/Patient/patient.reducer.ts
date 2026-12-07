import { Action, createReducer, on } from "@ngrx/store";
import * as PatientActions from "./patient.action";
import { IPatientRegisterModel } from "../../core/Models/patient/patient.model";

export const PATIENT_FEATURE_KEY = "patient";

export interface PatientState {
  patientDetails: IPatientRegisterModel | null;
  error: any;
  isLoading: boolean;
  myappintments: any[];
  updatedPatient: any;
  patientProfiles: any[];
  patientProfileData: any;
  patientMedicalData: any[];
  searchPatientToCheck: any[];
  patientList: any[];
  hospitalDetailRes: any;
}

export const initialAuthState: PatientState = {
  patientDetails: null,
  error: null,
  isLoading: false,
  myappintments: [],
  updatedPatient: null,
  patientProfiles: [],
  patientProfileData: null,
  patientMedicalData: [],
  searchPatientToCheck: [],
  patientList: [],
  hospitalDetailRes: null,
};

export const reducer = createReducer(
  initialAuthState,

  on(PatientActions.getPatientDetailsById, (state) => ({
    ...state,
    isLoading: true,
  })),

  on(PatientActions.getPatientDetailsByIdSuccess, (state, action) => ({
    ...state,
    isLoading: false,
    patientDetails: action.patient,
  })),

  on(PatientActions.getPatientDetailsByIdFailure, (state, action) => ({
    ...state,
    isLoading: false,
    error: action.error,
  })),

  on(PatientActions.getPetirntProfileListById, (state) => ({
    ...state,
    isLoading: true,
  })),

  on(PatientActions.getPetirntProfileListByIdSuccess, (state, action) => ({
    ...state,
    isLoading: false,
    patientProfiles: action.patientProfile,
  })),

  on(PatientActions.getPetirntProfileListByIdFailure, (state, action) => ({
    ...state,
    isLoading: false,
    error: action.error,
  })),
  on(PatientActions.getProfileDataByProfileId, (state) => ({
    ...state,
    isLoading: true,
  })),

  on(PatientActions.getProfileDataByProfileIdSuccess, (state, action) => ({
    ...state,
    isLoading: false,
    patientProfileData: action.patientProfileData,
  })),

  on(PatientActions.getProfileDataByProfileIdFailure, (state, action) => ({
    ...state,
    isLoading: false,
    error: action.error,
  })),
  on(PatientActions.getAllMecineDetailByPatientID, (state) => ({
    ...state,
    isLoading: true,
  })),

  on(PatientActions.getAllMecineDetailByPatientIDSuccess, (state, action) => ({
    ...state,
    isLoading: false,
    patientMedicalData: action.patientMedicalData,
  })),

  on(PatientActions.getAllMecineDetailByPatientIDFailure, (state, action) => ({
    ...state,
    isLoading: false,
    error: action.error,
  })),
  on(PatientActions.getSearchPatientDetails, (state) => ({
    ...state,
    isLoading: true,
  })),

  on(PatientActions.getSearchPatientDetailsSuccess, (state, action) => ({
    ...state,
    isLoading: false,
    searchPatientToCheck: action.searchList,
  })),

  on(PatientActions.getSearchPatientDetailsFailure, (state, action) => ({
    ...state,
    isLoading: false,
    error: action.error,
  })),

  on(PatientActions.getPatientListForReceptionist, (state) => ({
    ...state,
    isLoading: true,
  })),

  on(PatientActions.getPatientListForReceptionistSuccess, (state, { patientList }) => ({
    ...state,
    isLoading: false,
    patientList: patientList,
  })),

  on(PatientActions.getPatientListForReceptionistFailure, (state, action) => ({
    ...state,
    isLoading: false,
    error: action.error,
  })),

  on(PatientActions.getSwitchSelectedHospital, (state) => ({
    ...state,
    isLoading: true,
  })),

  on(PatientActions.getSwitchSelectedHospitalSuccess, (state, action) => ({
    ...state,
    isLoading: false,
    hospitalDetailRes: action.hospitalDetailRes,
  })),

  on(PatientActions.getSwitchSelectedHospitalFailure, (state, action) => ({
    ...state,
    isLoading: false,
    error: action.error,
  }))
);

export function patientReducer(state: PatientState | undefined, action: Action) {
  return reducer(state, action);
}
