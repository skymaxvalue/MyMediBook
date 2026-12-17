import { createAction, props } from "@ngrx/store";
import {
  CreateLabOrderRequest,
  LabTest,
  SpecimenType,
} from "../model/lab-service.model";

// ---------- Lab Tests ----------
export const loadLabTests = createAction("[Lab Service] Load Lab Tests");
export const loadLabTestsSuccess = createAction(
  "[Lab Service] Load Lab Tests Success",
  props<{ response: LabTest[] }>()
);
export const loadLabTestsFailure = createAction(
  "[Lab Service] Load Lab Tests Failure",
  props<{ error: string }>()
);

// ---------- Specimen Types ----------
export const loadSpecimenTypes = createAction("[Lab Service] Load Specimen Types");
export const loadSpecimenTypesSuccess = createAction(
  "[Lab Service] Load Specimen Types Success",
  props<{ response: SpecimenType[] }>()
);
export const loadSpecimenTypesFailure = createAction(
  "[Lab Service] Load Specimen Types Failure",
  props<{ error: string }>()
);

// ---------- Create Lab Order ----------
export const createLabOrder = createAction(
  "[Lab Service] Create Lab Order",
  props<{ payload: CreateLabOrderRequest }>()
);
export const createLabOrderSuccess = createAction(
  "[Lab Service] Create Lab Order Success",
  props<{ orderId: number }>()
);
export const createLabOrderFailure = createAction(
  "[Lab Service] Create Lab Order Failure",
  props<{ error: string }>()
);

// ---------- Reset ----------
export const clearLabOrderResult = createAction("[Lab Service] Clear Lab Order Result");
export const resetLabService = createAction("[Lab Service] Reset");
