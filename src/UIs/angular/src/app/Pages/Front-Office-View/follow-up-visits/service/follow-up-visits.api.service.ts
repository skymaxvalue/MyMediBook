import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, map } from "rxjs";

import { environment } from "src/environments/environment";
import { FollowUpVisitEndPoints } from "src/app/utils/API/ApiEndPoints";
import { PrescriptionRefillApiService } from "../../prescription-refill/service/prescription-refill.api.service";
import {
  CreateFollowUpVisitRequest,
  CreateFollowUpVisitResponse,
  CreatedFollowUpVisit,
  FollowUpMedication,
  PreviousVisit,
} from "../model/follow-up-visits.model";

@Injectable({ providedIn: "root" })
export class FollowUpVisitsApiService {
  private http = inject(HttpClient);
  private refillApi = inject(PrescriptionRefillApiService);
  private apiUrl = environment.OpenIdConnect.apiUrl;

  /**
   * The patient's active medications, from PrescriptionRefill/GetRefillMedications,
   * shaped as rows of the Current Medications table.
   */
  getCurrentMedications(profileId: number): Observable<FollowUpMedication[]> {
    return this.refillApi.getMedications(profileId).pipe(
      map((list) =>
        list
          .filter((m) => m.status === "Active")
          .map((m) => ({
            name: m.name,
            dose: m.strength,
            frequency: m.directions,
            status: "Continuing",
            note: m.prescriberName ? `Prescribed by ${m.prescriberName}` : "",
          }))
      )
    );
  }

  /** The patient's latest past appointment, or null when they have none. */
  getPreviousVisit(profileId: number): Observable<PreviousVisit | null> {
    return this.http
      .get<{ data: PreviousVisit & { appointmentId: number | null } }>(
        `${this.apiUrl}${FollowUpVisitEndPoints.GET_PREVIOUS_VISIT}${profileId}`
      )
      .pipe(
        map((res) => {
          const d = res?.data;
          if (!d?.appointmentId) return null;
          return {
            appointmentId: d.appointmentId,
            visitDate: d.visitDate ?? null,
            associateId: d.associateId ?? null,
            providerName: d.providerName ?? null,
            appointmentStatus: d.appointmentStatus ?? null,
            reason: d.reason ?? null,
          };
        })
      );
  }

  /** Saves the follow-up visit and returns its id and reference number. */
  createFollowUpVisit(payload: CreateFollowUpVisitRequest): Observable<CreatedFollowUpVisit> {
    return this.http
      .post<{ data: CreateFollowUpVisitResponse }>(
        `${this.apiUrl}${FollowUpVisitEndPoints.CREATE_FOLLOW_UP_VISIT}`,
        payload
      )
      .pipe(
        map((res) => ({
          followUpVisitId: res?.data?.followUpVisitId ?? null,
          followUpRefNo: res?.data?.followUpRefNo ?? null,
        }))
      );
  }
}
