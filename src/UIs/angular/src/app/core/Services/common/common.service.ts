import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { map, Observable } from "rxjs";
import { environment } from "../../../../environments/environment";
import { PatientApiEndPoint } from "../../../utils/API/ApiEndPoints";
import {
  IPatientAccountSearchRequestModel,
  IPatientAccountSearchResponseModel,
  ISearchPatientRequestModel,
} from "../../Models/common/search-patient.model";
import { PatientSearchRequest } from "../../Models/common/search-patient-profiles.model";
@Injectable({ providedIn: "root" })
export class CommonService {
  private http = inject(HttpClient);
  private apiUrl = environment.OpenIdConnect.apiUrl;

  searchPatients(payload: ISearchPatientRequestModel): Observable<any> {
    return this.http
      .post<any>(`${this.apiUrl}${PatientApiEndPoint.SEARCH_PATIENT_REQUEST}`, payload)
      .pipe(
        map((resp) => {
          return resp.data;
        })
      );
  }

  searchPatientProfiles(payload: PatientSearchRequest): Observable<any> {
    return this.http
      .post<any>(`${this.apiUrl}${PatientApiEndPoint.SEARCH_PATIENT_PROFILES_REQUEST}`, payload)
      .pipe(
        map((resp) => {
          return resp.data;
        })
      );
  }

  searchPatientAccount(
    payload: IPatientAccountSearchRequestModel
  ): Observable<IPatientAccountSearchResponseModel[]> {
    return this.http
      .post<any>(`${this.apiUrl}${PatientApiEndPoint.SEARCH_PATIENT_ACCOUNT_REQUEST}`, payload)
      .pipe(
        map((resp) => {
          return resp.data;
        })
      );
  }
}
