/** A row in the page's Current Medications table. */
export interface FollowUpMedication {
  name: string;
  dose: string;
  frequency: string;
  status: string;
  note: string;
}

/** Body of POST FollowUpVisit/CreateFollowUpVisit. HospitalId and CreatedBy come from the token. */
export interface CreateFollowUpVisitRequest {
  patientId: number;
  profileId: number;
  previousAppointmentId: number | null;

  visitDate: string; // yyyy-MM-dd
  visitType: string;
  contactMethod: string;
  companion: string;
  referrer: string;
  insurance: string;
  sinceEvents: string;
  newEvents: string;

  condition: string;
  improvement: string;
  treatmentAdherence: string;

  noMedications: boolean;
  medications: { name: string; dose: string; frequency: string; status: string; note: string }[];
  medicationAdherence: string;
  refills: string;

  vitals: {
    bpSystolic: number | null;
    bpDiastolic: number | null;
    heartRate: number | null;
    temperature: number | null;
    temperatureUnit: string;
    respiratoryRate: number | null;
    heightCm: number | null;
    weightKg: number | null;
    spO2: number | null;
  };

  nextVisit: {
    interval: string;
    date: string | null; // yyyy-MM-dd
    preferredTime: string;
    visitType: string;
    associateId: number | null;
    reason: string;
  };

  /** The rest of the form, stored as JSON by the API. */
  details: Record<string, unknown>;

  consentAccurate: boolean;
  consentSubmit: boolean;
}

export interface CreateFollowUpVisitResponse {
  isSuccess: number;
  status: number;
  responseMessage: string;
  followUpVisitId: number | null;
  followUpRefNo: string | null;
}

export interface CreatedFollowUpVisit {
  followUpVisitId: number | null;
  followUpRefNo: string | null;
}

/** GET FollowUpVisit/GetPreviousVisit/{profileId}: the patient's latest past appointment. */
export interface PreviousVisit {
  appointmentId: number | null;
  visitDate: string | null; // yyyy-MM-dd
  associateId: number | null;
  providerName: string | null;
  appointmentStatus: string | null;
  reason: string | null;
}
