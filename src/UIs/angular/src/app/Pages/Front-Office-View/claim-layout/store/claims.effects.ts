import { Injectable } from "@angular/core";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { catchError, exhaustMap, map, of, switchMap } from "rxjs";
import * as ClaimsActions from "./claims.actions";
import { ClaimsApiService } from "../service/claims.api.service";

@Injectable()
export class ClaimsEffects {
  constructor(
    private actions$: Actions,
    private claimsApi: ClaimsApiService
  ) {}

  loadClaims$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ClaimsActions.loadClaims),
      switchMap(() =>
        this.claimsApi.getClaims().pipe(
          map((claims) => ClaimsActions.loadClaimsSuccess({ claims })),
          catchError((error) =>
            of(
              ClaimsActions.loadClaimsFailure({
                error: error?.error?.statusMessage || "Claims could not be loaded.",
              })
            )
          )
        )
      )
    )
  );

  loadClaimableVisits$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ClaimsActions.loadClaimableVisits),
      switchMap(() =>
        this.claimsApi.getClaimableVisits().pipe(
          map((visits) => ClaimsActions.loadClaimableVisitsSuccess({ visits })),
          catchError((error) =>
            of(
              ClaimsActions.loadClaimableVisitsFailure({
                error: error?.error?.statusMessage || "Patient visits could not be loaded.",
              })
            )
          )
        )
      )
    )
  );

  // exhaustMap: a double-click on Submit must not save twice.
  createClaim$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ClaimsActions.createClaim),
      exhaustMap(({ payload }) =>
        this.claimsApi.createClaim(payload).pipe(
          map((claimId) => ClaimsActions.createClaimSuccess({ claimId })),
          catchError((error) =>
            of(
              ClaimsActions.createClaimFailure({
                error: error?.error?.statusMessage || "The claim could not be created.",
              })
            )
          )
        )
      )
    )
  );
}
