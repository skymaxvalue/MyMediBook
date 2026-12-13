import { createAction, props } from "@ngrx/store";
import { ListRequestModel } from "../../core/Models/list-request.model";
import { AppointmentDetailModel } from "./../../core/Models/appointment/appointment-detail.model";
import { UpdateConsultationStatusRequestModel } from "../../core/Models/update-appointment-status.model";
import {
  AppointmentRequestModel,
  ReceptionistAppointmentRequestModel,
} from "../../core/Models/appointment/appointment.model";

export const createAppointment = createAction(
  "[Appointment] Create Appointment",
  props<{ payload: AppointmentRequestModel }>()
);

export const createAppointmentSuccess = createAction(
  "[Appointment] Create Appointment Success",
  props<{ response: any }>()
);

export const createAppointmentFailure = createAction(
  "[Appointment] Create Appointment Failure",
  props<{ error: string }>()
);
export const createAppointmentByReceptionist = createAction(
  "[Appointment] Create Appointment By Receptionist",
  props<{ payload: ReceptionistAppointmentRequestModel }>()
);

export const createAppointmentByReceptionistSuccess = createAction(
  "[Appointment] Create Appointment By Receptionist Success",
  props<{ response: any }>()
);

export const createAppointmentByReceptionistFailure = createAction(
  "[Appointment] Create Appointment By Receptionist Failure",
  props<{ error: string }>()
);

export const getAgeType = createAction("[AgeType] get age type");

export const getAgeTypeSuccess = createAction(
  "[AgeType] get age type Success",
  props<{ ageType: any }>()
);

export const getAgeTypeFailure = createAction(
  "[AgeType] get age type Failure",
  props<{ error: string }>()
);

export const getRelationType = createAction("[Relation] get Relation type");

export const getRelationTypeSuccess = createAction(
  "[Relation] get Relation type Success",
  props<{ Relations: any }>()
);

export const getRelationTypeFailure = createAction(
  "[Relation] get Relation type Failure",
  props<{ error: string }>()
);

export const getMyAppointments = createAction(
  "[Appointments] get ",
  props<{ patientId: number }>()
);

export const getMyAppointmentsSuccess = createAction(
  "[Appointments] get  Success",
  props<{ Appointments: any }>()
);

export const getMyAppointmentsFailure = createAction(
  "[Appointments ] get  Failure",
  props<{ error: string }>()
);
export const cancelMyAppointment = createAction(
  "[Appointments Cancel] delete ",
  props<{
    appointmentId: number;
    patientId: number;
    cancelReason: string;
    lastUpdatedBy: string;
    associateRole: string;
  }>()
);

export const cancelMyAppointmentSuccess = createAction(
  "[Appointments Cancel] delete  Success",
  props<{ canceledAppoint: any }>()
);

export const cancelMyAppointmentFailure = createAction(
  "[Appointments Cancel] delete  Failure",
  props<{ error: string }>()
);
export const rescheduleMyAppointment = createAction(
  "[Appointments reschedule] put ",
  props<{
    appointmentId: number;
    patientId: number;
    associateId: number;
    slotId: number;
    visitPurpose: any;
    visitType: any;
    associateRole?: string;
    rescheduleReason?: string;
    lastUpdatedBy?: string;
  }>()
);

export const rescheduleMyAppointmentSuccess = createAction(
  "[Appointments reschedule] put  Success",
  props<{ rescheduledAppointment: any }>()
);

export const rescheduleMyAppointmentFailure = createAction(
  "[Appointments reschedule] put  Failure",
  props<{ error: string }>()
);
export const getAppointmentListByAssociateId = createAction(
  "[Appointments by associate list] get ",
  props<{ associateId: number }>()
);

export const getAppointmentListByAssociateIdSuccess = createAction(
  "[Appointments by associate list] get  Success",
  props<{ Appointments: any }>()
);

export const getAppointmentListByAssociateIdFailure = createAction(
  "[Appointments by associate list] get  Failure",
  props<{ error: string }>()
);

export const getDashboardSummary = createAction(
  "[Dashboard] Get Dashboard Summary",
  props<{ associateId: number; fromDate: string; toDate: string }>()
);

export const getDashboardSummarySuccess = createAction(
  "[Dashboard] Get Dashboard Summary Success",
  props<{ Appointments: any }>()
);

export const getDashboardSummaryFailure = createAction(
  "[Dashboard] Get Dashboard Summary Failure",
  props<{ error: string }>()
);

export const getFrontOfficeRecentPatientQueueList = createAction(
  "[Dashboard] Get Front Office Recent Patient Queue List",
  props<{ associateId: number; fromDate: string; toDate: string }>()
);

export const getFrontOfficeRecentPatientQueueListSuccess = createAction(
  "[Dashboard] Get Front Office Recent Patient Queue List Success",
  props<{ Appointments: any }>()
);

export const getFrontOfficeRecentPatientQueueListFailure = createAction(
  "[Dashboard] Get Front Office Recent Patient Queue List Failure",
  props<{ error: string }>()
);

export const getDoctorRecentPatientList = createAction(
  "[Dashboard] Get Doctor Recent Patient List",
  props<{ associateId: number; fromDate: string; toDate: string }>()
);

export const getDoctorRecentPatientListSuccess = createAction(
  "[Dashboard] Get Doctor Recent Patient List Success",
  props<{ Appointments: any }>()
);

export const getDoctorRecentPatientListFailure = createAction(
  "[Dashboard] Get Doctor Recent Patient List Failure",
  props<{ error: string }>()
);

export const getAppointmentListByRiceptionist = createAction(
  "[Dashboard Appointment Data] get ",
  props<{ associateId: number; fromDate: string; toDate: string }>()
);

export const getAppointmentListByRiceptionistSuccess = createAction(
  "[Dashboard Appointment Data] get  Success",
  props<{ Appointments: any }>()
);

export const getAppointmentListByRiceptionistFailure = createAction(
  "[Dashboard Appointment Data] get  Failure",
  props<{ error: string }>()
);

export const getAppointmentCheckInListByRiceptionist = createAction(
  "[Appointment] Get Appointment Check In List ",
  props<{ fromDate: string; toDate: string }>()
);

export const getAppointmentCheckInListByRiceptionistSuccess = createAction(
  "[Appointment] Get Appointment Check In List Success",
  props<{ Appointments: any }>()
);

export const getAppointmentCheckInListByRiceptionistFailure = createAction(
  "[Appointment] Get Appointment Check In List Failure",
  props<{ error: string }>()
);

export const searchCheckInPatient = createAction(
  "[Appointment] Search Check-In Patient",
  props<{
    fullName: string;
    dateOfBirth: string;
  }>()
);

export const filterCheckInByDoctor = createAction(
  "[Appointment] Filter Check-In By Doctor",
  props<{
    doctorName: string;
  }>()
);

export const openPatientCheckInDialog = createAction(
  "[Appointment] Open Patient Check-In Dialog",
  props<{ appointment: any }>()
);

export const confirmPatientCheckIn = createAction(
  "[Appointment] Confirm Check-In",
  props<{ appointmentId: number }>()
);
export const confirmPatientCheckInSuccess = createAction(
  "[Appointment] Confirm Check-In Success",
  props<{ response: any }>()
);
export const confirmPatientCheckInFailure = createAction(
  "[Appointment] Confirm Check-In Failure",
  props<{ error: any }>()
);

export const openConfirmPatientCheckInDialog = createAction(
  "[Appointment] Open Confirm Patient CheckIn Dialog",
  props<{ appointment: any }>()
);

export const redirectToAppointmentCheckIns = createAction(
  "[Appointment] Redirect To Appointment Check Ins",
  props<{ doctorId: number }>()
);

export const GetDoctorAppointmentQueueList = createAction(
  "[Queue] Load Doctor Queue List",
  props<{ payload: ListRequestModel }>()
);
export const GetDoctorAppointmentQueueListSuccess = createAction(
  "[Queue] Load Doctor Queue List Success ",
  props<{ response: AppointmentDetailModel[] }>()
);
export const GetDoctorAppointmentQueueListFailure = createAction(
  "[Queue] Load Doctor Queue List Failure",
  props<{ error: string }>()
);

export const UpdateConsultationStatus = createAction(
  "[Appointment] Update Consultation Status",
  props<{ payload: UpdateConsultationStatusRequestModel }>()
);
export const UpdateConsultationStatusSuccess = createAction(
  "[Appointment] Update Consultation Status Success",
  props<{ response: any }>()
);
export const UpdateConsultationStatusFailure = createAction(
  "[Appointment] Update Consultation Status Failure",
  props<{ error: string }>()
);

export const SetSelectedSlotId = createAction(
  "[Appointment] Set Selected Slot Id",
  props<{ slotId: number }>()
);

export const ClearSlotId = createAction("[Appointment] Clear Slot Id");
