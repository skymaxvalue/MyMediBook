import { inject, Injectable } from "@angular/core";
import { Observable, catchError, delay, forkJoin, map, of, throwError } from "rxjs";
import {
  DraftResult,
  Medication,
  PatientDetails,
  RefillClinicalProfile,
  RefillMedicationResponse,
  PatientSearchCriteria,
  Pharmacy,
  Physician,
  RefillRequestPayload,
  RefillResult,
  SaveRefillResponse,
} from "../model/prescription-refill.model";
import { SUCCESS_TOAST } from "src/app/logging/http-context-tokens";
import { ISearchPatientRequestModel, ISearchPatientResponseModel } from "src/app/core/Models/common/search-patient.model";
import {
  DoctorEndPoints,
  PatientApiEndPoint,
  PrescriptionRefillEndPoints,
} from "src/app/utils/API/ApiEndPoints";
import { HttpClient, HttpContext, HttpParams } from "@angular/common/http";
import { environment } from "src/environments/environment";

/**
 * Save-draft is still mock (there is no draft endpoint yet).
 */

/** Row of Doctor/GetDoctorSpecialityList (one per doctor and speciality). */
interface DoctorSpecialityRow {
  associateId: number;
  doctorName: string | null;
  departmentName: string | null;
  specialityName: string | null;
}

const digits = (v: string) => v.replace(/\D/g, "");

/** API row -> the page's Medication (null text fields become ""). */
const toMedication = (r: RefillMedicationResponse): Medication => ({
  id: r.id,
  name: r.name ?? "",
  drugClass: r.drugClass ?? "",
  strength: r.strength ?? "",
  form: r.form ?? "",
  directions: r.directions ?? "",
  lastFilled: r.lastFilled ?? "",
  refillsRemaining: r.refillsRemaining ?? 0,
  status: r.status === "Active" ? "Active" : "Inactive",
  pharmacy: r.pharmacy ?? "",
  prescriptionId: r.prescriptionId,
  prescribedOn: r.prescribedOn ?? "",
  endDate: r.endDate ?? "",
  statusDetail: r.statusDetail ?? "",
  prescriberName: r.prescriberName ?? "",
});

@Injectable({ providedIn: "root" })
export class PrescriptionRefillApiService {
  private http = inject(HttpClient);
  private apiUrl = environment.OpenIdConnect.apiUrl;

  // searchPatients(payload: ISearchPatientRequestModel): Observable<any> {
  //   const url = `${this.apiUrl}${PatientApiEndPoint.SEARCH_PATIENT_REQUEST}`;

  //   console.log('Patient Search API URL:', url);
  //   console.log('Patient Search API Payload:', payload);
  //   return this.http
  //     .post<any>(`${this.apiUrl}${PatientApiEndPoint.SEARCH_PATIENT_REQUEST}`, payload)
  //     .pipe(
  //       map((resp) => {
  //         return resp.data;
  //       })
  //     );
  // }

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
  // searchPatients(c: PatientSearchCriteria): Observable<Patient[]> {
  //   const last = c.lastName.trim().toLowerCase();
  //   const mobile = digits(c.mobile);
  //   const matches = PATIENTS.filter((p) => {
  //     const byName = !last || p.lastName.toLowerCase().includes(last);
  //     const byMobile = !mobile || digits(p.mobile).includes(mobile);
  //     const byDob = !c.dob || p.dob === c.dob;
  //     // "OR" semantics between last name and mobile; DOB narrows either.
  //     const identity = last && mobile ? byName || byMobile : byName && byMobile;
  //     return identity && byDob;
  //   });
  //   return of(matches).pipe(delay(350));
  // }

  /**
   * Medications (active and inactive, for the history popup) and the clinical
   * profile for a patient profile, loaded together.
   */
  getPatientDetails(profileId: string): Observable<PatientDetails> {
    const id = Number(profileId);
    if (!id) return throwError(() => new Error("Patient profile is required"));

    return forkJoin({
      medications: this.getMedications(id),
      // The clinical panel is optional: a failure here must not hide the medications.
      clinical: this.getClinicalProfile(id).pipe(catchError(() => of(null))),
    });
  }

  getMedications(profileId: number): Observable<Medication[]> {
    return this.http
      .post<{ data: RefillMedicationResponse[] }>(
        `${this.apiUrl}${PrescriptionRefillEndPoints.GET_REFILL_MEDICATIONS}`,
        { profileId, includeInactive: true }
      )
      .pipe(map((res) => (res?.data ?? []).map(toMedication)));
  }

  getClinicalProfile(profileId: number): Observable<RefillClinicalProfile | null> {
    return this.http
      .get<{ data: RefillClinicalProfile | null }>(
        `${this.apiUrl}${PrescriptionRefillEndPoints.GET_REFILL_PATIENT_PROFILE}${profileId}`
      )
      .pipe(
        map((res) =>
          res?.data
            ? {
                ...res.data,
                diagnoses: res.data.diagnoses ?? [],
                monitoring: res.data.monitoring ?? [],
              }
            : null
        )
      );
  }

  /**
   * Pharmacies for the active hospital. With a profileId, the patient's
   * preferred pharmacy comes back with isPreferred = true.
   */
  getPharmacies(profileId?: number | null): Observable<Pharmacy[]> {
    let params = new HttpParams();
    if (profileId) params = params.set("profileId", profileId);

    return this.http
      .get<{ data: Pharmacy[] }>(
        `${this.apiUrl}${PrescriptionRefillEndPoints.GET_REFILL_PHARMACIES}`,
        { params }
      )
      .pipe(map((res) => res?.data ?? []));
  }

  /**
   * Doctors of the active hospital. The id is the AssociateId, which
   * SaveRefillRequest expects as PhysicianId. The API returns one row per
   * doctor and speciality (and specialities with no doctor as associateId 0),
   * so keep one entry per doctor. It has no phone number.
   */
  getPhysicians(): Observable<Physician[]> {
    return this.http
      .get<{ data: DoctorSpecialityRow[] }>(
        `${this.apiUrl}${DoctorEndPoints.GET_ALL_SPECIALITYLIST}`
      )
      .pipe(
        map((res) => {
          const byId = new Map<number, Physician>();
          for (const row of res?.data ?? []) {
            if (!row?.associateId || !row.doctorName || byId.has(row.associateId)) continue;
            byId.set(row.associateId, {
              id: String(row.associateId),
              name: row.doctorName,
              department: row.departmentName || row.specialityName || "",
              phone: "",
            });
          }
          return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
        })
      );
  }

  /**
   * Creates the refill request. The API answers 400 with the reason
   * (e.g. a refill already pending) when it rejects it; the global
   * interceptor shows that as an error toast. No success toast here:
   * the page shows its own confirmation.
   */
  submitRefill(p: RefillRequestPayload): Observable<RefillResult> {
    return this.http
      .post<{ data: SaveRefillResponse }>(
        `${this.apiUrl}${PrescriptionRefillEndPoints.SAVE_REFILL_REQUEST}`,
        p,
        { context: new HttpContext().set(SUCCESS_TOAST, "never") }
      )
      .pipe(
        map((res) => {
          const d = res?.data;
          if (!d || d.isSuccess !== 1) {
            throw new Error(d?.responseMessage || "Could not submit the refill request.");
          }
          return {
            id: d.requestNo ?? String(d.refillRequestId ?? ""),
            status: d.requestStatus ?? "Pending Review",
            patientName: d.patientName ?? "",
            medications: (d.medications ?? "")
              .split(",")
              .map((m) => m.trim())
              .filter(Boolean),
            pharmacy: d.pharmacy ?? "",
          };
        })
      );
  }

  /** There is no draft endpoint yet; drafts are kept in the browser by the page. */
  saveDraft(_p: Partial<RefillRequestPayload>): Observable<DraftResult> {
    return of({ id: `DR-${Date.now().toString().slice(-6)}`, status: "Draft" }).pipe(delay(300));
  }
}
