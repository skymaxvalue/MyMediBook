import { createAction, props } from "@ngrx/store";
import {
  Claim,
  ClaimableVisit,
  CreateClaimRequest,
} from "src/app/core/Models/claims/claims.interface";

export const loadClaims = createAction("[Claims] Load Claims");
export const loadClaimsSuccess = createAction(
  "[Claims] Load Claims Success",
  props<{ claims: Claim[] }>()
);
export const loadClaimsFailure = createAction(
  "[Claims] Load Claims Failure",
  props<{ error: string }>()
);

export const loadClaimableVisits = createAction("[Claims] Load Claimable Visits");
export const loadClaimableVisitsSuccess = createAction(
  "[Claims] Load Claimable Visits Success",
  props<{ visits: ClaimableVisit[] }>()
);
export const loadClaimableVisitsFailure = createAction(
  "[Claims] Load Claimable Visits Failure",
  props<{ error: string }>()
);

export const createClaim = createAction(
  "[Claims] Create Claim",
  props<{ payload: CreateClaimRequest }>()
);
export const createClaimSuccess = createAction(
  "[Claims] Create Claim Success",
  props<{ claimId: string }>()
);
export const createClaimFailure = createAction(
  "[Claims] Create Claim Failure",
  props<{ error: string }>()
);

/** Clears the New Claim form's state when it opens. */
export const resetNewClaim = createAction("[Claims] Reset New Claim");
