import { Injectable } from "@angular/core";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { catchError, map, of, switchMap } from "rxjs";
import * as DashboardActions from "./dashboard.actions";
import { DashboardApiService } from "../service/dashboard.api.service";

/** The API's reason when there is one, else the fallback. */
const errorMessage = (error: any, fallback: string): string =>
  error?.error?.data?.responseMessage || error?.error?.statusMessage || fallback;

@Injectable()
export class DashboardEffects {
  constructor(
    private actions$: Actions,
    private dashboardApi: DashboardApiService
  ) {}

  loadSummary$ = createEffect(() =>
    this.actions$.pipe(
      ofType(DashboardActions.loadSummary),
      switchMap(({ range }) =>
        this.dashboardApi.getSummary(range).pipe(
          map((summary) => DashboardActions.loadSummarySuccess({ summary })),
          catchError((error) =>
            of(
              DashboardActions.loadSummaryFailure({
                error: errorMessage(error, "Could not load today's counts."),
              })
            )
          )
        )
      )
    )
  );

  loadRecentPatients$ = createEffect(() =>
    this.actions$.pipe(
      ofType(DashboardActions.loadRecentPatients),
      switchMap(({ range }) =>
        this.dashboardApi.getRecentPatients(range).pipe(
          map((recentPatients) => DashboardActions.loadRecentPatientsSuccess({ recentPatients })),
          catchError((error) =>
            of(
              DashboardActions.loadRecentPatientsFailure({
                error: errorMessage(error, "Could not load recent patients."),
              })
            )
          )
        )
      )
    )
  );

  loadTodaysQueue$ = createEffect(() =>
    this.actions$.pipe(
      ofType(DashboardActions.loadTodaysQueue),
      switchMap(({ range }) =>
        this.dashboardApi.getTodaysQueue(range).pipe(
          map((todaysQueue) => DashboardActions.loadTodaysQueueSuccess({ todaysQueue })),
          catchError((error) =>
            of(
              DashboardActions.loadTodaysQueueFailure({
                error: errorMessage(error, "Could not load today's queue."),
              })
            )
          )
        )
      )
    )
  );
}
