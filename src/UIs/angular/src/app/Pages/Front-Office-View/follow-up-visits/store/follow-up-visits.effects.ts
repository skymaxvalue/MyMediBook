import { Injectable } from "@angular/core";
import * as FollowUpVisitsActions from "./follow-up-visits.actions";
import { catchError, exhaustMap, map, of, switchMap } from "rxjs";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { FollowUpVisitsApiService } from "../service/follow-up-visits.api.service";

/** The API's reason (e.g. "Reason For Next Visit Is Required") when there is one, else the fallback. */
const errorMessage = (error: any, fallback: string): string =>
  error?.error?.data?.responseMessage || error?.error?.statusMessage || fallback;

@Injectable()
export class FollowUpVisitsEffects {
  constructor(
    private actions$: Actions,
    private followUpVisitsApi: FollowUpVisitsApiService
  ) {}

  // switchMap: picking another patient drops the previous patient's request.
  loadCurrentMedications$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FollowUpVisitsActions.loadCurrentMedications),
      switchMap((action) =>
        this.followUpVisitsApi.getCurrentMedications(action.profileId).pipe(
          map((medications) =>
            FollowUpVisitsActions.loadCurrentMedicationsSuccess({ medications })
          ),
          catchError((error) =>
            of(
              FollowUpVisitsActions.loadCurrentMedicationsFailure({
                error: errorMessage(error, "Could not load the patient's medications."),
              })
            )
          )
        )
      )
    )
  );

  loadPreviousVisit$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FollowUpVisitsActions.loadPreviousVisit),
      switchMap((action) =>
        this.followUpVisitsApi.getPreviousVisit(action.profileId).pipe(
          map((previousVisit) => FollowUpVisitsActions.loadPreviousVisitSuccess({ previousVisit })),
          catchError((error) =>
            of(
              FollowUpVisitsActions.loadPreviousVisitFailure({
                error: errorMessage(error, "Could not load the previous visit."),
              })
            )
          )
        )
      )
    )
  );

  // exhaustMap: a double-click on Submit must not save twice.
  createFollowUpVisit$ = createEffect(() =>
    this.actions$.pipe(
      ofType(FollowUpVisitsActions.createFollowUpVisit),
      exhaustMap((action) =>
        this.followUpVisitsApi.createFollowUpVisit(action.payload).pipe(
          map((response) => FollowUpVisitsActions.createFollowUpVisitSuccess({ response })),
          catchError((error) =>
            of(
              FollowUpVisitsActions.createFollowUpVisitFailure({
                error: errorMessage(error, "Could not save the follow-up visit. Please try again."),
              })
            )
          )
        )
      )
    )
  );
}
