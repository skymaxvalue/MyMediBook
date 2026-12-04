import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  DoctorAppointment,
  DoctorReferral,
  DEMO_APPOINTMENTS,
  DEMO_REFERRALS,
  PatientTest,
  PatientHistory,
  ReferralDoctor,
  PatientDraft
} from 'src/app/core/Models/front-office/doctor-dashboard.model';


import { DoctorService } from 'src/app/core/Services/doctor/doctor.service';

type PatientTab = 'info' | 'observation' | 'tests' | 'history' | 'referrals';
type ModalType = 'test' | 'doctor' | 'complete' | 'history' | null;



@Component({
  imports: [CommonModule, FormsModule],
  selector: "app-doctor-patient",
  styleUrl: "./doctor-patient.component.css",
  templateUrl: "./doctor-patient.component.html",
})
export class DoctorPatientComponent implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private doctorService = inject(DoctorService);

  tabs: { key: PatientTab; label: string }[] = [
    { key: 'info', label: 'Patient Info' },
    { key: 'observation', label: 'Observation and Prescription' },
    { key: 'tests', label: 'Tests and Scans' },
    { key: 'history', label: 'History' },
    { key: 'referrals', label: 'Referrals' }
  ];

  activeTab: PatientTab = 'info';
  modalType: ModalType = null;

  notice = '';

  patient: DoctorAppointment = {
    time: '',
    name: '',
    age: 0,
    gender: '',
    status: 'Waiting',
    compliance: '---'
  };

  observation = '';
  treatment = '';
  suggestion = '';
  prescription = '';

  tests: PatientTest[] = [];
  history: PatientHistory[] = [];

  referrals: DoctorReferral[] = [];

  doctors: ReferralDoctor[] = [];

  specialisations: string[] = [];
  selectedSpecialisation = '';

  selectedDoctor: ReferralDoctor | null = null;
  detailDoctor: ReferralDoctor | null = null;
  selectedHistory: PatientHistory | null = null;

  referralProcedure = '';
  referralError = '';

  testName = '';
  testDate = this.todayIso();
  testNotes = '';

  testNameError = '';
  testDateError = '';

  private readonly demoTests: PatientTest[] = [
    {
      name: 'Complete Blood Count (CBC)',
      date: '03-11-2026',
      result: 'Awaiting result',
      status: 'Requested'
    },
    {
      name: 'Fasting Blood Sugar',
      date: '03-11-2026',
      result: '98 mg/dL',
      status: 'Completed'
    }
  ];

  private readonly demoHistory: PatientHistory[] = [
    {
      date: '20-02-2025 11:00 AM',
      doctor: 'Dr. Kumaravel',
      purpose: 'Routine follow-up',
      weight: '68 kg',
      height: '172 cm',
      bloodPressure: '120/80 mmHg',
      bloodSugar: '98 mg/dL',
      observation: 'No new complaints reported. Vitals are stable.',
      treatment: 'Continue the current management plan.',
      suggestion: 'Maintain regular exercise and a balanced diet.',
      prescription: 'Vitamin D3 60,000 IU once weekly for 8 weeks.'
    },
    {
      date: '29-11-2024 09:30 AM',
      doctor: 'Dr. Morgan Maxwell',
      purpose: 'General consultation',
      weight: '69 kg',
      height: '172 cm',
      bloodPressure: '126/82 mmHg',
      bloodSugar: '104 mg/dL',
      observation: 'Mild fatigue and occasional headaches.',
      treatment: 'Rest and adequate hydration.',
      suggestion: 'Monitor blood pressure at home.',
      prescription: 'Paracetamol 500 mg as needed.'
    }
  ];

  private readonly doctorDirectory: ReferralDoctor[] = [
    {
      name: 'Dr. Morgan Maxwell',
      specialisation: 'Cardiology',
      address: 'Health Haven Medical Center',
      phone: '+91 98400 11101',
      email: 'morgan.maxwell@example.com',
      hours: 'Mon–Fri, 9:00 AM – 1:00 PM'
    },
    {
      name: 'Dr. Anitha Raman',
      specialisation: 'Cardiology',
      address: 'Health Haven Medical Center',
      phone: '+91 98400 11102',
      email: 'anitha.raman@example.com',
      hours: 'Mon–Fri, 9:00 AM – 1:00 PM'
    },
    {
      name: 'Dr. Priya Nair',
      specialisation: 'Dermatology',
      address: 'Health Haven Medical Center',
      phone: '+91 98400 11103',
      email: 'priya.nair@example.com',
      hours: 'Mon–Fri, 9:00 AM – 1:00 PM'
    },
    {
      name: 'Dr. Lakshmi Venkat',
      specialisation: 'Endocrinology',
      address: 'Health Haven Medical Center',
      phone: '+91 98400 11104',
      email: 'lakshmi.venkat@example.com',
      hours: 'Mon–Fri, 9:00 AM – 1:00 PM'
    },
    {
      name: 'Dr. Suresh Iyer',
      specialisation: 'ENT',
      address: 'Health Haven Medical Center',
      phone: '+91 98400 11105',
      email: 'suresh.iyer@example.com',
      hours: 'Mon–Fri, 9:00 AM – 1:00 PM'
    },
    {
      name: 'Dr. Kumaravel',
      specialisation: 'General Medicine',
      address: 'Health Haven Medical Center',
      phone: '+91 98400 11106',
      email: 'kumaravel@example.com',
      hours: 'Mon–Fri, 9:00 AM – 1:00 PM'
    },
    {
      name: 'Dr. Arvind Pillai',
      specialisation: 'Neurology',
      address: 'Health Haven Medical Center',
      phone: '+91 98400 11107',
      email: 'arvind.pillai@example.com',
      hours: 'Mon–Fri, 9:00 AM – 1:00 PM'
    },
    {
      name: 'Dr. Vikram Shetty',
      specialisation: 'Orthopaedics',
      address: 'Health Haven Medical Center',
      phone: '+91 98400 11108',
      email: 'vikram.shetty@example.com',
      hours: 'Mon–Fri, 9:00 AM – 1:00 PM'
    }
  ];

  ngOnInit(): void {

    this.doctors = this.doctorDirectory;

    this.specialisations = [
      ...new Set(this.doctors.map(d => d.specialisation))
    ].sort();

    this.loadPatient();
  }

  // Patient

  private loadPatient(): void {

    const patientName =
      this.route.snapshot.queryParamMap.get('patient');

    // Existing demo data is used as fallback.
    const appointments = DEMO_APPOINTMENTS;

    const selectedPatient = patientName
      ? appointments.find(p => p.name === patientName)
      : appointments[0];

    if (selectedPatient) {
      this.patient = { ...selectedPatient };
    }

    this.loadDraft();
    this.loadPatientRecords();
  }

  // Records

  private loadPatientRecords(): void {

    this.tests = this.demoTests.map(item => ({ ...item }));

    this.history = this.demoHistory.map(item => ({ ...item }));

    this.referrals = DEMO_REFERRALS.filter(
      item => item.patient === this.patient.name
    ).map(item => ({ ...item }));
  }

  // Tabs

  get currentTabIndex(): number {
    return this.tabs.findIndex(tab => tab.key === this.activeTab);
  }

  selectTab(tab: PatientTab): void {
    this.activeTab = tab;
  }

  previousTab(): void {
    if (this.currentTabIndex > 0) {
      this.activeTab = this.tabs[this.currentTabIndex - 1].key;
    }
  }

  nextTab(): void {

    if (this.currentTabIndex < this.tabs.length - 1) {
      this.activeTab = this.tabs[this.currentTabIndex + 1].key;
    } else {
      this.completeConsultation();
    }
  }

  // Draft

  saveDraft(): void {

    const draft: PatientDraft = {
      observation: this.observation,
      treatment: this.treatment,
      suggestion: this.suggestion,
      prescription: this.prescription
    };

    sessionStorage.setItem(
      this.draftKey(),
      JSON.stringify(draft)
    );

    this.showNotice('Draft saved successfully.');
  }

  private loadDraft(): void {

    const saved = sessionStorage.getItem(this.draftKey());

    if (!saved) return;

    try {

      const draft: PatientDraft = JSON.parse(saved);

      this.observation = draft.observation || '';
      this.treatment = draft.treatment || '';
      this.suggestion = draft.suggestion || '';
      this.prescription = draft.prescription || '';

    } catch {
      console.error('Unable to load patient draft.');
    }
  }

  private draftKey(): string {
    return `doctorPatientDraft_${this.patient.name}`;
  }

  // Tests

  openAddTest(): void {

    this.testName = '';
    this.testDate = this.todayIso();
    this.testNotes = '';

    this.testNameError = '';
    this.testDateError = '';

    this.modalType = 'test';
  }

  addTest(): void {

    this.testNameError = this.testName.trim()
      ? ''
      : 'Enter test name.';

    this.testDateError = this.testDate
      ? ''
      : 'Select test date.';

    if (this.testNameError || this.testDateError) return;

    this.tests.push({
      name: this.testName.trim(),
      date: this.formatDisplayDate(this.testDate),
      result: 'Awaiting result',
      status: 'Requested',
      notes: this.testNotes
    });

    this.closeModal();
    this.showNotice('Test added successfully.');
  }

  // Referral

  get filteredDoctors(): ReferralDoctor[] {

    return this.selectedSpecialisation
      ? this.doctors.filter(
        d => d.specialisation === this.selectedSpecialisation
      )
      : this.doctors;
  }

  chooseDoctor(doctor: ReferralDoctor): void {
    this.selectedDoctor = doctor;
    this.referralError = '';
  }

  openDoctorDetails(doctor: ReferralDoctor): void {
    this.detailDoctor = doctor;
    this.modalType = 'doctor';
  }

  referPatient(): void {

    if (!this.selectedDoctor) {
      this.referralError = 'Please select a doctor.';
      return;
    }

    const referral: DoctorReferral = {
      patient: this.patient.name,
      receivingDoctor: this.selectedDoctor.name,
      department: this.selectedDoctor.specialisation,
      status: 'Pending'
    };

    this.referrals.push(referral);

    this.selectedDoctor = null;
    this.referralProcedure = '';
    this.referralError = '';

    this.showNotice('Referral created successfully.');
  }

  // History

  openHistoryDetails(item: PatientHistory): void {
    this.selectedHistory = item;
    this.modalType = 'history';
  }

  // Consultation

  completeConsultation(): void {
    this.saveDraft();
    this.modalType = 'complete';
  }

  goToAppointments(): void {

    this.closeModal();

    this.router.navigate(['/doctor/dashboard'], {
      queryParams: { tab: 'appointments' }
    });
  }

  // Modal

  closeModal(): void {
    this.modalType = null;
  }

  // Notice

  showNotice(message: string): void {
    this.notice = message;
  }

  // Helpers

  private todayIso(): string {

    const date = new Date();

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0')
    ].join('-');
  }

  private formatDisplayDate(date: string): string {

    const [year, month, day] = date.split('-');

    return `${day}-${month}-${year}`;
  }

  trackByIndex(index: number): number {
    return index;
  }


}