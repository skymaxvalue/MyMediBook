import { Injectable } from "@angular/core";
import { Store } from "@ngrx/store";
import * as ClaimsActions from "./claims.actions";
import * as ClaimsSelectors from "./claims.selectors";
import { CreateClaimRequest } from "src/app/core/Models/claims/claims.interface";

@Injectable({
  providedIn: "root",
})
export class ClaimsFacade {
  /** Null until the claims have loaded. */
  claims = this.store.selectSignal(ClaimsSelectors.selectClaims);
  error = this.store.selectSignal(ClaimsSelectors.selectClaimsError);

  /** Null until the visits have loaded. */
  visits = this.store.selectSignal(ClaimsSelectors.selectClaimableVisits);
  visitsError = this.store.selectSignal(ClaimsSelectors.selectVisitsError);
  isCreating = this.store.selectSignal(ClaimsSelectors.selectIsCreating);
  createdClaimId = this.store.selectSignal(ClaimsSelectors.selectCreatedClaimId);
  createError = this.store.selectSignal(ClaimsSelectors.selectCreateError);

  constructor(private store: Store) {}

  loadClaims() {
    this.store.dispatch(ClaimsActions.loadClaims());
  }
  loadClaimableVisits() {
    this.store.dispatch(ClaimsActions.loadClaimableVisits());
  }
  createClaim(payload: CreateClaimRequest) {
    this.store.dispatch(ClaimsActions.createClaim({ payload }));
  }
  resetNewClaim() {
    this.store.dispatch(ClaimsActions.resetNewClaim());
  }
}
