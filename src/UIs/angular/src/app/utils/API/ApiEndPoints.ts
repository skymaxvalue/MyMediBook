export const DoctorEndPoints = {
  DOCTOR_LIST: "Doctor/GetDoctorList",
  GET_ALL_SPECIALITYLIST: "Doctor/GetDoctorSpecialityList",
  GET_TIME_SLOT_BY_DOCTOR_ID: "Doctor/GetDoctorTimeSlotById",
  GET_DOCTOR_AVAILABILITIES_BY_DOCTOR_ID: "Doctor/GetDoctorAvailabilities/",
};

export const PaymentEndPoints = {
  GET_PAYMENT_LIST_BY_PATIENT_ID: "Payment/GetPaymentRecordsByPatientId/{patientId}",
  GET_PAYMENT_GATEWAY_BY_ID: "Payment/GetPaymentRecordById/{paymentRecordId}",
  SAVE_PAYMENT: "Payment/SavePayment",
};

export const DashboardEndPoints = {
  GET_DASHBOARD_SUMMARY: "Dashboard/Receptionist/GetDashboardSummary",
  GET_DOCTOR_RECENT_PATIENT_LIST: "Dashboard/Receptionist/GetRecentPatientList",
  GET_FRONTOFFICE_RECENT_PATIENTS_QUEUE_LIST: "Dashboard/Receptionist/GetPatientQueueList",
};
export const MedicineOrderEndPoints = {
  GET_MEDICINE_OF_PATIENT: "RxOrder/GetRxOrderByPatientProfileId",
};

export const AppointmentApiEndPoint = {
  CANCEL_MY_APPOINTMENT: "Appointment/CancelAppointmentById",
  RESCHEULE_MY_APPOINTMENT: "Appointment/UpdateAppointmentSchedule",
  CREATE_APPOINTMENT: "Appointment/CreateAppointment",
  CREATE_APPOINTMENT_BY_RECEPTIONIST: "Appointment/CreateAppointmentByReceptionist",
  GET_AVAILABLE_APPOINTMENTS: "Appointment/GetAvailableAppointments",
  GET_MYAPPOINTMENTS_BY_PATIONT_ID: "Appointment/Patient/GetMyAppointmentList/",
  GET_APPOINTMENT_LIST_BY_ASSOCIATE_LIST: "Appointment/Doctor/GetMyAppointmentList/",
  GET_APPOINTMENT_LIST_FOR_RECEPTIONIST: "Appointment/Receptionist/GetAppointmentList",
  GET_APPOINTMENT_CHECK_IN_LIST_FOR_RECEPTIONIST:
    "Appointment/Receptionist/GetAppointmentCheckInList",
  GET_APPOINTMENT_CHECKED_IN_LIST_FOR_DOCTOR: "Appointment/Receptionist/GetDoctorAppointmentQueue",
  UPDATE_APPOINTMENT_CHECK_IN_STATUS: "Appointment/Receptionist/UpdateCheckedInStatus",
  UPDATE_APPOINTMENT_CONSULTATION_STATUS: "Appointment/Associate/UpdateConsultationStatus",
};
export const PatientApiEndPoint = {
  UPDATE_PATIONT_DTAILS: "Patient/UpdatePatientDetails",
  GET_PROFILE_BASED_ON_PATIENT: "Patient/GetPatientProfileListById/",
  GET_PROFILE_BASED_ON_PROFILEID: "Patient/GetPatientProfileByProfileId",
  GET_PATIENT_PROFILE_BY_ID: "Patient/GetPatientById/",
  SEARCH_PATIENT_REQUEST: "Patient/SearchPatientInAppointments",
  SEARCH_PATIENT_PROFILES_REQUEST: "Patient/SearchPatientProfiles",
  SEARCH_PATIENT_ACCOUNT_REQUEST: "Patient/SearchPatientAccounts",
  GET_PATIENT_LIST_FOR_RECEPTIONIST: "Patient/Receptionist/GetPatientListById/",
  SWITCH_HOSPITAL: "Patient/SwitchHospital",
};

export const AssociateEndPoints = {
  GET_ASSOCIATE_LIST: "Associate/GetAssociateList",
  CREATE_SCHEDULE_ASSOCIATE: "Associate/CreateAssociateSchedule",
  GET_ASSOCIATE_BY_ITS_ID: "Associate/GetAssociatebyId",
  UPDATE_ASSOCIATE_BY_ITS_ID: "Associate/UpdateAssociateDetail",
  DELETE_ASSOCIATE_BY_ITS_ID: "Associate/DeleteAssociate",
};
export const LabResultEndPoints = {
  CREATE_LAB_REPORT: "Lab/CreateLabResult",
  GET_LAB_RESULT_BY_DETAILS_ID: "Lab/GetLabResultDetailById/",
  GET_LAB_RESULT_BY_PATIENT_ID: "Lab/GetLabResultsByPatientId/",
  GET_LCB_RESULT_BY_PROFILE_ID: "Lab/GetLabResultsByProfileId/",
};
export const LabServiceEndPoints = {
  GET_LAB_TEST_COMPONENTS: "Lab/GetLabTestComponents",
  GET_SPECIMEN_TYPES: "Lab/GetSpecimenTypes",
  CREATE_LAB_ORDER: "Lab/CreateLabOrder",
};
export const BillingAPiEndPoints = {
  GET_ALL_BILSS_BY_BILL_ID: "Billing/GetBillsById{id}",
  GET_ALL_BILL_BY_PATIENT_ID: "Billing/GetBillingListByPatientId/",
};

export const LocationAPIEndPoint = {
  GET_COUNTRIES: "Location/GetCountriesList",
  GET_STAETES: "Location/GetStatesByCountryList/",
  GET_CITIES: "Location/GetCitiesByStateList/",
};

export const PrescriptionRefillEndPoints = {
  GET_REFILL_PHARMACIES: "PrescriptionRefill/GetRefillPharmacies",
  GET_REFILL_MEDICATIONS: "PrescriptionRefill/GetRefillMedications",
  GET_REFILL_PATIENT_PROFILE: "PrescriptionRefill/GetRefillPatientProfile/",
  SAVE_REFILL_REQUEST: "PrescriptionRefill/SaveRefillRequest",
};
export const MasterEndPoints = {
  GET_SECURITY_QUESTIONS: "Master/GetSecurityQuestionList",
  GET_RELATIONSHIP_TYPE: "Master/GetRelationTypeList",
  GET_OTP_TYPE_LIST: "Master/GetOtpTypeList",
  GET_ROLE_SPECIALITY_AVAILABITY: "Master/GetRoleDepartmentSpecialityList",
  GET_DAYS_OF_WEEKEND: "Master/GetWeekDaysList",
  GET_AGE_TYPE: "Master/GetAgeTypeList",
  GET_ROLES: "Master/GetRoleList",
  ORGANISATION_LIST: "Organisation/GetOrganisationList",
  STATUS_KEY_LIST: "Master/GetStatusKeyList",
};
export const MessageEndPoints = {
  GET_MESSAGE_BY_ITS_ID: "Message/MessageListById/",
  UPDATE_MESSAGE_BY_ID: "Message/UpdateMessageToRead",
};
export const AuthEndPoints = {
  PATIENT_REGISTER: "PatientAuth/CreatePatientAccount",
  REQUEST_OTP: "Auth/RequestOtp",
  VERIFY_OTP: "Auth/VerifyOtp",
  REFRESH_TOKEN: "Auth/RefreshToken",
  REGISTER_ASSOCIATION: "AssociateAuth/RegisterAssociate",
  FORGET_PASSWORD_RESETL: "Auth/ResetForgotPassword",
  RESET_PASS_FOR_ASSOCIATE: "AssociateAuth/ResetAssociatePassword",
  doLOGIN: "Auth/doLogin",
  LOG_OUT: "Auth/Logout",
  CREATE_PATIENT_PROFILE_BY_RECEPTIONIST: "ReceptionistAuth/Receptionist/CreatePatientAccount",
};
export const ConsultationEndPoints = {
  SAVE_CONSULTATION: "Consultation/CreateConsultation",
};
// Public: opened from the "Confirm My Appointment" email button, no sign-in.
export const ConfirmAppointmentEndPoints = {
  CONFIRM_APPOINTMENT_STATUS: "Appointment/Patient/ConfirmAppointmentStatus",
};
export const PhysicianConsultationEndPoints = {
  CREATE_PHYSICIAN_CONSULTATION: "PhysicianConsultation/CreatePhysicianConsultation",
};
export const RoomManagementEndPoints = {
  GET_HOSPITAL_ROOM_BEDS: "RoomManagement/GetHospitalRoomBeds",
  GET_HOSPITAL_ROOM_AVAILABLE_BEDS: "RoomManagement/GetHospitalRoomAvailableBeds",
  GET_HOSPITAL_ROOM_UNITS: "RoomManagement/GetHospitalRoomUnits",
  GET_HOSPITAL_ADDITIONAL_SERVICES: "RoomManagement/GetHospitalAdditionalServices",
  UPSERT_HOSPITAL_ADDITIONAL_SERVICE: "RoomManagement/UpsertHospitalAdditionalService",
  SAVE_ROOM_RESERVATION_ADDITIONAL_SERVICES: "RoomManagement/SaveRoomReservationAdditionalServices",
  GET_ROOM_RESERVATION_ADDITIONAL_SERVICES: "RoomManagement/GetRoomReservationAdditionalServices",
  CREATE_ROOM_RESERVATION: "RoomManagement/CreateRoomReservation",
  CREATE_APPOINTMENT_ROOM_RESERVATION: "RoomManagement/CreateAppointmentRoomReservation",
  CREATE_EMERGENCY_ROOM_RESERVATION: "RoomManagement/CreateEmergencyRoomReservation",
  CREATE_TRANSFER_ROOM_RESERVATION: "RoomManagement/CreateTransferRoomReservation",
  CREATE_DIRECT_ADMISSION_ROOM_RESERVATION: "RoomManagement/CreateDirectAdmissionRoomReservation",
  CANCEL_ROOM_RESERVATION: "RoomManagement/CancelRoomReservation",
  GET_ROOM_RESERVATION_HISTORY_BY_ID: "RoomManagement/GetRoomReservationHistoryById",
};
export const cancelRules = [
  {
    type: "success",
    title: "Free cancellation",
    description: "Up to 24 hours before your appointment.",
  },
  {
    type: "warning",
    title: "Late cancellation fee may apply",
    description: "If cancelled within 24 hours, a cancellation fee may apply.",
  },
  {
    type: "danger",
    title: "Cannot cancel after start time",
    description: "Once the appointment has started, cancellation is not allowed.",
  },
];

export const rescheduleRules = [
  {
    type: "success",
    title: "Free rescheduling",
    description: "Up to 24 hours before your appointment.",
  },
  {
    type: "warning",
    title: "Late reschedule fee may apply",
    description: "If requested within 24 hours, a fee may apply.",
  },
  {
    type: "info",
    title: "Maximum of 2 reschedules",
    description: "Each appointment can only be rescheduled twice.",
  },
  {
    type: "danger",
    title: "Cannot reschedule after start time",
    description: "Once the appointment has started, rescheduling is not allowed.",
  },
];

export interface ConfirmationModalConfig {
  type: "cancel" | "reschedule";

  title: string;
  subTitle: string;

  confirmTitle: string;
  confirmText: string;

  confirmButton?: string;
  cancelButton: string;

  appointment: any;

  disableConfirm?: boolean;
  infoMessage?: string;
  displayRules: any[];
}

export interface ModalRule {
  title: string;
  description: string;
  type: "success" | "warning" | "danger" | "info";
}
export interface ModalResult {
  confirmed: boolean;
}
export const ClaimEndPoints = {
  GET_CLAIM_LIST: "Claims/GetClaimList",
  GET_CLAIMABLE_VISITS: "Claims/GetClaimableVisits",
  CREATE_CLAIM: "Claims/CreateClaim",
};

export const FollowUpVisitEndPoints = {
  CREATE_FOLLOW_UP_VISIT: "FollowUpVisit/CreateFollowUpVisit",
  GET_PREVIOUS_VISIT: "FollowUpVisit/GetPreviousVisit/",
};
