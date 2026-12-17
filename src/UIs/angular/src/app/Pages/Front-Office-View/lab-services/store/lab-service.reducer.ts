import { createReducer, on } from "@ngrx/store";
import * as LabServiceActions from "./lab-service.actions";
import { LabTest, SpecimenType } from "../model/lab-service.model";

export const LAB_SERVICE_FEATURE_KEY = "labService";

export interface LabServiceState {
  labTests: LabTest[];
  isLoadingLabTests: boolean;
  labTestsError: string | null;
  specimenTypes: SpecimenType[];
  isLoadingSpecimenTypes: boolean;
  specimenTypesError: string | null;
  isSubmitting: boolean;
  /** LAB_ORDER.Order_ID of the last order saved. */
  createdOrderId: number | null;
  error: string | null;
}

export const initialState: LabServiceState = {
  labTests: [],
  isLoadingLabTests: false,
  labTestsError: null,
  specimenTypes: [],
  isLoadingSpecimenTypes: false,
  specimenTypesError: null,
  isSubmitting: false,
  createdOrderId: null,
  error: null,
};

export const labServiceReducer = createReducer(
  initialState,

  on(LabServiceActions.loadLabTests, (state) => ({
    ...state,
    isLoadingLabTests: true,
    labTestsError: null,
  })),
  on(LabServiceActions.loadLabTestsSuccess, (state, { response }) => ({
    ...state,
    labTests: response,
    isLoadingLabTests: false,
  })),
  on(LabServiceActions.loadLabTestsFailure, (state, { error }) => ({
    ...state,
    labTests: [],
    isLoadingLabTests: false,
    labTestsError: error,
  })),

  on(LabServiceActions.loadSpecimenTypes, (state) => ({
    ...state,
    isLoadingSpecimenTypes: true,
    specimenTypesError: null,
  })),
  on(LabServiceActions.loadSpecimenTypesSuccess, (state, { response }) => ({
    ...state,
    specimenTypes: response,
    isLoadingSpecimenTypes: false,
  })),
  on(LabServiceActions.loadSpecimenTypesFailure, (state, { error }) => ({
    ...state,
    specimenTypes: [],
    isLoadingSpecimenTypes: false,
    specimenTypesError: error,
  })),

  on(LabServiceActions.createLabOrder, (state) => ({
    ...state,
    isSubmitting: true,
    createdOrderId: null,
    error: null,
  })),
  on(LabServiceActions.createLabOrderSuccess, (state, { orderId }) => ({
    ...state,
    isSubmitting: false,
    createdOrderId: orderId,
  })),
  on(LabServiceActions.createLabOrderFailure, (state, { error }) => ({
    ...state,
    isSubmitting: false,
    error,
  })),

  on(LabServiceActions.clearLabOrderResult, (state) => ({
    ...state,
    createdOrderId: null,
    error: null,
  })),
  // keep lab tests and specimen types (reference data), wipe the order outcome
  on(LabServiceActions.resetLabService, (state) => ({
    ...initialState,
    labTests: state.labTests,
    specimenTypes: state.specimenTypes,
  }))
);
