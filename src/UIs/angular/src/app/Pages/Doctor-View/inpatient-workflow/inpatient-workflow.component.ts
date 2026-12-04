
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DoctorService } from 'src/app/core/Services/doctor/doctor.service';


@Component({
  imports: [CommonModule, FormsModule],
  selector: "app-inpatient-workflow",
  styleUrl: "./inpatient-workflow.component.css",
  templateUrl: "./inpatient-workflow.component.html",
})
export class InpatientWorkflowComponent implements OnInit {

  patientId = '';
  patient: any = null;
  care: any = null;

  activeStage = 1;
  message = '';

  roundType: 'physician' | 'nursing' = 'physician';

  roundForm: any = {
    roundDate: this.today(),
    roundTime: '',
    providerName: '',
    subjective: '',
    assessment: '',
    plan: '',
    patientStatus: '',
    interventions: '',
    response: ''
  };

  coordinationForm: any = {
    expectedDischarge: '',
    disposition: 'Home',
    living: '',
    homeSupport: '',
    transportRequired: 'No',
    transportMode: '',
    caregiverName: '',
    caregiverRel: ''
  };

  mdtForm: any = {
    reviewAt: '',
    progress: '',
    condition: 'Stable',
    barrierNotes: '',
    targetDischarge: '',
    outstandingReq: ''
  };

  readinessForm: any = {
    determination: 'Not determined',
    reviewingPhysician: '',
    summary: ''
  };

  dischargeForm: any = {
    dischargeDate: this.today(),
    dischargeSummary: '',
    medications: '',
    followUp: '',
    authorizedBy: ''
  };

  readonly stages = [
    'Daily Rounds',
    'Care Coordination',
    'Multidisciplinary Round',
    'Discharge Readiness',
    'Discharge'
  ];

  constructor(
    private doctorService: DoctorService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      this.patientId = params.get('patient') || '';

      if (!this.patientId) {
        this.message = 'Patient ID not found.';
        return;
      }

      this.loadPatientWorkflow();
    });
  }

  private today(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  loadPatientWorkflow(): void {
    this.patient = this.doctorService.getPatient(this.patientId);

    if (!this.patient) {
      this.message = 'Patient not found.';
      return;
    }

    this.care = this.doctorService.getCare(this.patientId);

    // Safe default structure
    if (!this.care) {
      this.care = {
        rounds: [],
        coordination: null,
        mdt: [],
        readiness: [],
        discharge: null
      };
    }

    this.care.rounds ??= [];
    this.care.mdt ??= [];
    this.care.readiness ??= [];
  }

  selectStage(stage: number): void {
    this.activeStage = stage;
    this.message = '';
  }

  saveCare(): boolean {
    const saved = this.doctorService.saveWorkflow(
      this.patientId,
      this.care
    );

    this.message = saved
      ? 'Workflow saved successfully.'
      : 'Unable to save workflow.';

    return saved;
  }

  addRound(): void {
    if (!this.roundForm.providerName.trim()) {
      this.message = 'Please enter provider name.';
      return;
    }

    if (!this.roundForm.roundDate) {
      this.message = 'Please select round date.';
      return;
    }

    const existingRounds = this.care.rounds.filter(
      (round: any) => round.type === this.roundType
    );

    if (existingRounds.length >= 3) {
      this.message = `Maximum 3 ${this.roundType} rounds are allowed.`;
      return;
    }

    const round = {
      id: `ROUND-${Date.now()}`,
      patientId: this.patientId,
      type: this.roundType,
      number: existingRounds.length + 1,
      status: 'saved',
      createdAt: new Date().toISOString(),
      values: { ...this.roundForm }
    };

    this.care.rounds.push(round);

    if (this.saveCare()) {
      this.roundForm = {
        roundDate: this.today(),
        roundTime: '',
        providerName: '',
        subjective: '',
        assessment: '',
        plan: '',
        patientStatus: '',
        interventions: '',
        response: ''
      };
    }
  }

  saveCoordination(): void {
    this.care.coordination = {
      patientId: this.patientId,
      updatedAt: new Date().toISOString(),
      values: { ...this.coordinationForm }
    };

    this.saveCare();
  }

  addMdtRound(): void {
    if (!this.mdtForm.progress.trim()) {
      this.message = 'Please enter MDT progress.';
      return;
    }

    this.care.mdt.push({
      id: `MDT-${Date.now()}`,
      patientId: this.patientId,
      createdAt: new Date().toISOString(),
      values: { ...this.mdtForm },
      actions: []
    });

    if (this.saveCare()) {
      this.mdtForm = {
        reviewAt: '',
        progress: '',
        condition: 'Stable',
        barrierNotes: '',
        targetDischarge: '',
        outstandingReq: ''
      };
    }
  }

  saveReadiness(): void {
    this.care.readiness.push({
      id: `READY-${Date.now()}`,
      patientId: this.patientId,
      createdAt: new Date().toISOString(),
      determination: this.readinessForm.determination,
      reviewingPhysician: this.readinessForm.reviewingPhysician,
      summary: this.readinessForm.summary,
      items: []
    });

    this.saveCare();
  }

  saveDischarge(): void {
    if (!this.dischargeForm.dischargeSummary.trim()) {
      this.message = 'Please enter discharge summary.';
      return;
    }

    this.care.discharge = {
      patientId: this.patientId,
      finalizedAt: new Date().toISOString(),
      ...this.dischargeForm
    };

    this.saveCare();
  }

  goBack(): void {
    this.router.navigate(['/doctor-inpatient']);
  }

  printDischarge(): void {
    window.print();
  }
}