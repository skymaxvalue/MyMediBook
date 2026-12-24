import { createAction, props } from "@ngrx/store";
import {
  DashboardDateRange,
  DashboardSummary,
  QueuePatient,
  RecentPatient,
} from "../model/dashboard.model";

export const loadSummary = createAction(
  "[Front Office Dashboard] Load Summary",
  props<{ range: DashboardDateRange }>()
);
export const loadSummarySuccess = createAction(
  "[Front Office Dashboard] Load Summary Success",
  props<{ summary: DashboardSummary }>()
);
export const loadSummaryFailure = createAction(
  "[Front Office Dashboard] Load Summary Failure",
  props<{ error: string }>()
);

export const loadRecentPatients = createAction(
  "[Front Office Dashboard] Load Recent Patients",
  props<{ range: DashboardDateRange }>()
);
export const loadRecentPatientsSuccess = createAction(
  "[Front Office Dashboard] Load Recent Patients Success",
  props<{ recentPatients: RecentPatient[] }>()
);
export const loadRecentPatientsFailure = createAction(
  "[Front Office Dashboard] Load Recent Patients Failure",
  props<{ error: string }>()
);

export const loadTodaysQueue = createAction(
  "[Front Office Dashboard] Load Today's Queue",
  props<{ range: DashboardDateRange }>()
);
export const loadTodaysQueueSuccess = createAction(
  "[Front Office Dashboard] Load Today's Queue Success",
  props<{ todaysQueue: QueuePatient[] }>()
);
export const loadTodaysQueueFailure = createAction(
  "[Front Office Dashboard] Load Today's Queue Failure",
  props<{ error: string }>()
);
