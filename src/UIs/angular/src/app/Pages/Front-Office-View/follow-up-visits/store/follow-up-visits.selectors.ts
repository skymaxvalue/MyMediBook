import { createFeatureSelector, createSelector } from "@ngrx/store";
import { followUpVisitsFeatureKey, FollowUpVisitsState } from "./follow-up-visits.reducer";

export const selectFollowUpVisitsState =
  createFeatureSelector<FollowUpVisitsState>(followUpVisitsFeatureKey);

export const selectCurrentMedications = createSelector(
  selectFollowUpVisitsState,
  (state) => state.medications
);
export const selectMedicationsLoading = createSelector(
  selectFollowUpVisitsState,
  (state) => state.medicationsLoading
);
export const selectMedicationsError = createSelector(
  selectFollowUpVisitsState,
  (state) => state.medicationsError
);

export const selectPreviousVisit = createSelector(
  selectFollowUpVisitsState,
  (state) => state.previousVisit
);
export const selectPreviousVisitLoaded = createSelector(
  selectFollowUpVisitsState,
  (state) => state.previousVisitLoaded
);

export const selectIsSubmitting = createSelector(
  selectFollowUpVisitsState,
  (state) => state.isSubmitting
);
export const selectCreatedFollowUpVisit = createSelector(
  selectFollowUpVisitsState,
  (state) => state.createdFollowUpVisit
);
export const selectFollowUpVisitsError = createSelector(
  selectFollowUpVisitsState,
  (state) => state.error
);
