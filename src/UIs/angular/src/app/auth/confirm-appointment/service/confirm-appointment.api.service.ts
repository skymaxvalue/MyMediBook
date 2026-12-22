import { inject, Injectable } from "@angular/core";
import { HttpClient, HttpParams } from "@angular/common/http";
import { Observable, map } from "rxjs";

import { environment } from "src/environments/environment";
import { ConfirmAppointmentEndPoints } from "src/app/utils/API/ApiEndPoints";
import {
  ConfirmAppointmentResponse,
  ConfirmedAppointment,
} from "../model/confirm-appointment.model";

@Injectable({ providedIn: "root" })
export class ConfirmAppointmentApiService {
  private http = inject(HttpClient);
  private apiUrl = environment.OpenIdConnect.apiUrl;

  /** Confirms the appointment the email's token names. Anonymous: the patient is not signed in. */
  confirmAppointment(token: string): Observable<ConfirmedAppointment> {
    return this.http
      .get<{ data: ConfirmAppointmentResponse }>(
        `${this.apiUrl}${ConfirmAppointmentEndPoints.CONFIRM_APPOINTMENT_STATUS}`,
        { params: new HttpParams().set("token", token) }
      )
      .pipe(
        map((res) => {
          const message = res?.data?.responseMessage ?? "Your appointment is confirmed.";
          return {
            appointmentId: res?.data?.responseId || null,
            message,
            alreadyConfirmed: /already confirmed/i.test(message),
          };
        })
      );
  }
}
