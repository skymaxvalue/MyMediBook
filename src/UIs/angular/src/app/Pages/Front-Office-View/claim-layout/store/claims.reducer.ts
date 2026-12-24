import { createReducer, on } from "@ngrx/store";
import * as ClaimsActions from "./claims.actions";
import { Claim, ClaimableVisit } from "src/app/core/Models/claims/claims.interface";

export const claimsFeatureKey = "claims";

export interface ClaimsState {
  /** Null until the claims have loaded. */
  claims: Claim[] | null;
  error: string | null;

  /** Null until the visits have loaded. */
  visits: ClaimableVisit[] | null;
  visitsError: string | null;
  isCreating: boolean;
  /** Claim number of the claim just created. */
  createdClaimId: string | null;
  createError: string | null;
}

export const initialState: ClaimsState = {
  claims: null,
  error: null,

  visits: null,
  visitsError: null,
  isCreating: false,
  createdClaimId: null,
  createError: null,
};

export const claimsReducer = createReducer(
  initialState,
  on(ClaimsActions.loadClaims, (state) => ({ ...state, claims: null, error: null })),
  on(ClaimsActions.loadClaimsSuccess, (state, { claims }) => ({ ...state, claims })),
  on(ClaimsActions.loadClaimsFailure, (state, { error }) => ({ ...state, error })),

  on(ClaimsActions.loadClaimableVisits, (state) => ({
    ...state,
    visits: null,
    visitsError: null,
  })),
  on(ClaimsActions.loadClaimableVisitsSuccess, (state, { visits }) => ({ ...state, visits })),
  on(ClaimsActions.loadClaimableVisitsFailure, (state, { error }) => ({
    ...state,
    visitsError: error,
  })),

  on(ClaimsActions.createClaim, (state) => ({ ...state, isCreating: true, createError: null })),
  // The loaded list doesn't have the new claim, so Claim Details must load it again.
  on(ClaimsActions.createClaimSuccess, (state, { claimId }) => ({
    ...state,
    isCreating: false,
    createdClaimId: claimId,
    claims: null,
  })),
  on(ClaimsActions.createClaimFailure, (state, { error }) => ({
    ...state,
    isCreating: false,
    createError: error,
  })),

  on(ClaimsActions.resetNewClaim, (state) => ({
    ...state,
    isCreating: false,
    createdClaimId: null,
    createError: null,
  }))
);
