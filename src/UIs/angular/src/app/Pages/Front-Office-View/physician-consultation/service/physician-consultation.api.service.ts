import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, map } from "rxjs";

import { environment } from "src/environments/environment";
import { PhysicianConsultationEndPoints } from "src/app/utils/API/ApiEndPoints";
import {
  CreateConsultationRequest,
  CreateConsultationResponse,
  CreatedConsultation,
} from "../model/physician-consultation.model";

@Injectable({ providedIn: "root" })
export class PhysicianConsultationApiService {
  private http = inject(HttpClient);
  private apiUrl = environment.OpenIdConnect.apiUrl;

  /** Saves the consultation (and its appointment) and returns the new ids. */
  createConsultation(payload: CreateConsultationRequest): Observable<CreatedConsultation> {
    return this.http
      .post<{ data: CreateConsultationResponse }>(
        `${this.apiUrl}${PhysicianConsultationEndPoints.CREATE_PHYSICIAN_CONSULTATION}`,
        payload
      )
      .pipe(
        map((res) => ({
          consultationId: res?.data?.consultationId ?? null,
          consultationRefNo: res?.data?.consultationRefNo ?? null,
          appointmentId: res?.data?.appointmentId ?? null,
        }))
      );
  }
}
