import { createReducer, on } from "@ngrx/store";
import * as FollowUpVisitsActions from "./follow-up-visits.actions";
import {
  CreatedFollowUpVisit,
  FollowUpMedication,
  PreviousVisit,
} from "../model/follow-up-visits.model";

export const followUpVisitsFeatureKey = "followUpVisits";

export interface FollowUpVisitsState {
  medications: FollowUpMedication[] | null;
  medicationsLoading: boolean;
  medicationsError: string | null;

  previousVisit: PreviousVisit | null;
  previousVisitLoaded: boolean;

  isSubmitting: boolean;
  createdFollowUpVisit: CreatedFollowUpVisit | null;
  error: string | null;
}

export const initialState: FollowUpVisitsState = {
  medications: null,
  medicationsLoading: false,
  medicationsError: null,

  previousVisit: null,
  previousVisitLoaded: false,

  isSubmitting: false,
  createdFollowUpVisit: null,
  error: null,
};

export const followUpVisitsReducer = createReducer(
  initialState,
  on(FollowUpVisitsActions.loadCurrentMedications, (state) => ({
    ...state,
    medications: null,
    medicationsLoading: true,
    medicationsError: null,
  })),
  on(FollowUpVisitsActions.loadCurrentMedicationsSuccess, (state, { medications }) => ({
    ...state,
    medications,
    medicationsLoading: false,
  })),
  on(FollowUpVisitsActions.loadCurrentMedicationsFailure, (state, { error }) => ({
    ...state,
    medicationsLoading: false,
    medicationsError: error,
  })),

  on(FollowUpVisitsActions.loadPreviousVisit, (state) => ({
    ...state,
    previousVisit: null,
    previousVisitLoaded: false,
  })),
  on(FollowUpVisitsActions.loadPreviousVisitSuccess, (state, { previousVisit }) => ({
    ...state,
    previousVisit,
    previousVisitLoaded: true,
  })),
  // The tiles just stay empty when this fails; the visit can still be recorded.
  on(FollowUpVisitsActions.loadPreviousVisitFailure, (state) => ({
    ...state,
    previousVisit: null,
    previousVisitLoaded: true,
  })),

  on(FollowUpVisitsActions.createFollowUpVisit, (state) => ({
    ...state,
    isSubmitting: true,
    createdFollowUpVisit: null,
    error: null,
  })),
  on(FollowUpVisitsActions.createFollowUpVisitSuccess, (state, { response }) => ({
    ...state,
    isSubmitting: false,
    createdFollowUpVisit: response,
  })),
  on(FollowUpVisitsActions.createFollowUpVisitFailure, (state, { error }) => ({
    ...state,
    isSubmitting: false,
    error,
  })),

  on(FollowUpVisitsActions.resetFollowUpVisits, () => initialState)
);
