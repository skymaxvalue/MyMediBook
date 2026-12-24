import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable, map } from "rxjs";

import { environment } from "src/environments/environment";
import { ClaimEndPoints } from "src/app/utils/API/ApiEndPoints";
import {
  Claim,
  ClaimableVisit,
  ClaimListItem,
  ClaimStatus,
  CreateClaimRequest,
} from "src/app/core/Models/claims/claims.interface";

/** The four statuses on the page, from the statuses the claim procedures store. */
export function toClaimStatus(recorded: string | null): ClaimStatus {
  switch ((recorded ?? "").replace(/\s+/g, "").toLowerCase()) {
    case "pending":
    case "submitted":
    case "forwarded":
      return "Pending";
    case "paid":
    case "closed":
      return "Approved";
    case "denied":
      return "Denied";
    // Partially Paid (also stored as "PartiallyPaid"), Pending Secondary, and anything unknown.
    default:
      return "Needs Action";
  }
}

/** The claim number shown on the pages, e.g. CLM-2026-00071. */
export function claimNumber(claimId: number, claimDate: string | null): string {
  return ["CLM", (claimDate ?? "").slice(0, 4), String(claimId).padStart(5, "0")]
    .filter(Boolean)
    .join("-");
}

export function toClaim(row: ClaimListItem): Claim {
  const day = (value: string | null) => value?.slice(0, 10) ?? "";

  return {
    id: claimNumber(row.claimId, row.claimDate ?? row.dateOfService),
    claimId: row.claimId,
    patientName: row.patientName || "Unknown patient",
    patientId: row.patientRefNo ?? "",
    payer: row.insuranceProvider || "Not recorded",
    policyId: row.policyNumber ?? "",
    notes: row.notes ?? "",
    serviceDate: day(row.dateOfService),
    submittedDate: day(row.submittedDate),
    lastUpdatedDate: day(row.lastUpdatedDate),
    amount: row.totalChargeAmount,
    approvedAmount: row.totalAllowedAmount,
    paidAmount: row.totalPaidAmount,
    status: toClaimStatus(row.claimStatus),
    recordedStatus: row.claimStatus ?? "",
  };
}

@Injectable({ providedIn: "root" })
export class ClaimsApiService {
  private http = inject(HttpClient);
  private apiUrl = environment.OpenIdConnect.apiUrl;

  /** Every claim of the signed-in user's hospital. */
  getClaims(): Observable<Claim[]> {
    return this.http
      .get<{ data: ClaimListItem[] }>(`${this.apiUrl}${ClaimEndPoints.GET_CLAIM_LIST}`)
      .pipe(map((res) => (res.data ?? []).map(toClaim)));
  }

  /** Checked-in visits of the hospital that have no claim yet. */
  getClaimableVisits(): Observable<ClaimableVisit[]> {
    return this.http
      .get<{ data: ClaimableVisit[] }>(`${this.apiUrl}${ClaimEndPoints.GET_CLAIMABLE_VISITS}`)
      .pipe(map((res) => res.data ?? []));
  }

  /** Creates a Pending claim and returns its claim number. */
  createClaim(payload: CreateClaimRequest): Observable<string> {
    return this.http
      .post<{ data: { claimId: number; claimDate: string | null } }>(
        `${this.apiUrl}${ClaimEndPoints.CREATE_CLAIM}`,
        payload
      )
      .pipe(map((res) => claimNumber(res.data.claimId, res.data.claimDate)));
  }
}
