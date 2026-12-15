export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  dob: string; // yyyy-MM-dd
  gender: "Male" | "Female" | "Other";
  mrn: string;
  mobile: string;
  email: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  postal: string;
}

export interface Medication {
  id: string;
  name: string;
  drugClass: string;
  strength: string;
  form: string;
  directions: string;
  lastFilled: string;
  refillsRemaining: number;
  status: "Active" | "Inactive";
  pharmacy: string;
  // From PrescriptionRefill/GetRefillMedications
  prescriptionId?: number;
  prescribedOn?: string;
  endDate?: string;
  statusDetail?: string;
  prescriberName?: string;
}

/** Data row of PrescriptionRefill/GetRefillMedications. */
export interface RefillMedicationResponse {
  id: string;
  prescriptionId: number;
  name: string | null;
  drugClass: string | null;
  strength: string | null;
  form: string | null;
  directions: string | null;
  lastFilled: string | null;
  prescribedOn: string | null;
  endDate: string | null;
  refillsRemaining: number;
  status: string;
  statusDetail: string | null;
  pharmacy: string | null;
  prescriberDoctorId: number | null;
  prescriberName: string | null;
  isControlled: boolean;
  requiresPriorAuth: boolean;
}

/** Data of PrescriptionRefill/GetRefillPatientProfile/{profileId}. */
export interface RefillClinicalProfile {
  lastVisit: string | null; // yyyy-MM-dd
  physicianId: number | null;
  physicianName: string | null;
  department: string | null;
  physicianPhone: string | null;
  diagnoses: string[];
  monitoring: string[];
}

/** One row of PrescriptionRefill/GetRefillPharmacies. */
export interface Pharmacy {
  pharmacyId: number;
  name: string;
  phone: string | null;
  address: string | null;
  isPreferred: boolean;
}

export interface Physician {
  id: string;
  name: string;
  department: string;
  phone: string;
}

export interface ClinicalInfo {
  lastVisit: string;
  physicianId: string;
  diagnosis: string[];
  monitoring: string[];
}

/** What the page loads for the selected profile. */
export interface PatientDetails {
  medications: Medication[]; // active and inactive
  clinical: RefillClinicalProfile | null;
}

export interface PatientSearchCriteria {
  lastName: string;
  mobile: string | null;
  dob: string;
}

/** Body of PrescriptionRefill/SaveRefillRequest (SaveRefillRequestModel). */
export interface RefillRequestPayload {
  profileId: number;
  physicianId: number; // AssociateId
  physicianPhone: string | null;
  contact: {
    phone: string | null;
    email: string | null;
    address1: string | null;
    address2: string | null;
    city: string | null;
    state: string | null;
    postal: string | null;
  };
  medications: { itemId: number }[]; // PrescriptionItem ids
  pharmacy: {
    pharmacyId: number | null; // null = other pharmacy, typed in
    name: string | null;
    phone: string | null;
    address: string | null;
    isPreferred: boolean;
  };
  reason: string;
  notes: string | null;
  signature: string; // PNG data URL
  signedOn: string; // yyyy-MM-dd
}

/** SaveRefillRequestResponseModel, as the API returns it in `data`. */
export interface SaveRefillResponse {
  isSuccess: number;
  responseMessage: string | null;
  refillRequestId: number | null;
  requestNo: string | null;
  requestStatus: string | null;
  patientName: string | null;
  medications: string | null; // comma separated
  pharmacy: string | null;
}

export interface RefillResult {
  id: string; // request number, e.g. RFL-...
  status: string;
  patientName: string;
  medications: string[];
  pharmacy: string;
}

export interface DraftResult {
  id: string;
  status: string;
}
