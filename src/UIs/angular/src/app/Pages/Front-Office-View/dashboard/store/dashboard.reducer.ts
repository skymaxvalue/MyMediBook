import { createReducer, on } from "@ngrx/store";
import * as DashboardActions from "./dashboard.actions";
import { DashboardSummary, QueuePatient, RecentPatient } from "../model/dashboard.model";

export const dashboardFeatureKey = "frontOfficeDashboard";

/** Each section has its own data, so one response never overwrites another. Null = not loaded. */
export interface DashboardState {
  summary: DashboardSummary | null;
  summaryError: string | null;
  recentPatients: RecentPatient[] | null;
  recentPatientsError: string | null;
  todaysQueue: QueuePatient[] | null;
  todaysQueueError: string | null;
}

export const initialState: DashboardState = {
  summary: null,
  summaryError: null,
  recentPatients: null,
  recentPatientsError: null,
  todaysQueue: null,
  todaysQueueError: null,
};

export const dashboardReducer = createReducer(
  initialState,

  on(DashboardActions.loadSummary, (state) => ({
    ...state,
    summary: null,
    summaryError: null,
  })),
  on(DashboardActions.loadSummarySuccess, (state, { summary }) => ({
    ...state,
    summary,
  })),
  on(DashboardActions.loadSummaryFailure, (state, { error }) => ({
    ...state,
    summaryError: error,
  })),

  on(DashboardActions.loadRecentPatients, (state) => ({
    ...state,
    recentPatients: null,
    recentPatientsError: null,
  })),
  on(DashboardActions.loadRecentPatientsSuccess, (state, { recentPatients }) => ({
    ...state,
    recentPatients,
  })),
  on(DashboardActions.loadRecentPatientsFailure, (state, { error }) => ({
    ...state,
    recentPatientsError: error,
  })),

  on(DashboardActions.loadTodaysQueue, (state) => ({
    ...state,
    todaysQueue: null,
    todaysQueueError: null,
  })),
  on(DashboardActions.loadTodaysQueueSuccess, (state, { todaysQueue }) => ({
    ...state,
    todaysQueue,
  })),
  on(DashboardActions.loadTodaysQueueFailure, (state, { error }) => ({
    ...state,
    todaysQueueError: error,
  }))
);
