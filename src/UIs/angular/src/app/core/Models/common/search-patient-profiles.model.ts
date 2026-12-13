export interface PatientSearchRequest {
  mobileNo?: string | null;
  name?: string | null;
  dob?: string | null;
}

export interface PatientProfileResult {
  profileId: number;
  patientId: number;
  fullName: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string | null;
  age: number | null;
  ageTypeName: string | null;
  gender: string | null;
  email: string | null;
  phoneNumber: string | null;
  isSelf: boolean;
  relationTypeName: string | null;
  patientRefNo: string | null;
  accountHolderName: string | null;
}
