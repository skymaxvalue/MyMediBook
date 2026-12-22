import { Injectable } from "@angular/core";
import { Store, select } from "@ngrx/store";
import * as FollowUpVisitsSelectors from "./follow-up-visits.selectors";
import * as FollowUpVisitsActions from "./follow-up-visits.actions";
import { CreateFollowUpVisitRequest } from "../model/follow-up-visits.model";

@Injectable({
  providedIn: "root",
})
export class FollowUpVisitsFacade {
  currentMedications$ = this.store.pipe(select(FollowUpVisitsSelectors.selectCurrentMedications));
  medicationsLoading$ = this.store.pipe(select(FollowUpVisitsSelectors.selectMedicationsLoading));
  medicationsError$ = this.store.pipe(select(FollowUpVisitsSelectors.selectMedicationsError));

  previousVisit$ = this.store.pipe(select(FollowUpVisitsSelectors.selectPreviousVisit));
  previousVisitLoaded$ = this.store.pipe(select(FollowUpVisitsSelectors.selectPreviousVisitLoaded));

  isSubmitting$ = this.store.pipe(select(FollowUpVisitsSelectors.selectIsSubmitting));
  createdFollowUpVisit$ = this.store.pipe(
    select(FollowUpVisitsSelectors.selectCreatedFollowUpVisit)
  );
  error$ = this.store.pipe(select(FollowUpVisitsSelectors.selectFollowUpVisitsError));

  constructor(private store: Store) {}

  loadCurrentMedications(profileId: number) {
    this.store.dispatch(FollowUpVisitsActions.loadCurrentMedications({ profileId }));
  }
  loadPreviousVisit(profileId: number) {
    this.store.dispatch(FollowUpVisitsActions.loadPreviousVisit({ profileId }));
  }
  createFollowUpVisit(payload: CreateFollowUpVisitRequest) {
    this.store.dispatch(FollowUpVisitsActions.createFollowUpVisit({ payload }));
  }
  reset() {
    this.store.dispatch(FollowUpVisitsActions.resetFollowUpVisits());
  }
}
