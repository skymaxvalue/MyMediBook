import { Injectable } from "@angular/core";
import * as LabServiceActions from "./lab-service.actions";
import { catchError, exhaustMap, map, mergeMap, of } from "rxjs";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { LabServiceApiService } from "../service/lab-service.api.service";

/** The API's reason (e.g. from USP_CreateLabOrder) when there is one, else the fallback. */
const errorMessage = (error: any, fallback: string): string =>
  error?.error?.data?.responseMessage || error?.error?.statusMessage || fallback;

@Injectable()
export class LabServiceEffects {
  constructor(
    private actions$: Actions,
    private labServiceApi: LabServiceApiService
  ) {}

  loadLabTests$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LabServiceActions.loadLabTests),
      mergeMap(() =>
        this.labServiceApi.getLabTests().pipe(
          map((response) => LabServiceActions.loadLabTestsSuccess({ response })),
          catchError((error) =>
            of(
              LabServiceActions.loadLabTestsFailure({
                error: errorMessage(error, "Could not load lab tests."),
              })
            )
          )
        )
      )
    )
  );

  loadSpecimenTypes$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LabServiceActions.loadSpecimenTypes),
      mergeMap(() =>
        this.labServiceApi.getSpecimenTypes().pipe(
          map((response) => LabServiceActions.loadSpecimenTypesSuccess({ response })),
          catchError((error) =>
            of(
              LabServiceActions.loadSpecimenTypesFailure({
                error: errorMessage(error, "Could not load specimen types."),
              })
            )
          )
        )
      )
    )
  );

  // exhaustMap: a double-click on Confirm must not create two lab orders.
  createLabOrder$ = createEffect(() =>
    this.actions$.pipe(
      ofType(LabServiceActions.createLabOrder),
      exhaustMap((action) =>
        this.labServiceApi.createLabOrder(action.payload).pipe(
          map((orderId) => LabServiceActions.createLabOrderSuccess({ orderId })),
          catchError((error) =>
            of(
              LabServiceActions.createLabOrderFailure({
                error: errorMessage(error, "Could not submit the lab request. Please try again."),
              })
            )
          )
        )
      )
    )
  );
}
