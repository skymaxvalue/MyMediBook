export interface PatientProfileModel {
  // Patient
  patientId: number;
  patientFirstName: string | null;
  patientLastName: string | null;
  patientFullName: string | null;
  patientDateOfBirth: Date | string | null;
  patientGender: string | null;
  patientEmail: string | null;
  patientPhoneNumber: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  zipCode: string | null;
  cityName: string | null;
  stateName: string | null;
  countryName: string | null;
  patientIsActive: boolean;
  patientCreatedDate: Date | string | null;
  patientUpdatedDate: Date | string | null;

  // Profile
  profileId: number;
  profileFirstName: string | null;
  profileLastName: string | null;
  profileFullName: string | null;
  profileDateOfBirth: Date | string | null;
  age: number | null;
  ageTypeId: number | null;
  ageTypeName: string | null;
  profileGender: string | null;
  profileEmail: string | null;
  profilePhoneNumber: string | null;
  relationTypeId: number | null;
  relationTypeName: string | null;
  profileIsActive: boolean;
  profileCreatedDate: Date | string | null;
  profileUpdatedDate: Date | string | null;

  // Response
  responseMessage: string;
  isSuccess: number;
}
