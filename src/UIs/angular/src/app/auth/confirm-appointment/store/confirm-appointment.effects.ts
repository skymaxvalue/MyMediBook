import { Injectable } from "@angular/core";
import * as ConfirmAppointmentActions from "./confirm-appointment.actions";
import { catchError, exhaustMap, map, of } from "rxjs";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { ConfirmAppointmentApiService } from "../service/confirm-appointment.api.service";

/** The API's reason (e.g. "Invalid or Expired Confirmation Link.") when there is one, else the fallback. */
const errorMessage = (error: any, fallback: string): string =>
  error?.error?.data?.responseMessage || error?.error?.statusMessage || fallback;

@Injectable()
export class ConfirmAppointmentEffects {
  constructor(
    private actions$: Actions,
    private confirmAppointmentApi: ConfirmAppointmentApiService
  ) {}

  // exhaustMap: a second dispatch while one is in flight must not confirm twice.
  confirmAppointment$ = createEffect(() =>
    this.actions$.pipe(
      ofType(ConfirmAppointmentActions.confirmAppointment),
      exhaustMap((action) =>
        this.confirmAppointmentApi.confirmAppointment(action.token).pipe(
          map((response) => ConfirmAppointmentActions.confirmAppointmentSuccess({ response })),
          catchError((error) =>
            of(
              ConfirmAppointmentActions.confirmAppointmentFailure({
                error: errorMessage(
                  error,
                  "We could not confirm your appointment. Please try again later."
                ),
              })
            )
          )
        )
      )
    )
  );
}
