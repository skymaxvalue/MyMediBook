import { Injectable, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { map, Observable } from "rxjs";

import { environment } from "../../../../environments/environment";
import { PatientApiEndPoint, PaymentEndPoints } from "../../../utils/API/ApiEndPoints";
import { ISearchPatientRequestModel, ISearchPatientResponseModel } from "../../Models/common/search-patient.model";
import { ISavePaymentRequest, ISavePaymentResponse } from "../../Models/payment/payment.model";

@Injectable({
    providedIn: "root"
})
export class PaymentService {
    private http = inject(HttpClient);
    private apiUrl = environment.OpenIdConnect.apiUrl;

    searchPatients(
        requestData: ISearchPatientRequestModel
    ): Observable<ISearchPatientResponseModel[]> {
        return this.http
            .post<{ data: ISearchPatientResponseModel[] }>(
                `${this.apiUrl}${PatientApiEndPoint.SEARCH_PATIENT_REQUEST}`,
                requestData
            )
            .pipe(
                map((res) => res.data || [])
            );
    }

    getPaymentListByPatientId(
        patientId: string
    ): Observable<any[]> {
        return this.http
            .post<{ data: any[] }>(
                `${this.apiUrl}${PaymentEndPoints.GET_PAYMENT_LIST_BY_PATIENT_ID}`.replace('{patientId}', patientId), {
                patientId: patientId,
                status: null
            }
            )
            .pipe(
                map((res) => res.data || [])
            );
    }

    savePayment(
        payload: ISavePaymentRequest
    ): Observable<ISavePaymentResponse> {
        return this.http
            .post<{ data: ISavePaymentResponse }>(
                `${this.apiUrl}${PaymentEndPoints.SAVE_PAYMENT}`,
                payload
            )
            .pipe(
                map((res) => res.data)
            );
    }
}