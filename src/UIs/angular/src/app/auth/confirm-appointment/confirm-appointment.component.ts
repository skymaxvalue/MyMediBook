import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject } from "@angular/core";
import { AsyncPipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";

import { ConfirmAppointmentFacade } from "./store/confirm-appointment.facade";

/**
 * Opened from the "Confirm My Appointment" button in the booking email:
 * /confirm-appointment?token=<jwt>. Public: the patient is not signed in.
 */
@Component({
  selector: "app-confirm-appointment",
  standalone: true,
  imports: [AsyncPipe, RouterLink],
  templateUrl: "./confirm-appointment.component.html",
  styleUrl: "./confirm-appointment.component.css",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmAppointmentComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly facade = inject(ConfirmAppointmentFacade);

  status$ = this.facade.status$;
  confirmedAppointment$ = this.facade.confirmedAppointment$;
  error$ = this.facade.error$;

  ngOnInit(): void {
    this.facade.reset();

    const token = this.route.snapshot.queryParamMap.get("token");
    if (token) {
      this.facade.confirmAppointment(token);
    } else {
      this.facade.failWithoutToken("This confirmation link is incomplete.");
    }
  }

  ngOnDestroy(): void {
    this.facade.reset();
  }
}
