import { InsuranceData, PaymentData } from "../appointment/appointment.model";

export interface IRegisterPatientProfileRequest {
  responsiblePatientId: number;
  relationTypeId: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string; // yyyy-MM-dd
  gender: string | null;
  phoneCountryCode: string | null;
  phoneNumber: string | null;
  email: string | null;
  addressLine1: string;
  addressLine2: string | null;
  cityId: number;
  zipCode: number;
  stateId: number;
  countryId: number;
  billingAddress: string;
  billingCityId: number;
  billingZipCode: number;
  billingStateId: number;
  billingCountryId: number;
  insurance: number;
  insuranceData: InsuranceData | null;
  paymentData: PaymentData | null;
}

export interface IRegisterPatientProfileResponse {
  profileId: number | null;
  patientId: string | null;
  patientRefNo: string | null;
  responsibleEmail: string | null;
  responsibleName: string | null;
}
