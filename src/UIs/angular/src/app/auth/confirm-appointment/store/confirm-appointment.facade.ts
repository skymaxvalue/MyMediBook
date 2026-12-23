import { Injectable } from "@angular/core";
import { Store, select } from "@ngrx/store";
import * as ConfirmAppointmentSelectors from "./confirm-appointment.selectors";
import * as ConfirmAppointmentActions from "./confirm-appointment.actions";

@Injectable({
  providedIn: "root",
})
export class ConfirmAppointmentFacade {
  status$ = this.store.pipe(select(ConfirmAppointmentSelectors.selectConfirmAppointmentStatus));
  confirmedAppointment$ = this.store.pipe(
    select(ConfirmAppointmentSelectors.selectConfirmedAppointment)
  );
  error$ = this.store.pipe(select(ConfirmAppointmentSelectors.selectConfirmAppointmentError));

  constructor(private store: Store) {}

  confirmAppointment(token: string) {
    this.store.dispatch(ConfirmAppointmentActions.confirmAppointment({ token }));
  }
  /** A link with no token never reaches the API. */
  failWithoutToken(error: string) {
    this.store.dispatch(ConfirmAppointmentActions.confirmAppointmentFailure({ error }));
  }
  reset() {
    this.store.dispatch(ConfirmAppointmentActions.resetConfirmAppointment());
  }
}
