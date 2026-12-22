import { createAction, props } from "@ngrx/store";
import {
  CreateFollowUpVisitRequest,
  CreatedFollowUpVisit,
  FollowUpMedication,
  PreviousVisit,
} from "../model/follow-up-visits.model";

export const loadCurrentMedications = createAction(
  "[Follow-Up Visits] Load Current Medications",
  props<{ profileId: number }>()
);
export const loadCurrentMedicationsSuccess = createAction(
  "[Follow-Up Visits] Load Current Medications Success",
  props<{ medications: FollowUpMedication[] }>()
);
export const loadCurrentMedicationsFailure = createAction(
  "[Follow-Up Visits] Load Current Medications Failure",
  props<{ error: string }>()
);

export const loadPreviousVisit = createAction(
  "[Follow-Up Visits] Load Previous Visit",
  props<{ profileId: number }>()
);
export const loadPreviousVisitSuccess = createAction(
  "[Follow-Up Visits] Load Previous Visit Success",
  props<{ previousVisit: PreviousVisit | null }>()
);
export const loadPreviousVisitFailure = createAction(
  "[Follow-Up Visits] Load Previous Visit Failure",
  props<{ error: string }>()
);

export const createFollowUpVisit = createAction(
  "[Follow-Up Visits] Create Follow-Up Visit",
  props<{ payload: CreateFollowUpVisitRequest }>()
);
export const createFollowUpVisitSuccess = createAction(
  "[Follow-Up Visits] Create Follow-Up Visit Success",
  props<{ response: CreatedFollowUpVisit }>()
);
export const createFollowUpVisitFailure = createAction(
  "[Follow-Up Visits] Create Follow-Up Visit Failure",
  props<{ error: string }>()
);

export const resetFollowUpVisits = createAction("[Follow-Up Visits] Reset");
