import {
  AssociateEndPoints,
  DoctorEndPoints,
  MasterEndPoints,
  AuthEndPoints,
} from "../../../utils/API/ApiEndPoints";
import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { environment } from "src/environments/environment";
import {
  AssociateRequest,
  CreateScheduleRequest,
  UpdateAssociateScheduleRequest,
} from "../../Models/associate/Association-model";
import { map, Observable, of } from "rxjs";
import { IDataRequestModel } from "../../Models/common/data-request.model";
import {
  DEMO_APPOINTMENTS,
  DEMO_REFERRALS,
  DoctorAppointment,
  DoctorReferral,

  InpatientPatient
} from '../../Models/front-office/doctor-dashboard.model';
import {
  INPATIENT_ACUITIES, INPATIENT_NOTE_TYPES, INPATIENT_PATIENTS, INPATIENT_STATUSES, SEED_CARE
} from "src/app/Pages/Doctor-View/in-patient/inpatient.data";

@Injectable({
  providedIn: "root",
})
export class DoctorService {


  private readonly STORAGE_KEY =
    'hh.doctorPortal.inpatient.v1';

  private readonly CARE_STORAGE_KEY =
    'hh.doctorPortal.inpatient.care.v1';

  readonly STATUSES = INPATIENT_STATUSES;
  readonly ACUITIES = INPATIENT_ACUITIES;
  readonly NOTE_TYPES = INPATIENT_NOTE_TYPES;

  private patients: InpatientPatient[] = [];

  private careData: Record<string, any> = {};


  constructor(private http: HttpClient) {
    this.loadPatients();
    this.loadCareData();
  }
  getDoctorList(): Observable<any> {
    return this.http
      .get<any>(`${environment.OpenIdConnect.apiUrl}${DoctorEndPoints.DOCTOR_LIST}`)
      .pipe(
        map((resp) => {
          return resp.data;
        })
      );
  }

  getAllSpecialities() {
    return this.http.get(
      `${environment.OpenIdConnect.apiUrl}${DoctorEndPoints.GET_ALL_SPECIALITYLIST}`
    );
  }

  // getAllDepartments() {
  //   return this.http.get(`${environment.OpenIdConnect.apiUrl}${DoctorEndPoints.GET_DEPARTMENT}`);
  // }

  getAllRoles() {
    return this.http.get(`${environment.OpenIdConnect.apiUrl}${MasterEndPoints.GET_ROLES}`);
  }

  registerAssociate(data: AssociateRequest) {
    return this.http.post(
      `${environment.OpenIdConnect.apiUrl}${AuthEndPoints.REGISTER_ASSOCIATION}`,
      data
    );
  }

  getAllRoleDepSpeci() {
    return this.http.get(
      `${environment.OpenIdConnect.apiUrl}${MasterEndPoints.GET_ROLE_SPECIALITY_AVAILABITY}`
    );
  }

  getAllWeeksDays() {
    return this.http.get(
      `${environment.OpenIdConnect.apiUrl}${MasterEndPoints.GET_DAYS_OF_WEEKEND}`
    );
  }

  getAllAssociates() {
    return this.http.get(
      `${environment.OpenIdConnect.apiUrl}${AssociateEndPoints.GET_ASSOCIATE_LIST}`
    );
  }

  createAssociateSchedule(data: CreateScheduleRequest) {
    return this.http.post(
      `${environment.OpenIdConnect.apiUrl}${AssociateEndPoints.CREATE_SCHEDULE_ASSOCIATE}`,
      data
    );
  }
  getDoctorAvalabilityTimeSlot(payload: IDataRequestModel) {
    return this.http
      .post<any>(
        `${environment.OpenIdConnect.apiUrl}${DoctorEndPoints.GET_TIME_SLOT_BY_DOCTOR_ID}`,
        payload
      )
      .pipe(
        map((resp) => {
          return resp.data;
        })
      );
  }

  getAssociateByAssociateID(associateId: any) {
    return this.http.get(
      `${environment.OpenIdConnect.apiUrl}${AssociateEndPoints.GET_ASSOCIATE_BY_ITS_ID}${associateId.associateId}`
    );
  }
  updateAssociateSchedule(data: UpdateAssociateScheduleRequest) {
    return this.http.post(
      `${environment.OpenIdConnect.apiUrl}${AssociateEndPoints.UPDATE_ASSOCIATE_BY_ITS_ID}`,
      data
    );
  }

  deleteAssociateSchedule(data: UpdateAssociateScheduleRequest) {
    return this.http.delete(
      `${environment.OpenIdConnect.apiUrl}${AssociateEndPoints.DELETE_ASSOCIATE_BY_ITS_ID}`,
      { body: data }
    );
  }

  // Demo data
  getAppointments(): Observable<DoctorAppointment[]> {
    return of(DEMO_APPOINTMENTS);
  }

  // Get doctor referrals
  getReferrals(): Observable<DoctorReferral[]> {
    return of(DEMO_REFERRALS);
  }

  // Get today's appointment count
  getTodayAppointmentCount(): Observable<number> {
    return of(DEMO_APPOINTMENTS.length);
  }

  // Get waiting patients count
  getWaitingPatientsCount(): Observable<number> {
    const count = DEMO_APPOINTMENTS.filter(
      appointment => appointment.status === 'Waiting'
    ).length;

    return of(count);
  }

  // Get completed consultations count
  getCompletedConsultationsCount(): Observable<number> {
    const count = DEMO_APPOINTMENTS.filter(
      appointment => appointment.status === 'Completed'
    ).length;

    return of(count);
  }

  // =====================================
  // PATIENT DATA
  // =====================================

  private loadPatients(): void {

    try {

      const stored = localStorage.getItem(this.STORAGE_KEY);

      this.patients = stored
        ? JSON.parse(stored)
        : structuredClone(INPATIENT_PATIENTS);

    } catch (error) {

      console.error('Unable to load inpatient patients:', error);

      this.patients = structuredClone(INPATIENT_PATIENTS);
    }
  }

  private savePatients(): boolean {

    try {

      localStorage.setItem(
        this.STORAGE_KEY,
        JSON.stringify(this.patients)
      );

      return true;

    } catch (error) {

      console.error('Unable to save inpatient patients:', error);

      return false;
    }
  }

  listPatients(): InpatientPatient[] {

    return structuredClone(this.patients);
  }

  getPatient(patientId: string): InpatientPatient | null {

    const patient = this.patients.find(
      p => p.id === patientId
    );

    return patient
      ? structuredClone(patient)
      : null;
  }

  // =====================================
  // CLINICAL STATUS
  // =====================================

  updateStatus(
    patientId: string,
    newStatus: string,
    author: string,
    updatedAt: string
  ): { ok: boolean; persisted: boolean } {

    const patient = this.patients.find(
      p => p.id === patientId
    );

    if (!patient || !this.STATUSES.includes(newStatus)) {

      return {
        ok: false,
        persisted: false
      };
    }

    patient.status = newStatus;

    return {
      ok: true,
      persisted: this.savePatients()
    };
  }

  // =====================================
  // PROGRESS NOTES
  // =====================================

  addNote(
    patientId: string,
    note: {
      type: string;
      text: string;
      author: string;
      createdAt: string;
    }
  ): { ok: boolean; persisted: boolean } {

    const patient = this.patients.find(
      p => p.id === patientId
    );

    if (!patient) {

      return {
        ok: false,
        persisted: false
      };
    }

    if (!this.NOTE_TYPES.includes(note.type)) {

      return {
        ok: false,
        persisted: false
      };
    }

    if (!patient.notes) {
      patient.notes = [];
    }

    patient.notes.unshift({
      id: `NOTE-${Date.now()}`,
      type: note.type,
      text: note.text,
      author: note.author,
      createdAt: note.createdAt
    });

    return {
      ok: true,
      persisted: this.savePatients()
    };
  }

  // =====================================
  // CARE WORKFLOW DATA
  // =====================================

  private loadCareData(): void {

    try {

      const stored = localStorage.getItem(
        this.CARE_STORAGE_KEY
      );

      this.careData = stored
        ? JSON.parse(stored)
        : structuredClone(SEED_CARE);

    } catch (error) {

      console.error('Unable to load care workflow:', error);

      this.careData = structuredClone(SEED_CARE);
    }
  }

  private saveCareData(): boolean {

    try {

      localStorage.setItem(
        this.CARE_STORAGE_KEY,
        JSON.stringify(this.careData)
      );

      return true;

    } catch (error) {

      console.error('Unable to save care workflow:', error);

      return false;
    }
  }

  getCare(patientId: string): any {

    return structuredClone(
      this.careData[patientId] ?? null
    );
  }

  getCareSummary(patientId: string): any {

    const patient = this.getPatient(patientId);

    if (!patient) return null;

    const care = this.getCare(patientId);

    return {
      patientId: patient.id,
      patientName: patient.name,
      status: patient.status,
      acuity: patient.acuity,
      diagnosis: patient.diagnosis,
      ward: patient.ward,
      room: patient.room,
      bed: patient.bed,
      care
    };
  }

  saveWorkflow(
    patientId: string,
    workflow: any
  ): boolean {

    this.careData[patientId] = structuredClone(workflow);

    return this.saveCareData();
  }

  // =====================================
  // RESET DEMO DATA
  // =====================================

  resetData(): void {

    this.patients = structuredClone(INPATIENT_PATIENTS);

    this.careData = structuredClone(SEED_CARE);

    this.savePatients();
    this.saveCareData();
  }
}
