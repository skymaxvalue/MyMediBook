import { createFeatureSelector, createSelector } from "@ngrx/store";
import { dashboardFeatureKey, DashboardState } from "./dashboard.reducer";

export const selectDashboardState = createFeatureSelector<DashboardState>(dashboardFeatureKey);

export const selectSummary = createSelector(selectDashboardState, (state) => state.summary);
export const selectSummaryError = createSelector(
  selectDashboardState,
  (state) => state.summaryError
);

export const selectRecentPatients = createSelector(selectDashboardState, (state) => state.recentPatients);
export const selectRecentPatientsError = createSelector(
  selectDashboardState,
  (state) => state.recentPatientsError
);

export const selectTodaysQueue = createSelector(selectDashboardState, (state) => state.todaysQueue);
export const selectTodaysQueueError = createSelector(
  selectDashboardState,
  (state) => state.todaysQueueError
);
