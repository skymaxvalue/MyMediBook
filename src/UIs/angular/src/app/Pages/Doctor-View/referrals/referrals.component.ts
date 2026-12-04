
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  DEMO_APPOINTMENTS,
  DEMO_HOSPITALS,
  REFERRAL_SERVICES,
  REFERRAL_SPECIALISATIONS,
  DoctorReferral,
  DoctorSession,
  ReferralHospital,
  ReferralHistory,
  ReferralPatient,
  ReferralStatus,
  DoctorReferral1,

} from '../../../core/Models/front-office/doctor-dashboard.model';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  selector: "app-referrals",
  styleUrl: "./referrals.component.css",
  templateUrl: "./referrals.component.html",
})
export class ReferralsComponent implements OnInit {

  referralForm!: FormGroup;
  hospitalForm!: FormGroup;

  patientSearch = new FormControl('');
  hospitalSearch = new FormControl('');
  cityFilter = new FormControl('');
  specFilter = new FormControl('');

  // ---------------- DATA ----------------

  specialisations = REFERRAL_SPECIALISATIONS;
  services = REFERRAL_SERVICES;

  hospitals: ReferralHospital[] = [];
  patients: ReferralPatient[] = [];

  records: DoctorReferral1[] = [];
  drafts: DoctorReferral1[] = [];

  selectedPatient: ReferralPatient | null = null;
  selectedHospitalId = '';

  doctor: DoctorSession = {};
  doctorName = 'Not available';

  // ---------------- UI STATE ----------------

  activeTab: 'new' | 'records' = 'new';
  showPatientResults = false;

  showHospitalModal = false;
  showConfirmModal = false;
  showResultModal = false;
  showViewModal = false;

  editingId = '';
  viewId = '';

  notice = '';
  formError = '';

  confirmTitle = '';
  confirmIntro = '';
  confirmNote = '';
  confirmButtonText = 'Confirm';
  confirmAction: 'submit' | 'cancel' | null = null;
  confirmReferralId = '';

  resultTitle = 'Referral Submitted (Simulated)';
  resultId = '';

  selectedView: DoctorReferral1 | null = null;

  readonly storageKeys = {
    hospitals: 'hhDoctorReferalHospitalDirectory',
    selectedHospital: 'hhDoctorReferalSelectedHospital',
    records: 'hhDoctorReferalRecords',
    drafts: 'hhDoctorReferalDrafts'
  };

  readonly nextStatus: Record<string, ReferralStatus[]> = {
    Submitted: ['Accepted', 'Rejected'],
    Accepted: ['In Progress'],
    'In Progress': ['Completed']
  };

  nextStatuses: ReferralStatus[] = [];
  simulatedStatus = new FormControl<ReferralStatus | ''>('');

  constructor(private fb: FormBuilder) { }

  ngOnInit(): void {
    this.createForms();
    this.loadDoctor();
    this.loadPatients();
    this.loadData();
    this.loadSelectedHospital();

    this.hospitalSearch.valueChanges.subscribe(() => { });
    this.patientSearch.valueChanges.subscribe(() => {
      this.showPatientResults = true;
    });
  }

  // ---------------- FORM CREATION ----------------

  createForms(): void {
    this.referralForm = this.fb.group({
      specialisation: ['', Validators.required],
      service: [''],
      diagnosis: [''],
      urgency: ['Routine', Validators.required],
      reason: [''],
      summary: [''],
      notes: ['']
    });

    this.hospitalForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(120)]],
      address: ['', [Validators.required, Validators.maxLength(250)]],
      city: ['', [Validators.required, Validators.maxLength(80)]],
      phone: [
        '',
        [
          Validators.required,
          Validators.pattern(/^\+?[\d\s()\-]+$/),
          Validators.minLength(8)
        ]
      ],
      email: ['', [Validators.required, Validators.email]],
      specialisations: this.fb.control<string[]>([], Validators.required)
    });
  }

  // ---------------- DOCTOR ----------------

  loadDoctor(): void {
    try {
      const storedUser = localStorage.getItem('user');

      if (storedUser) {
        this.doctor = JSON.parse(storedUser);
      }

      this.doctorName = this.doctor.name || 'Not available';
    } catch {
      this.doctor = {};
      this.doctorName = 'Not available';
    }
  }

  get doctorDisplay(): DoctorSession {
    return this.doctor;
  }

  // ---------------- PATIENTS ----------------

  loadPatients(): void {
    const seen = new Set<string>();

    this.patients = DEMO_APPOINTMENTS
      .filter(patient => {
        const key = patient.name.trim().toLowerCase();

        if (seen.has(key)) {
          return false;
        }

        seen.add(key);
        return true;
      })
      .map((patient, index) => ({
        id: String((patient as any).id || (patient as any).patientId || `PAT-${index + 1}`),
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        contact: patient.mobile || '',
        weight: patient.weight,
        height: patient.height,
        bloodPressure: patient.bloodPressure,
        bloodSugar: patient.bloodSugar,
        purpose: patient.purpose
      }));
  }

  get filteredPatients(): ReferralPatient[] {
    const term = (this.patientSearch.value || '').trim().toLowerCase();

    return this.patients.filter(patient =>
      patient.name.toLowerCase().includes(term)
    );
  }

  selectPatient(patient: ReferralPatient): void {
    this.selectedPatient = { ...patient };
    this.patientSearch.setValue('');
    this.showPatientResults = false;
    this.formError = '';
  }

  clearPatient(): void {
    this.selectedPatient = null;
    this.patientSearch.setValue('');
    this.showPatientResults = true;
  }

  // ---------------- LOCAL STORAGE ----------------

  private readStorage<T>(key: string, fallback: T): T {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) as T : fallback;
    } catch {
      return fallback;
    }
  }

  private writeStorage(key: string, value: unknown): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  private loadData(): void {
    const storedHospitals = this.readStorage<ReferralHospital[]>(
      this.storageKeys.hospitals,
      []
    );

    this.hospitals = storedHospitals.length
      ? storedHospitals
      : DEMO_HOSPITALS.map(item => ({
        ...item,
        specialisations: [...item.specialisations]
      }));

    this.writeStorage(this.storageKeys.hospitals, this.hospitals);

    this.records = this.readStorage<DoctorReferral1[]>(
      this.storageKeys.records,
      []
    ).filter(item => item.status !== 'Draft');

    this.drafts = this.readStorage<DoctorReferral1[]>(
      this.storageKeys.drafts,
      []
    ).filter(item => item.status === 'Draft');
  }

  private loadSelectedHospital(): void {
    const storedId = localStorage.getItem(this.storageKeys.selectedHospital);

    this.selectedHospitalId =
      this.hospitals.some(item => item.id === storedId)
        ? storedId || ''
        : '';
  }

  private saveHospitals(): boolean {
    return this.writeStorage(this.storageKeys.hospitals, this.hospitals);
  }

  private saveRecords(): boolean {
    return this.writeStorage(this.storageKeys.records, this.records);
  }

  private saveDrafts(): boolean {
    return this.writeStorage(this.storageKeys.drafts, this.drafts);
  }

  // ---------------- HOSPITAL FILTERS ----------------

  get cities(): string[] {
    return [...new Set(this.hospitals.map(item => item.city))].sort();
  }

  get filteredHospitals(): ReferralHospital[] {
    const term = (this.hospitalSearch.value || '').trim().toLowerCase();
    const city = this.cityFilter.value || '';
    const spec = this.specFilter.value || '';

    return this.hospitals.filter(hospital =>
      (!term || hospital.name.toLowerCase().includes(term)) &&
      (!city || hospital.city === city) &&
      (!spec || hospital.specialisations.includes(spec))
    );
  }

  selectHospital(id: string): void {
    this.selectedHospitalId = id;
    localStorage.setItem(this.storageKeys.selectedHospital, id);
    this.formError = '';
  }

  clearFilters(): void {
    this.hospitalSearch.setValue('');
    this.cityFilter.setValue('');
    this.specFilter.setValue('');
  }

  get selectedHospital(): ReferralHospital | undefined {
    return this.hospitals.find(item => item.id === this.selectedHospitalId);
  }

  // ---------------- REFERRAL VALIDATION ----------------

  private validateReferral(mode: 'draft' | 'submit'): boolean {
    this.formError = '';

    if (!this.selectedPatient) {
      this.formError = 'Please select a patient.';
      return false;
    }

    const specialisation = this.referralForm.get('specialisation');

    if (!specialisation?.value) {
      specialisation?.markAsTouched();
      this.formError = 'Please select referral specialisation.';
      return false;
    }

    if (mode === 'submit') {
      const service = this.referralForm.get('service');
      const reason = this.referralForm.get('reason');

      if (!service?.value?.trim()) {
        service?.markAsTouched();
        this.formError = 'Please enter requested service.';
        return false;
      }

      if (!reason?.value?.trim()) {
        reason?.markAsTouched();
        this.formError = 'Please enter reason for referral.';
        return false;
      }

      if (!this.selectedHospitalId) {
        this.formError = 'Please select a receiving hospital.';
        return false;
      }
    }

    return true;
  }

  // ---------------- REFERRAL OBJECT ----------------

  private createReferralId(): string {
    const date = new Date();
    const stamp = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('');

    const all = [...this.records, ...this.drafts];

    let id = '';

    do {
      id = `REF-${stamp}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    } while (all.some((item: any) => item.id === id));

    return id;
  }

  private buildReferral(
    status: ReferralStatus,
    existing?: DoctorReferral1
  ): DoctorReferral1 {
    const now = new Date().toISOString();
    const form = this.referralForm.getRawValue();

    const patient: ReferralPatient = { ...this.selectedPatient! };

    const hospital = this.selectedHospital
      ? {
        id: this.selectedHospital.id,
        name: this.selectedHospital.name,
        city: this.selectedHospital.city,
        source: this.selectedHospital.source
      }
      : null;

    const history: ReferralHistory[] = existing
      ? [...existing.history]
      : [];

    return {
      id: existing?.id || this.createReferralId(),
      status,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      doctor: this.doctorName,
      patient,
      hospital,
      specialisation: form.specialisation,
      service: form.service || '',
      reason: form.reason || '',
      summary: form.summary || '',
      diagnosis: form.diagnosis || '',
      urgency: form.urgency === 'Urgent' ? 'Urgent' : 'Routine',
      notes: form.notes || '',
      history
    };
  }

  // ---------------- SAVE DRAFT ----------------

  saveDraft(): void {
    if (!this.validateReferral('draft')) {
      return;
    }

    const existing = this.drafts.find(item => item.id === this.editingId);

    const draft = this.buildReferral('Draft', existing);

    if (!existing) {
      draft.history.push({
        status: 'Draft',
        at: draft.createdAt,
        note: 'Draft saved.',
        simulated: false
      });
    }

    const previous = [...this.drafts];

    this.drafts = existing
      ? this.drafts.map(item => item.id === draft.id ? draft : item)
      : [...this.drafts, draft];

    if (!this.saveDrafts()) {
      this.drafts = previous;
      this.formError = 'Draft could not be saved in this browser.';
      return;
    }

    this.editingId = draft.id;
    this.notice = `Draft ${draft.id} saved. It has not been submitted.`;
  }

  // ---------------- SUBMIT REFERRAL ----------------

  requestSubmit(): void {
    if (!this.validateReferral('submit')) {
      return;
    }

    const form = this.referralForm.getRawValue();

    const duplicate = this.records.find((item: DoctorReferral1) =>
      item.status !== 'Cancelled' &&
      item.status !== 'Rejected' &&
      item.patient.name.toLowerCase() === this.selectedPatient!.name.toLowerCase() &&
      item.hospital?.id === this.selectedHospitalId &&
      item.specialisation === form.specialisation &&
      item.service === form.service &&
      item.reason === form.reason
    );

    if (duplicate) {
      this.formError = `A similar referral already exists (${duplicate.id}).`;
      return;
    }

    this.confirmTitle = 'Submit Referral?';
    this.confirmIntro = 'Please confirm the referral details before submission.';
    this.confirmNote = 'This submission is simulated locally. No real hospital will receive this referral.';
    this.confirmButtonText = 'Submit Referral';
    this.confirmAction = 'submit';
    this.showConfirmModal = true;
  }

  submitReferral(): void {
    const existing = this.drafts.find(item => item.id === this.editingId);
    const referral = this.buildReferral('Submitted', existing);

    referral.history.push({
      status: 'Submitted',
      at: new Date().toISOString(),
      note: 'Referral submitted locally for demonstration.',
      simulated: true
    });

    const previousRecords = [...this.records];
    const previousDrafts = [...this.drafts];

    this.records = [...this.records, referral];
    this.drafts = this.drafts.filter(item => item.id !== this.editingId);

    if (!this.saveRecords() || !this.saveDrafts()) {
      this.records = previousRecords;
      this.drafts = previousDrafts;
      this.formError = 'Referral could not be saved in this browser.';
      return;
    }

    this.resultId = referral.id;
    this.resultTitle = 'Referral Submitted (Simulated)';
    this.showConfirmModal = false;
    this.showResultModal = true;

    this.resetForm();
  }

  // ---------------- EDIT DRAFT ----------------

  editDraft(id: string): void {
    const draft = this.drafts.find(item => item.id === id);

    if (!draft) {
      return;
    }

    this.editingId = id;
    this.selectedPatient = { ...draft.patient };
    this.selectedHospitalId = draft.hospital?.id || '';

    this.referralForm.patchValue({
      specialisation: draft.specialisation,
      service: draft.service,
      diagnosis: draft.diagnosis,
      urgency: draft.urgency,
      reason: draft.reason,
      summary: draft.summary,
      notes: draft.notes
    });

    this.activeTab = 'new';
    this.notice = `Editing draft ${id}.`;
  }

  // ---------------- RESET FORM ----------------

  resetForm(): void {
    this.referralForm.reset({
      specialisation: '',
      service: '',
      diagnosis: '',
      urgency: 'Routine',
      reason: '',
      summary: '',
      notes: ''
    });

    this.selectedPatient = null;
    this.selectedHospitalId = '';
    this.editingId = '';
    this.formError = '';
    this.notice = '';

    localStorage.removeItem(this.storageKeys.selectedHospital);
  }

  // ---------------- HOSPITAL FORM ----------------

  openHospitalModal(): void {
    this.hospitalForm.reset({
      name: '',
      address: '',
      city: '',
      phone: '',
      email: '',
      specialisations: []
    });

    this.showHospitalModal = true;
  }

  toggleHospitalSpecialisation(value: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    const control = this.hospitalForm.get('specialisations') as FormControl<string[]>;

    const current = control.value || [];

    control.setValue(
      checked
        ? [...current, value]
        : current.filter(item => item !== value)
    );

    control.markAsTouched();
  }

  isHospitalSpecialisationSelected(value: string): boolean {
    const selected = this.hospitalForm.get('specialisations')?.value || [];
    return selected.includes(value);
  }

  saveHospital(): void {
    if (this.hospitalForm.invalid) {
      this.hospitalForm.markAllAsTouched();
      return;
    }

    const value = this.hospitalForm.getRawValue();

    const name = value.name.trim().replace(/\s+/g, ' ');
    const city = value.city.trim().replace(/\s+/g, ' ');

    const duplicate = this.hospitals.some(item =>
      item.name.toLowerCase() === name.toLowerCase() &&
      item.city.toLowerCase() === city.toLowerCase()
    );

    if (duplicate) {
      this.hospitalForm.get('name')?.setErrors({ duplicate: true });
      return;
    }

    const hospital: ReferralHospital = {
      id: `hosp-local-${Date.now().toString(36)}`,
      name,
      address: value.address.trim(),
      city,
      phone: value.phone.trim(),
      email: value.email.trim(),
      specialisations: value.specialisations || [],
      source: 'local'
    };

    const previous = [...this.hospitals];
    this.hospitals = [...this.hospitals, hospital];

    if (!this.saveHospitals()) {
      this.hospitals = previous;
      return;
    }

    this.showHospitalModal = false;
    this.clearFilters();
    this.notice = `${name} was added as a local, unverified demo entry.`;
  }

  // ---------------- RECORDS ----------------

  get allReferrals(): DoctorReferral1[] {
    return [...this.drafts, ...this.records]
      .sort((a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }

  get recordCount(): number {
    return this.allReferrals.length;
  }

  getStatusClass(status: string): string {
    const classes: Record<string, string> = {
      Draft: 'draft',
      Submitted: 'submitted',
      Accepted: 'accepted',
      Rejected: 'rejected',
      'In Progress': 'progress',
      Completed: 'done',
      Cancelled: 'cancelled'
    };

    return classes[status] || '';
  }

  formatDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return '---';
    }

    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  // ---------------- VIEW REFERRAL ----------------

  openView(item: DoctorReferral1): void {
    this.selectedView = item;
    this.viewId = item.id;

    this.nextStatuses = this.nextStatus[item.status] || [];
    this.simulatedStatus.setValue(this.nextStatuses[0] || '');

    this.showViewModal = true;
  }

  // ---------------- SIMULATED STATUS ----------------

  applySimulatedStatus(): void {
    const record = this.records.find(item => item.id === this.viewId);
    const status = this.simulatedStatus.value as ReferralStatus;

    if (!record || !this.nextStatuses.includes(status)) {
      return;
    }

    const now = new Date().toISOString();

    record.status = status;
    record.updatedAt = now;
    record.history.push({
      status,
      at: now,
      note: 'Simulated status update for demonstration. Not a hospital acknowledgement.',
      simulated: true
    });

    this.saveRecords();
    this.selectedView = record;
    this.nextStatuses = this.nextStatus[record.status] || [];
    this.simulatedStatus.setValue(this.nextStatuses[0] || '');
  }

  // ---------------- CANCEL REFERRAL ----------------

  requestCancel(id: string): void {
    const item = this.allReferrals.find(entry => entry.id === id);

    if (!item || !['Draft', 'Submitted'].includes(item.status)) {
      return;
    }

    this.confirmReferralId = id;
    this.confirmTitle = 'Cancel this referral?';
    this.confirmIntro = `Referral ${id} will be marked Cancelled.`;
    this.confirmNote = 'This only updates the local record. No hospital is notified.';
    this.confirmButtonText = 'Cancel Referral';
    this.confirmAction = 'cancel';
    this.showConfirmModal = true;
  }

  cancelReferral(id: string): void {
    const now = new Date().toISOString();

    const draft = this.drafts.find(item => item.id === id);

    if (draft) {
      const cancelled: DoctorReferral1 = {
        ...draft,
        status: 'Cancelled',
        updatedAt: now,
        history: [
          ...draft.history,
          {
            status: 'Cancelled',
            at: now,
            note: 'Cancelled by the doctor. Local record only.',
            simulated: false
          }
        ]
      };

      this.records = [...this.records, cancelled];
      this.drafts = this.drafts.filter(item => item.id !== id);

      this.saveRecords();
      this.saveDrafts();

      if (this.editingId === id) {
        this.resetForm();
      }
    } else {
      const record = this.records.find(item => item.id === id);

      if (!record || !['Draft', 'Submitted'].includes(record.status)) {
        return;
      }

      record.status = 'Cancelled';
      record.updatedAt = now;
      record.history.push({
        status: 'Cancelled',
        at: now,
        note: 'Cancelled by the doctor. Local record only.',
        simulated: false
      });

      this.saveRecords();
    }

    this.showConfirmModal = false;
    this.notice = `Referral ${id} was cancelled.`;
  }

  // ---------------- CONFIRM ACTION ----------------

  confirm(): void {
    const action = this.confirmAction;
    const id = this.confirmReferralId;

    this.showConfirmModal = false;
    this.confirmAction = null;

    if (action === 'submit') {
      this.submitReferral();
    } else if (action === 'cancel') {
      this.cancelReferral(id);
    }
  }

  closeModals(): void {
    this.showHospitalModal = false;
    this.showConfirmModal = false;
    this.showResultModal = false;
    this.showViewModal = false;
  }

  showRecords(): void {
    this.showResultModal = false;
    this.activeTab = 'records';
  }
}
