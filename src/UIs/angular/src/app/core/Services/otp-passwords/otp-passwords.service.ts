import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { map, Observable } from "rxjs";
import { environment } from "src/environments/environment";
import { AuthEndPoints } from "../../../utils/API/ApiEndPoints";
import { otpRequestModel, otpVerifyModel } from "../../Models/common/otp.model";

@Injectable({
  providedIn: "root",
})
export class OtpPasswordsService {
  private apiUrl = environment.OpenIdConnect.apiUrl;
  constructor(private http: HttpClient) {}
  requestOTP(payload: otpRequestModel) {
    return this.http.post<any>(`${this.apiUrl}${AuthEndPoints.REQUEST_OTP}`, payload).pipe(
      map((resp) => {
        return resp.data;
      })
    );
  }

  verifyOTP(payload: otpVerifyModel) {
    return this.http.post<any>(`${this.apiUrl}${AuthEndPoints.VERIFY_OTP}`, payload).pipe(
      map((resp) => {
        return resp.data;
      })
    );
  }
}
