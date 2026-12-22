import { Injectable } from "@angular/core";
import { Store, select } from "@ngrx/store";
import * as PhysicianConsultationSelectors from "./physician-consultation.selectors";
import * as PhysicianConsultationActions from "./physician-consultation.actions";
import { CreateConsultationRequest } from "../model/physician-consultation.model";

@Injectable({
  providedIn: "root",
})
export class PhysicianConsultationFacade {
  isSubmitting$ = this.store.pipe(select(PhysicianConsultationSelectors.selectIsSubmitting));
  createdConsultation$ = this.store.pipe(
    select(PhysicianConsultationSelectors.selectCreatedConsultation)
  );
  error$ = this.store.pipe(select(PhysicianConsultationSelectors.selectPhysicianConsultationError));

  constructor(private store: Store) {}

  createConsultation(payload: CreateConsultationRequest) {
    this.store.dispatch(PhysicianConsultationActions.createConsultation({ payload }));
  }
  clearConsultationResult() {
    this.store.dispatch(PhysicianConsultationActions.clearConsultationResult());
  }
  reset() {
    this.store.dispatch(PhysicianConsultationActions.resetConsultation());
  }
}
