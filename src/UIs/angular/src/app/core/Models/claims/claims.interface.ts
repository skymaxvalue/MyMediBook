
export type ClaimStatus =
    | 'Approved'
    | 'Pending'
    | 'Denied'
    | 'Needs Action';

/** One claim as the pages show it. Dates are "yyyy-MM-dd", or empty when not recorded. */
export interface Claim {
    /** Display number, e.g. CLM-2026-00071. */
    id: string;
    claimId: number;
    patientName: string;
    /** The patient's reference number at this hospital; empty when they have none. */
    patientId: string;
    payer: string;
    policyId: string;
    notes: string;
    serviceDate: string;
    submittedDate: string;
    lastUpdatedDate: string;
    amount: number;
    approvedAmount: number;
    paidAmount: number;
    status: ClaimStatus;
    /** The status stored in the database, e.g. "Partially Paid". */
    recordedStatus: string;
}

/** A row from Claims/GetClaimList. */
export interface ClaimListItem {
    claimId: number;
    appointmentId: number;
    patientName: string | null;
    patientRefNo: string | null;
    insuranceProvider: string | null;
    policyNumber: string | null;
    notes: string | null;
    dateOfService: string | null;
    claimDate: string | null;
    submittedDate: string | null;
    lastUpdatedDate: string | null;
    totalChargeAmount: number;
    totalAllowedAmount: number;
    totalPaidAmount: number;
    claimStatus: string | null;
}

// Dashboard summary
export interface ClaimsSummary {
    total: number;
    pending: number;
    approved: number;
    denied: number;
    needsAction: number;
}

/** A checked-in visit with no claim yet, from Claims/GetClaimableVisits. */
export interface ClaimableVisit {
    appointmentId: number;
    patientId: number;
    profileId: number;
    patientName: string;
    patientRefNo: string | null;
    /** yyyy-MM-dd */
    visitDate: string;
    visitType: string | null;
    doctorName: string | null;
    visitStatus: string | null;
    insuranceProvider: string | null;
    policyNumber: string | null;
}

/** The API takes the hospital from the token and the service date from the visit. */
export interface CreateClaimRequest {
    appointmentId: number;
    patientId: number;
    profileId: number;
    insuranceProvider: string;
    policyNumber: string;
    chargeAmount: number;
    notes: string | null;
}
