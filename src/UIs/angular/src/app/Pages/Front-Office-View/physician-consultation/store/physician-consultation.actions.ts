import { createAction, props } from "@ngrx/store";
import {
  CreateConsultationRequest,
  CreatedConsultation,
} from "../model/physician-consultation.model";

// ---------- Create Consultation ----------
export const createConsultation = createAction(
  "[Physician Consultation] Create Consultation",
  props<{ payload: CreateConsultationRequest }>()
);
export const createConsultationSuccess = createAction(
  "[Physician Consultation] Create Consultation Success",
  props<{ response: CreatedConsultation }>()
);
export const createConsultationFailure = createAction(
  "[Physician Consultation] Create Consultation Failure",
  props<{ error: string }>()
);

// ---------- Reset ----------
export const clearConsultationResult = createAction(
  "[Physician Consultation] Clear Consultation Result"
);
export const resetConsultation = createAction("[Physician Consultation] Reset");
