export interface ISearchPatientRequestModel {
  name: string | null;
  dob: string | null;
  mobileNo: string | null;
  fromDate: string | null;
  toDate: string | null;
}
export interface PatientSearchItem {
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
  isSelf?: boolean;
  relationTypeName?: string | null;
  patientRefNo?: string | null;
  accountHolderName?: string | null;
}
export interface ISearchPatientResponseModel extends PatientSearchItem {
  profileId: number;
  patientId: number;
  appointmentId: number;
  doctorId: number;
  doctorName: number;
  speciality: string;
  appointmentDate: string;
  appointmentDay: string;
  appointmentStatus: string;
  slotStartTime: string;
  slotEndTime: string;
  isCheckedIn: number;
  checkedInAt: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string;
  age: number;
  ageTypeId: number;
  ageTypeName: string | null;
  gender: string | null;
  email: string | null;
  phoneNumber: string | null;
  relationTypeId: number;
  relationTypeName: string | null;
  isActive: boolean;
  createdDate: string;
  updatedDate: string | null;
  isSuccess: number;
  status: number;
  responseMessage: string;
}

export type PatientProfileResult = PatientSearchItem;

export interface IPatientAccountSearchRequestModel {
  name: string | null;
  dob: string | null; // yyyy-MM-dd
  mobileNo: string | null;
}

export interface IPatientAccountSearchResponseModel {
  patientId: number;
  firstName: string;
  lastName: string | null;
  dateOfBirth: string | null;
  phoneNumber: string | null;
  email: string | null;
}
