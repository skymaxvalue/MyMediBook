import { Injectable } from "@angular/core";
import * as PhysicianConsultationActions from "./physician-consultation.actions";
import { catchError, exhaustMap, map, of } from "rxjs";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { PhysicianConsultationApiService } from "../service/physician-consultation.api.service";

/** The API's reason (e.g. "Chief Complaint Is Required") when there is one, else the fallback. */
const errorMessage = (error: any, fallback: string): string =>
  error?.error?.data?.responseMessage || error?.error?.statusMessage || fallback;

@Injectable()
export class PhysicianConsultationEffects {
  constructor(
    private actions$: Actions,
    private physicianConsultationApi: PhysicianConsultationApiService
  ) {}

  // exhaustMap: a double-click on Complete Consultation must not book twice.
  createConsultation$ = createEffect(() =>
    this.actions$.pipe(
      ofType(PhysicianConsultationActions.createConsultation),
      exhaustMap((action) =>
        this.physicianConsultationApi.createConsultation(action.payload).pipe(
          map((response) => PhysicianConsultationActions.createConsultationSuccess({ response })),
          catchError((error) =>
            of(
              PhysicianConsultationActions.createConsultationFailure({
                error: errorMessage(error, "Could not save the consultation. Please try again."),
              })
            )
          )
        )
      )
    )
  );
}
