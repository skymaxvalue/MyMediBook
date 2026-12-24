import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, map } from "rxjs";

import { environment } from "src/environments/environment";
import { DashboardEndPoints } from "src/app/utils/API/ApiEndPoints";
import {
  DashboardDateRange,
  DashboardSummary,
  QueuePatient,
  RecentPatient,
} from "../model/dashboard.model";

@Injectable({ providedIn: "root" })
export class DashboardApiService {
  private http = inject(HttpClient);
  private apiUrl = environment.OpenIdConnect.apiUrl;

  getSummary(range: DashboardDateRange): Observable<DashboardSummary> {
    return this.http
      .post<{ data: DashboardSummary }>(
        `${this.apiUrl}${DashboardEndPoints.GET_DASHBOARD_SUMMARY}`,
        range
      )
      .pipe(map((res) => res.data));
  }

  getRecentPatients(range: DashboardDateRange): Observable<RecentPatient[]> {
    return this.http
      .post<{ data: RecentPatient[] }>(
        `${this.apiUrl}${DashboardEndPoints.GET_DOCTOR_RECENT_PATIENT_LIST}`,
        range
      )
      .pipe(map((res) => res.data ?? []));
  }

  getTodaysQueue(range: DashboardDateRange): Observable<QueuePatient[]> {
    return this.http
      .post<{ data: QueuePatient[] }>(
        `${this.apiUrl}${DashboardEndPoints.GET_FRONTOFFICE_RECENT_PATIENTS_QUEUE_LIST}`,
        range
      )
      .pipe(map((res) => res.data ?? []));
  }
}
