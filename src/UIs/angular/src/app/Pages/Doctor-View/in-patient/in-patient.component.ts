import { CommonModule } from '@angular/common';
import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  inject
} from '@angular/core';
import { FormsModule } from '@angular/forms';

import { InpatientPatient } from 'src/app/core/Models/front-office/doctor-dashboard.model';


import { DoctorService } from 'src/app/core/Services/doctor/doctor.service';
import { INPATIENT_ACUITIES, INPATIENT_NOTE_TYPES, INPATIENT_STATUSES } from './inpatient.data';
import { Router } from '@angular/router';
@Component({
  imports: [CommonModule, FormsModule],
  selector: 'app-in-patient',
  styleUrl: './in-patient.component.css',
  templateUrl: './in-patient.component.html',
})
export class InPatientComponent implements OnInit, OnDestroy {

  private inpatientService = inject(DoctorService);

  readonly PAGE_SIZE = 8;

  readonly STATUSES: string[] = [...INPATIENT_STATUSES];
  readonly ACUITIES: string[] = [...INPATIENT_ACUITIES];
  readonly NOTE_TYPES: string[] = [...INPATIENT_NOTE_TYPES];

  readonly STATUS_TONE: Record<string, string> = {
    'Stable': 'green',
    'Under Observation': 'blue',
    'Review Due': 'amber',
    'Critical': 'red',
    'Discharge Planning': 'purple'
  };

  readonly ACUITY_TONE: Record<string, string> = {
    'Low': 'green',
    'Moderate': 'amber',
    'High': 'red'
  };

  patients: InpatientPatient[] = [];

  search = '';
  selectedWard = '';
  selectedStatus = '';
  selectedAcuity = '';

  currentPage = 1;

  selectedPatient: InpatientPatient | null = null;
  detailPatientId = '';

  // Modal states
  showDetailModal = false;
  showNoteModal = false;

  // Progress note form
  notePatientId = '';
  noteType = '';
  noteText = '';
  noteAuthor = 'Doctor';
  noteTime = '';

  noteReturnsToDetail = false;

  noteTypeError = '';
  noteTextError = '';
  noteFormError = '';

  notice = '';
  noticeWarning = false;

  private noticeTimer: ReturnType<typeof setTimeout> | null = null;
  private modalOpener: HTMLElement | null = null;

  constructor(
    private router: Router
  ) { }
  ngOnInit(): void {
    this.loadPatients();
  }

  // ------------------------------
  // Patient data
  // ------------------------------

  loadPatients(): void {
    this.patients = this.inpatientService.listPatients();
  }

  get wards(): string[] {
    return [...new Set(this.patients.map(p => p.ward))].sort();
  }

  get filteredPatients(): InpatientPatient[] {

    const query = this.search.trim().toLowerCase();

    return this.patients.filter(patient => {

      if (
        this.selectedWard &&
        patient.ward !== this.selectedWard
      ) return false;

      if (
        this.selectedStatus &&
        patient.status !== this.selectedStatus
      ) return false;

      if (
        this.selectedAcuity &&
        patient.acuity !== this.selectedAcuity
      ) return false;

      if (!query) return true;

      return [
        patient.name,
        patient.id,
        patient.diagnosis,
        patient.ward,
        patient.room,
        patient.bed,
        this.roomBed(patient)
      ].some(value =>
        String(value ?? '').toLowerCase().includes(query)
      );
    });
  }

  get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.filteredPatients.length / this.PAGE_SIZE)
    );
  }

  get paginatedPatients(): InpatientPatient[] {

    const start = (this.currentPage - 1) * this.PAGE_SIZE;

    return this.filteredPatients.slice(
      start,
      start + this.PAGE_SIZE
    );
  }

  get paginationPages(): number[] {
    return Array.from(
      { length: this.totalPages },
      (_, index) => index + 1
    );
  }

  get recordStart(): number {
    return this.filteredPatients.length
      ? (this.currentPage - 1) * this.PAGE_SIZE + 1
      : 0;
  }

  get recordEnd(): number {
    return Math.min(
      this.currentPage * this.PAGE_SIZE,
      this.filteredPatients.length
    );
  }

  onSearchChange(): void {
    this.currentPage = 1;
  }

  onFilterChange(): void {
    this.currentPage = 1;
  }

  resetFilters(): void {
    this.search = '';
    this.selectedWard = '';
    this.selectedStatus = '';
    this.selectedAcuity = '';
    this.currentPage = 1;
  }

  changePage(page: number): void {
    if (page < 1 || page > this.totalPages) return;

    this.currentPage = page;
  }

  // ------------------------------
  // Formatting helpers
  // ------------------------------

  roomBed(patient: InpatientPatient): string {
    return `${patient.room} / ${patient.bed}`;
  }

  private parseDate(value: string): Date | null {

    if (!value) return null;

    const date = new Date(
      value.length === 10 ? value + 'T00:00:00' : value
    );

    return isNaN(date.getTime()) ? null : date;
  }

  formatDate(value: string): string {

    const date = this.parseDate(value);

    if (!date) return '—';

    const months = [
      'Jan', 'Feb', 'Mar', 'Apr',
      'May', 'Jun', 'Jul', 'Aug',
      'Sep', 'Oct', 'Nov', 'Dec'
    ];

    const day = String(date.getDate()).padStart(2, '0');

    return `${day}-${months[date.getMonth()]}-${date.getFullYear()}`;
  }

  formatDateTime(value: string | Date): string {

    const date = value instanceof Date
      ? value
      : this.parseDate(value);

    if (!date) return '—';

    let hours = date.getHours();

    const suffix = hours >= 12 ? 'PM' : 'AM';

    hours = hours % 12 || 12;

    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${this.formatDate(this.localIso(date))} ${String(hours).padStart(2, '0')}:${minutes} ${suffix}`;
  }

  private localIso(date: Date): string {

    const pad = (value: number) =>
      String(value).padStart(2, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  lengthOfStay(admittedOn: string): string {

    const admitted = this.parseDate(admittedOn);

    if (!admitted) return '—';

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    admitted.setHours(0, 0, 0, 0);

    const days = Math.max(
      0,
      Math.round(
        (today.getTime() - admitted.getTime()) / 86400000
      )
    );

    if (days === 0) return 'Admitted today';

    return `${days} ${days === 1 ? 'day' : 'days'}`;
  }

  getStatusTone(status: string): string {
    return this.STATUS_TONE[status] || 'blue';
  }

  getAcuityTone(acuity: string): string {
    return this.ACUITY_TONE[acuity] || 'blue';
  }

  // ------------------------------
  // Patient details modal
  // ------------------------------

  openDetails(patient: InpatientPatient, opener?: Event): void {

    this.selectedPatient =
      this.inpatientService.getPatient(patient.id);
    console.log('Selected Patient:', this.selectedPatient);

    if (!this.selectedPatient) return;

    this.detailPatientId = patient.id;

    this.modalOpener =
      opener?.currentTarget instanceof HTMLElement
        ? opener.currentTarget
        : null;

    this.showDetailModal = true;
  }

  closeDetailModal(): void {

    this.showDetailModal = false;

    this.selectedPatient = null;

    setTimeout(() => this.modalOpener?.focus(), 0);
  }

  // ------------------------------
  // Clinical status
  // ------------------------------

  updateClinicalStatus(newStatus: string): void {

    if (!this.detailPatientId || !this.selectedPatient) return;

    const patient =
      this.inpatientService.getPatient(this.detailPatientId);

    if (!patient) return;

    if (newStatus === patient.status) {
      this.showNotice(
        `Clinical status is already ${patient.status}.`
      );
      return;
    }

    const result = this.inpatientService.updateStatus(
      this.detailPatientId,
      newStatus,
      this.getCurrentAuthor(),
      this.localIso(new Date())
    );

    if (!result.ok) {
      this.showNotice('The status could not be updated.', true);
      return;
    }

    this.loadPatients();

    this.selectedPatient =
      this.inpatientService.getPatient(this.detailPatientId);

    this.showNotice(
      `${patient.name} clinical status updated to ${newStatus}.` +
      (result.persisted
        ? ''
        : ' Browser storage is unavailable, so this will be lost when the page is closed.'),
      !result.persisted
    );
  }

  // ------------------------------
  // Progress notes
  // ------------------------------

  openNoteForm(
    patient: InpatientPatient,
    fromDetail = false
  ): void {

    this.notePatientId = patient.id;
    this.noteReturnsToDetail = fromDetail;

    this.noteType = '';
    this.noteText = '';

    this.noteAuthor = this.getCurrentAuthor();
    this.noteTime = this.formatDateTime(new Date());

    this.clearNoteErrors();

    this.showNoteModal = true;
  }

  closeNoteModal(): void {

    this.showNoteModal = false;

    if (this.noteReturnsToDetail && this.detailPatientId) {

      const patient =
        this.inpatientService.getPatient(this.detailPatientId);

      this.noteReturnsToDetail = false;

      if (patient) {
        this.selectedPatient = patient;
        this.showDetailModal = true;
      }

      return;
    }

    setTimeout(() => this.modalOpener?.focus(), 0);
  }

  get noteCounter(): number {
    return this.noteText.length;
  }

  clearNoteErrors(): void {
    this.noteTypeError = '';
    this.noteTextError = '';
    this.noteFormError = '';
  }

  saveNote(): void {

    this.clearNoteErrors();

    let valid = true;

    if (!this.NOTE_TYPES.includes(this.noteType)) {
      this.noteTypeError = 'Select a note type.';
      valid = false;
    }

    const text = this.noteText.trim();

    if (!text) {
      this.noteTextError = 'Enter the progress note.';
      valid = false;
    } else if (text.length < 10) {
      this.noteTextError =
        'Progress note must be at least 10 characters.';
      valid = false;
    }

    if (!valid) return;

    const result = this.inpatientService.addNote(
      this.notePatientId,
      {
        type: this.noteType,
        text,
        author: this.noteAuthor,
        createdAt: this.localIso(new Date())
      }
    );

    if (!result.ok) {
      this.noteFormError =
        'The note could not be saved. Please try again.';
      return;
    }

    const patient =
      this.inpatientService.getPatient(this.notePatientId);

    this.loadPatients();

    this.showNoteModal = false;

    if (this.noteReturnsToDetail && patient) {
      this.selectedPatient = patient;
      this.showDetailModal = true;
    }

    this.noteReturnsToDetail = false;

    this.showNotice(
      `Note saved for ${patient?.name || 'patient'}.` +
      (result.persisted
        ? ''
        : ' Browser storage is unavailable, so it will be lost when this page is closed.'),
      !result.persisted
    );
  }

  // ------------------------------
  // Care activity
  // ------------------------------

  get careSummary(): any {

    if (!this.selectedPatient) return null;

    return this.inpatientService.getCareSummary(
      this.selectedPatient.id
    );
  }

  // ------------------------------
  // Navigation
  // ------------------------------
  manageCare(patientId: string): void {
    this.router.navigate(['doctor/inpatient-workflow'], {
      queryParams: {
        patient: patientId
      }
    });
  }
  openSelectedPatientWorkflow(): void {

    if (!this.detailPatientId) return;

    this.manageCare(this.detailPatientId);
  }

  // ------------------------------
  // Notifications
  // ------------------------------

  showNotice(message: string, warning = false): void {

    this.notice = message;
    this.noticeWarning = warning;

    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
    }

    this.noticeTimer = setTimeout(() => {
      this.notice = '';
    }, 6000);
  }

  private getCurrentAuthor(): string {
    return 'Doctor';
  }

  // ------------------------------
  // Modal keyboard handling
  // ------------------------------

  @HostListener('document:keydown.escape')
  onEscape(): void {

    if (this.showNoteModal) {
      this.closeNoteModal();
    } else if (this.showDetailModal) {
      this.closeDetailModal();
    }
  }

  ngOnDestroy(): void {

    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
    }
  }
}