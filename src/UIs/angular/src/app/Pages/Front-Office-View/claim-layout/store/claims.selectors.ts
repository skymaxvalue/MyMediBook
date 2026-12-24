import { createFeatureSelector, createSelector } from "@ngrx/store";
import { claimsFeatureKey, ClaimsState } from "./claims.reducer";

export const selectClaimsState = createFeatureSelector<ClaimsState>(claimsFeatureKey);

export const selectClaims = createSelector(selectClaimsState, (state) => state.claims);
export const selectClaimsError = createSelector(selectClaimsState, (state) => state.error);

export const selectClaimableVisits = createSelector(selectClaimsState, (state) => state.visits);
export const selectVisitsError = createSelector(selectClaimsState, (state) => state.visitsError);
export const selectIsCreating = createSelector(selectClaimsState, (state) => state.isCreating);
export const selectCreatedClaimId = createSelector(
  selectClaimsState,
  (state) => state.createdClaimId
);
export const selectCreateError = createSelector(selectClaimsState, (state) => state.createError);
