import { Injectable } from "@angular/core";
import { Store, select } from "@ngrx/store";
import * as DashboardActions from "./dashboard.actions";
import * as DashboardSelectors from "./dashboard.selectors";
import { DashboardDateRange } from "../model/dashboard.model";

@Injectable({
  providedIn: "root",
})
export class DashboardFacade {
  summary$ = this.store.pipe(select(DashboardSelectors.selectSummary));
  summaryError$ = this.store.pipe(select(DashboardSelectors.selectSummaryError));
  recentPatients$ = this.store.pipe(select(DashboardSelectors.selectRecentPatients));
  recentPatientsError$ = this.store.pipe(select(DashboardSelectors.selectRecentPatientsError));
  todaysQueue$ = this.store.pipe(select(DashboardSelectors.selectTodaysQueue));
  todaysQueueError$ = this.store.pipe(select(DashboardSelectors.selectTodaysQueueError));

  constructor(private store: Store) {}

  loadDashboard(range: DashboardDateRange) {
    this.store.dispatch(DashboardActions.loadSummary({ range }));
    this.store.dispatch(DashboardActions.loadRecentPatients({ range }));
    this.store.dispatch(DashboardActions.loadTodaysQueue({ range }));
  }
}
