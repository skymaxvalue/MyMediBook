/** Request body for PhysicianConsultation/CreatePhysicianConsultation (CreatePhysicianConsultationRequestModel). */
export interface CreateConsultationRequest {
  patientId: number;
  profileId: number;
  appointment: ConsultationAppointment;
  symptoms: ConsultationSymptoms;
  history: ConsultationHistory;
  vitals: ConsultationVitals;
  screening: ConsultationScreening;
  consent: ConsultationConsent;
  /** The API overwrites HospitalId from the token. */
  hospitalId: number;
  createdBy: string;
}

export interface ConsultationAppointment {
  associateId: number;
  slotId: number;
  /** In Person | Video Consultation | Telephonic */
  consultationMode: string;
  visitTypeId: number;
  visitPurposeId: number;
  /** Preferred contact method. */
  otpTypeId: number | null;
  referralSource: string | null;
  referredBy: string | null;
  notes: string | null;
}

export interface ConsultationHpi {
  location: string | null;
  quality: string | null;
  severity: string | null;
  pattern: string | null;
  aggravating: string | null;
  relieving: string | null;
  progression: string | null;
}

export interface ConsultationSymptoms {
  chiefComplaint: string;
  symptomDuration: string;
  symptomOnset: string | null;
  hpi: ConsultationHpi;
  associatedSymptoms: string[];
  otherSymptoms: string | null;
  painLevel: number | null;
  /** Routine | Soon | Urgent | Emergency */
  urgency: string;
}

export interface ConsultationMedication {
  name: string;
  dose: string | null;
  route: string | null;
  frequency: string | null;
  indication: string | null;
  takingStatus: string;
  notes: string | null;
}

export interface ConsultationHistory {
  existingConditions: string | null;
  previousDiagnoses: string | null;
  chronicIllnesses: string | null;
  previousSurgeries: string | null;
  surgicalProcedure: string | null;
  surgeryDate: string | null;
  surgeryNotes: string | null;
  /** No Known Allergies | Allergies Present */
  allergyStatus: string;
  drugAllergies: string | null;
  foodAllergies: string | null;
  otherAllergies: string | null;
  allergyReaction: string | null;
  noMedications: boolean;
  medications: ConsultationMedication[];
  familyHistory: string[];
  smoking: string | null;
  alcohol: string | null;
  exercise: string | null;
  lifestyleNotes: string | null;
}

/** BMI is calculated on the server, so it is not sent. */
export interface ConsultationVitals {
  bloodPressure: string | null;
  heartRate: number | null;
  temperature: number | null;
  respiratoryRate: number | null;
  spO2: number | null;
  heightCm: number | null;
  weightKg: number | null;
}

/** Yes | No values, except pregnancyStatus. */
export interface ConsultationScreening {
  redFlags: string | null;
  fallRisk: string | null;
  mobilityAssist: string | null;
  interpreterRequired: string | null;
  pregnancyStatus: string | null;
}

export interface ConsultationConsent {
  infoAccuracy: boolean;
  treatmentConsent: boolean;
  privacyConsent: boolean;
  telemedicineConsent: boolean | null;
}

/** CreateConsultationResponseModel */
export interface CreateConsultationResponse {
  isSuccess: number;
  status: number;
  responseMessage: string;
  consultationId: number | null;
  consultationRefNo: string | null;
  appointmentId: number | null;
}

/** What the page keeps after a successful save. */
export interface CreatedConsultation {
  consultationId: number | null;
  consultationRefNo: string | null;
  appointmentId: number | null;
}

/** A draft kept in the browser's localStorage (files are not kept). */
export interface ConsultationDraft {
  savedAt: string;
  currentStep: number;
  formValue: Record<string, any>;
  /** Number of medication rows, so the FormArray can be rebuilt before patching. */
  medicationCount: number;
  selectedPatient: any | null;
  selectedSpecialty: string;
}
