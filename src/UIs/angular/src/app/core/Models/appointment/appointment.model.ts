export interface AppointmentRequestModel {
  profileId: number;
  associateId: number;
  slotId: number;

  firstName: string;
  lastName: string;
  age: number;
  ageTypeId: number;
  dateOfBirth: string;

  email: string;
  gender: string;
  phone: string;
  relationTypeId: number;

  visitPurposeId: number | null;
  visitTypeId: number | null;
  otpMethod: string;

  insuranceData: InsuranceData;
  paymentData: PaymentData;
  insurance: boolean;

  createdBy: string;
  associateRole: string;
}

export interface InsuranceData {
  provider: string;
  policy: string;
  groupId: string;
  holderName: string;
  address: string;
}

export interface PaymentData {
  paymentType: string;
  cardHolder: string;
  cardNumber: string;
  expiry?: string;
}

/** Body of Appointment/CreateAppointmentByReceptionist (front office booking for a patient). */
export interface ReceptionistAppointmentRequestModel {
  patientId: number;
  profileId: number;
  slotId: number;
  visitPurposeId: number | null;
  visitTypeId: number | null;
  /**
   * "email": the appointment is created first (OtpStatus NotCompleted); the OTP is then sent to the
   * profile's email and checked with Auth/VerifyOtp (purpose Appointment, referenceId = appointment id).
   */
  otpMethod: "email" | "none";
  insurance: boolean;
  insuranceData: {
    provider: string;
    policy: string;
    groupId: string;
    holderName: string;
    address: string;
  } | null;
  paymentData: {
    paymentType: string;
    cardHolder: string;
    cardNumber: string;
    expiry: string;
  } | null;
}
