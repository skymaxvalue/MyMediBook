import { createReducer, on } from "@ngrx/store";
import * as PhysicianConsultationActions from "./physician-consultation.actions";
import { CreatedConsultation } from "../model/physician-consultation.model";

export const PHYSICIAN_CONSULTATION_FEATURE_KEY = "physicianConsultation";

export interface PhysicianConsultationState {
  isSubmitting: boolean;
  /** Ids and reference number of the last consultation saved. */
  createdConsultation: CreatedConsultation | null;
  error: string | null;
}

export const initialState: PhysicianConsultationState = {
  isSubmitting: false,
  createdConsultation: null,
  error: null,
};

export const physicianConsultationReducer = createReducer(
  initialState,

  on(PhysicianConsultationActions.createConsultation, (state) => ({
    ...state,
    isSubmitting: true,
    createdConsultation: null,
    error: null,
  })),
  on(PhysicianConsultationActions.createConsultationSuccess, (state, { response }) => ({
    ...state,
    isSubmitting: false,
    createdConsultation: response,
  })),
  on(PhysicianConsultationActions.createConsultationFailure, (state, { error }) => ({
    ...state,
    isSubmitting: false,
    error,
  })),

  on(PhysicianConsultationActions.clearConsultationResult, (state) => ({
    ...state,
    createdConsultation: null,
    error: null,
  })),
  on(PhysicianConsultationActions.resetConsultation, () => ({ ...initialState }))
);
