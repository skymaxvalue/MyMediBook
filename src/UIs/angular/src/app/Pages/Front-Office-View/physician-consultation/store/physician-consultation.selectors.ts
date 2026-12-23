import { createFeatureSelector, createSelector } from "@ngrx/store";
import {
  PHYSICIAN_CONSULTATION_FEATURE_KEY,
  PhysicianConsultationState,
} from "./physician-consultation.reducer";

export const selectPhysicianConsultationState = createFeatureSelector<PhysicianConsultationState>(
  PHYSICIAN_CONSULTATION_FEATURE_KEY
);

export const selectIsSubmitting = createSelector(
  selectPhysicianConsultationState,
  (state) => state.isSubmitting
);
export const selectCreatedConsultation = createSelector(
  selectPhysicianConsultationState,
  (state) => state.createdConsultation
);
export const selectPhysicianConsultationError = createSelector(
  selectPhysicianConsultationState,
  (state) => state.error
);
