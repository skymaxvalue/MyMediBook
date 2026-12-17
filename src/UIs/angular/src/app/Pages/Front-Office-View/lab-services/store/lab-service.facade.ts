import { Injectable } from "@angular/core";
import { Store, select } from "@ngrx/store";
import * as LabServiceSelectors from "./lab-service.selectors";
import * as LabServiceActions from "./lab-service.actions";
import { CreateLabOrderRequest } from "../model/lab-service.model";

@Injectable({
  providedIn: "root",
})
export class LabServiceFacade {
  labTests$ = this.store.pipe(select(LabServiceSelectors.selectLabTests));
  isLoadingLabTests$ = this.store.pipe(select(LabServiceSelectors.selectIsLoadingLabTests));
  labTestsError$ = this.store.pipe(select(LabServiceSelectors.selectLabTestsError));
  specimenTypes$ = this.store.pipe(select(LabServiceSelectors.selectSpecimenTypes));
  isLoadingSpecimenTypes$ = this.store.pipe(select(LabServiceSelectors.selectIsLoadingSpecimenTypes));
  specimenTypesError$ = this.store.pipe(select(LabServiceSelectors.selectSpecimenTypesError));
  isSubmitting$ = this.store.pipe(select(LabServiceSelectors.selectIsSubmitting));
  createdOrderId$ = this.store.pipe(select(LabServiceSelectors.selectCreatedOrderId));
  error$ = this.store.pipe(select(LabServiceSelectors.selectLabServiceError));

  constructor(private store: Store) {}

  loadLabTests() {
    this.store.dispatch(LabServiceActions.loadLabTests());
  }
  loadSpecimenTypes() {
    this.store.dispatch(LabServiceActions.loadSpecimenTypes());
  }
  createLabOrder(payload: CreateLabOrderRequest) {
    this.store.dispatch(LabServiceActions.createLabOrder({ payload }));
  }
  clearLabOrderResult() {
    this.store.dispatch(LabServiceActions.clearLabOrderResult());
  }
  reset() {
    this.store.dispatch(LabServiceActions.resetLabService());
  }
}
