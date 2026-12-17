import { createFeatureSelector, createSelector } from "@ngrx/store";
import { LAB_SERVICE_FEATURE_KEY, LabServiceState } from "./lab-service.reducer";

export const selectLabServiceState = createFeatureSelector<LabServiceState>(LAB_SERVICE_FEATURE_KEY);

export const selectLabTests = createSelector(selectLabServiceState, (state) => state.labTests);
export const selectIsLoadingLabTests = createSelector(
  selectLabServiceState,
  (state) => state.isLoadingLabTests
);
export const selectLabTestsError = createSelector(
  selectLabServiceState,
  (state) => state.labTestsError
);
export const selectSpecimenTypes = createSelector(
  selectLabServiceState,
  (state) => state.specimenTypes
);
export const selectIsLoadingSpecimenTypes = createSelector(
  selectLabServiceState,
  (state) => state.isLoadingSpecimenTypes
);
export const selectSpecimenTypesError = createSelector(
  selectLabServiceState,
  (state) => state.specimenTypesError
);
export const selectIsSubmitting = createSelector(
  selectLabServiceState,
  (state) => state.isSubmitting
);
export const selectCreatedOrderId = createSelector(
  selectLabServiceState,
  (state) => state.createdOrderId
);
export const selectLabServiceError = createSelector(selectLabServiceState, (state) => state.error);
