import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
  inject,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormsModule } from "@angular/forms";

import { CommonFacade } from "../../../Store/Common/common.facade";
import { SharedPatientSearchComponent } from "../../../shared/Components/shared-patient-search/shared-patient-search.component";
import { LoadStatus } from "../../../utils/enum/load-status.enum";
import { PatientProfileResult } from "../../../core/Models/common/search-patient.model";
import { PatientSearchRequest } from "../../../core/Models/common/search-patient-profiles.model";

import { DoctorFacade } from "../../../Store/Doctor/doctor.facade";
import { DoctorModelDto } from "../../../core/Models/doctor/doctor-detail.model";
import { CreateLabOrderRequest, LabTest, SpecimenType } from "./model/lab-service.model";
import { LabServiceFacade } from "./store/lab-service.facade";

interface LabDraft {
  draftId: string;
  status: string;
  savedAt: string;
  patientId: string;
  patientName: string;
  mrn: string;
  specimen: string;
  tests: string[];
  priority: string;
  providerName: string;
  npi: string;
  collectionDateTime: string;
  collectedBy: string;
  clinicalNotes: string;
}

@Component({
  selector: "app-lab-service",
  standalone: true,
  imports: [CommonModule, FormsModule, SharedPatientSearchComponent],
  templateUrl: "./lab-services.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ["./lab-services.component.css"],
})
export class LabServiceComponent implements OnInit {
  /* =========================
     STORAGE KEYS
  ========================== */

  private readonly DRAFTS_KEY = "labServiceDrafts_v1";

  /* =========================
     PATIENT SEARCH (shared component)
  ========================== */

  private readonly commonFacade = inject(CommonFacade);

  // Patient/SearchPatientProfiles results (one row per patient profile)
  patientProfiles$ = this.commonFacade.searchedpatientsProfiles$;
  isSearching$ = this.commonFacade.patientSearchLoadingStatus$;
  readonly LoadStatus = LoadStatus;

  /** Selected profile (PatientProfile.ProfileId). */
  selectedPatientId: string | null = null;
  /** Account that owns the selected profile (PatientProfile.PatientId). */
  selectedPatientAccountId: number | null = null;

  /* =========================
     PATIENT INFORMATION
  ========================== */

  patientFirstName = "";
  patientLastName = "";
  patientDob = "";
  patientGender = "";
  patientMrn = "";
  patientInsurance = "";
  patientMemberId = "";

  /* =========================
     SPECIMEN
  ========================== */

  /** Specimen types from Lab/GetSpecimenTypes (value = Specimen_Type_ID). */
  specimenTypes: SpecimenType[] = [];
  specimenTypesLoading = false;
  specimenTypesError = "";

  selectedSpecimen: number | null = null;

  /* =========================
     SPECIMEN DETAILS
  ========================== */

  collectionDateTime = "";
  collectedBy = "";

  /* =========================
     TESTS
  ========================== */

  private readonly labFacade = inject(LabServiceFacade);
  // The app runs without zone.js: values set from a plain subscription need markForCheck().
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  /** Tests from Lab/GetLabTestComponents. */
  tests: LabTest[] = [];
  testsLoading = false;
  testsError = "";

  customTests = "";

  /* =========================
     PRIORITY
  ========================== */

  priorities = [
    {
      value: "routine",
      label: "Routine",
      duration: "24–48 hrs",
      icon: "assets/images/front-office/images/priority-routine-blue.png",
    },
    {
      value: "urgent",
      label: "Urgent",
      duration: "4–8 hrs",
      icon: "assets/images/front-office/images/priority-urgent-red.png",
    },
    {
      value: "stat",
      label: "STAT",
      duration: "< 1 hr",
      icon: "assets/images/front-office/images/priority-stat-amber.png",
    },
  ];

  selectedPriority = "";

  /* =========================
     ORDERED BY
  ========================== */

  providerName = "";

  /* =========================
     PHYSICIAN SEARCH DROPDOWN
     Doctors from Doctor/GetDoctorSpecialityList (DoctorFacade, as on Next in Queue).
  ========================== */

  private readonly doctorFacade = inject(DoctorFacade);
  private readonly elementRef = inject(ElementRef);

  /** Doctors matching the search, one entry per doctor. */
  doctorOptions: DoctorModelDto[] = [];
  selectedDoctorId: number | null = null;
  doctorSearchText = "";
  isDoctorDropdownOpen = false;
  providerLocation = "";
  department = "";

  /** Departments of the hospital's doctors (Doctor/GetDoctorList). */
  departments: string[] = [];
  contactPhone = "";
  resultDelivery = "Print / Pickup";
  clinicalNotes = "";

  /* =========================
     MODALS
  ========================== */

  showDraftModal = false;
  showReviewModal = false;
  showSuccessModal = false;

  draftId = "";
  requestId = "";

  /** Lab/CreateLabOrder in progress, and why the last attempt failed. */
  submitting = false;
  submitError = "";

  /* =========================
     INIT
  ========================== */

  ngOnInit(): void {
    this.bindLabStore();
    this.loadLabTests();
    this.loadSpecimenTypes();
    this.loadDoctors();
  }

  /* =========================
     LAB STORE (LabServiceFacade)
  ========================== */

  private bindLabStore(): void {
    // Clear any outcome left from an earlier visit to the page.
    this.labFacade.reset();

    // Tile selection is form state: each test gets its own copy with selected = false.
    this.labFacade.labTests$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((tests) => {
      this.tests = (tests ?? []).map((test) => ({ ...test, selected: false }));
      this.cdr.markForCheck();
    });
    this.labFacade.isLoadingLabTests$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((loading) => {
      this.testsLoading = loading;
      this.cdr.markForCheck();
    });
    this.labFacade.labTestsError$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((error) => {
      this.testsError = error ?? "";
      this.cdr.markForCheck();
    });

    this.labFacade.specimenTypes$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((types) => {
      this.specimenTypes = types ?? [];
      this.cdr.markForCheck();
    });
    this.labFacade.isLoadingSpecimenTypes$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((loading) => {
        this.specimenTypesLoading = loading;
        this.cdr.markForCheck();
      });
    this.labFacade.specimenTypesError$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((error) => {
        this.specimenTypesError = error ?? "";
        this.cdr.markForCheck();
      });

    this.labFacade.isSubmitting$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((submitting) => {
      this.submitting = submitting;
      this.cdr.markForCheck();
    });
    this.labFacade.createdOrderId$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((orderId) => {
      if (orderId === null) return;
      // LAB_ORDER.Order_ID from the database, shown as LAB-000123.
      this.requestId = orderId ? `LAB-${String(orderId).padStart(6, "0")}` : "—";
      this.showReviewModal = false;
      this.showSuccessModal = true;
      this.labFacade.clearLabOrderResult();
      this.cdr.markForCheck();
    });
    this.labFacade.error$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((error) => {
      // The interceptor already toasts API errors; keep the reason in the popup too.
      if (error) {
        this.submitError = error;
        this.cdr.markForCheck();
      }
    });
  }

  /* =========================
     PHYSICIAN SEARCH DROPDOWN
  ========================== */

  private loadDoctors(): void {
    // The search term lives in the shared doctor store: start from the full list.
    this.doctorFacade.filterDoctors("");
    this.doctorFacade.getDoctorList();

    // Department options: every department that has a doctor, whatever the search.
    this.doctorFacade.getDoctorList$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((specialities) => {
        const names = new Set<string>();
        for (const speciality of specialities ?? []) {
          for (const doctor of speciality?.doctors ?? []) {
            const name = doctor?.department?.trim();
            if (name) names.add(name);
          }
        }
        this.departments = [...names].sort((a, b) => a.localeCompare(b));
        this.cdr.markForCheck();
      });

    this.doctorFacade.filteredDoctors$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((doctors) => {
        // The API returns one row per doctor and speciality; list each doctor once.
        const byId = new Map<number, DoctorModelDto>();
        for (const doctor of doctors ?? []) {
          if (doctor?.associateId && doctor.name && !byId.has(doctor.associateId)) {
            byId.set(doctor.associateId, doctor);
          }
        }
        this.doctorOptions = [...byId.values()];
        this.cdr.markForCheck();
      });
  }

  onDoctorSearch(value: string): void {
    this.doctorSearchText = value;
    this.isDoctorDropdownOpen = true;

    // Typing over a chosen doctor clears the choice until one is picked again.
    if (this.selectedDoctorId !== null) {
      this.selectedDoctorId = null;
      this.providerName = "";
      this.department = "";
    }

    this.doctorFacade.filterDoctors(value);
  }

  openDoctorDropdown(): void {
    this.isDoctorDropdownOpen = true;
    this.doctorFacade.filterDoctors(this.selectedDoctorId !== null ? "" : this.doctorSearchText);
  }

  toggleDoctorDropdown(): void {
    if (this.isDoctorDropdownOpen) {
      this.isDoctorDropdownOpen = false;
    } else {
      this.openDoctorDropdown();
    }
  }

  selectDoctor(doctor: DoctorModelDto): void {
    this.selectedDoctorId = doctor.associateId;
    this.providerName = doctor.name;
    this.doctorSearchText = doctor.name;
    this.isDoctorDropdownOpen = false;

    // Department follows the chosen physician.
    const department = doctor.department?.trim() ?? "";
    if (department && !this.departments.includes(department)) {
      this.departments = [...this.departments, department];
    }
    this.department = department;

    this.doctorFacade.filterDoctors("");
  }

  clearDoctor(): void {
    this.selectedDoctorId = null;
    this.providerName = "";
    this.department = "";
    this.doctorSearchText = "";
    this.isDoctorDropdownOpen = false;
    this.doctorFacade.filterDoctors("");
  }

  @HostListener("document:click", ["$event"])
  onDocumentClick(event: MouseEvent): void {
    const wrapper = this.elementRef.nativeElement.querySelector(".ls-doctor-select");
    if (this.isDoctorDropdownOpen && wrapper && !wrapper.contains(event.target as Node)) {
      this.isDoctorDropdownOpen = false;
    }
  }

  /* =========================
     SPECIMEN TYPES (API)
  ========================== */

  loadSpecimenTypes(): void {
    this.labFacade.loadSpecimenTypes();
  }

  /* =========================
     LAB TESTS (API)
  ========================== */

  loadLabTests(): void {
    this.labFacade.loadLabTests();
  }

  /* =========================
     PATIENT SEARCH HANDLERS
  ========================== */

  // Uses Patient/SearchPatientProfiles (same as prescription refill): { name, dob, mobileNo }
  searchPatientRequest(payload: PatientSearchRequest): void {
    this.commonFacade.searchPatientProfiles({
      name: payload.name ?? null,
      dob: payload.dob ?? null,
      mobileNo: payload.mobileNo || null,
    });
  }

  clearPatientSearch(): void {
    this.commonFacade.clearPatientSearch();
  }

  onProfileSelected(patient: PatientProfileResult): void {
    if (!patient) return;

    this.selectedPatientId = String(patient.profileId);
    this.selectedPatientAccountId = patient.patientId ?? null;

    this.patientFirstName = patient.firstName ?? "";
    this.patientLastName = patient.lastName ?? "";
    this.patientDob = this.toIsoDate(patient.dateOfBirth);
    this.patientGender = patient.gender ?? "";
    this.patientMrn = patient.patientRefNo ?? "";

    // The profile search doesn't return insurance details yet.
    this.patientInsurance = "";
    this.patientMemberId = "";
  }

  onSwitchPatientProfile(): void {
    this.clearPatient();
  }

  /** Profile search returns "MM/dd/yyyy HH:mm:ss"; date inputs need "yyyy-MM-dd". */
  private toIsoDate(value: string | null | undefined): string {
    if (!value) return "";
    const s = String(value).trim();

    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);

    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) {
      const [, mm, dd, yyyy] = m;
      return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
    }

    return "";
  }

  /* =========================
     CLEAR PATIENT
  ========================== */

  clearPatient(): void {
    this.selectedPatientId = null;
    this.selectedPatientAccountId = null;

    this.patientFirstName = "";
    this.patientLastName = "";
    this.patientDob = "";
    this.patientGender = "";
    this.patientMrn = "";
    this.patientInsurance = "";
    this.patientMemberId = "";
  }

  selectSpecimen(value: number): void {
    this.selectedSpecimen = value;
  }

  /* =========================
     TEST
  ========================== */

  toggleTest(test: LabTest): void {
    test.selected = !test.selected;
  }

  getSelectedTests(): string[] {
    return this.tests.filter((test) => test.selected).map((test) => test.name);
  }

  /* =========================
     PRIORITY
  ========================== */

  selectPriority(value: string): void {
    this.selectedPriority = value;
  }

  getSelectedPriorityLabel(): string {
    const priority = this.priorities.find((p) => p.value === this.selectedPriority);

    return priority ? priority.label : "";
  }

  getSelectedSpecimenLabel(): string {
    const specimen = this.specimenTypes.find((s) => s.value === this.selectedSpecimen);

    return specimen ? specimen.label : "";
  }

  /* =========================
     VALIDATE PATIENT
  ========================== */

  private hasPatient(): boolean {
    return !!this.selectedPatientId;
  }

  /* =========================
     DRAFT
  ========================== */

  saveDraft(): void {
    if (!this.hasPatient()) {
      alert("Please select a patient.");

      return;
    }

    this.draftId = this.generateSequentialId("DFT", "labServiceDraftCounter_v1");

    const draft: LabDraft = {
      draftId: this.draftId,

      status: "Draft",

      savedAt: new Date().toISOString(),

      patientId: this.selectedPatientId!,

      patientName: `${this.patientFirstName} ${this.patientLastName}`,

      mrn: this.patientMrn,

      specimen: this.getSelectedSpecimenLabel(),

      tests: this.getSelectedTests(),

      priority: this.getSelectedPriorityLabel(),

      providerName: this.providerName,

      npi: this.providerLocation,

      collectionDateTime: this.collectionDateTime,

      collectedBy: this.collectedBy,

      clinicalNotes: this.clinicalNotes,
    };

    this.appendToStoredList(this.DRAFTS_KEY, draft);

    this.showDraftModal = true;
  }

  /* =========================
     SUBMIT
  ========================== */

  submitRequest(): void {
    if (!this.hasPatient()) {
      alert("Please select a patient.");

      return;
    }

    if (!this.selectedSpecimen) {
      alert("Please select specimen type.");

      return;
    }

    if (!this.collectionDateTime) {
      alert("Please select collection date and time.");

      return;
    }

    if (!this.collectedBy) {
      alert("Please enter collected by.");

      return;
    }

    if (this.getSelectedTestIds().length === 0 && !this.customTests.trim()) {
      alert("Please select at least one test or enter a custom test.");

      return;
    }

    if (!this.selectedPriority) {
      alert("Please select priority.");

      return;
    }

    if (!this.providerName || this.selectedDoctorId === null) {
      alert("Please select a physician.");

      return;
    }

    if (!this.providerLocation) {
      alert("Please enter physician facility location.");

      return;
    }

    this.submitError = "";
    this.showReviewModal = true;
  }

  private getSelectedTestIds(): number[] {
    return this.tests.filter((test) => test.selected).map((test) => test.id);
  }

  /** datetime-local value (the user's local time) -> UTC ISO string, as lab order times are stored in UTC. */
  private toUtcIso(localDateTime: string): string | null {
    if (!localDateTime) return null;
    const date = new Date(localDateTime);
    return isNaN(date.getTime()) ? null : date.toISOString();
  }

  /** Text field -> trimmed value, or null when empty. */
  private textOrNull(value: string): string | null {
    const trimmed = (value ?? "").trim();
    return trimmed ? trimmed : null;
  }

  private buildLabOrderPayload(): CreateLabOrderRequest {
    return {
      patientId: this.selectedPatientAccountId ?? 0,
      profileId: Number(this.selectedPatientId) || 0,
      doctorId: this.selectedDoctorId ?? 0,
      // Saved as the label shown on the form: Routine / Urgent / STAT.
      priority: this.getSelectedPriorityLabel(),
      notes: this.textOrNull(this.clinicalNotes),
      testList: this.getSelectedTestIds().join(","),
      specimenTypeId: this.selectedSpecimen,
      collectionDate: this.toUtcIso(this.collectionDateTime),
      collectedBy: this.textOrNull(this.collectedBy),
      customTests: this.textOrNull(this.customTests),
      facilityLocation: this.textOrNull(this.providerLocation),
      department: this.textOrNull(this.department),
      contactPhone: this.textOrNull(this.contactPhone),
      resultDelivery: this.textOrNull(this.resultDelivery),
    };
  }

  /* =========================
     CONFIRM REQUEST
  ========================== */

  confirmRequest(): void {
    if (this.submitting) return;

    const payload = this.buildLabOrderPayload();
    if (!payload.patientId || !payload.profileId || !payload.doctorId) {
      this.submitError = "Select the patient and physician again.";
      return;
    }

    this.submitError = "";
    // The result comes back through createdOrderId$ / error$ (see bindLabStore).
    this.labFacade.createLabOrder(payload);
  }

  /* =========================
     RESET FORM
  ========================== */

  resetForm(): void {
    this.clearPatient();

    this.commonFacade.clearPatientSearch();

    this.selectedSpecimen = null;

    this.collectionDateTime = "";

    this.collectedBy = "";

    this.customTests = "";

    this.tests.forEach((test) => (test.selected = false));

    this.selectedPriority = "";

    this.clearDoctor();

    this.providerLocation = "";

    this.department = "";

    this.contactPhone = "";

    this.resultDelivery = "Print / Pickup";

    this.clinicalNotes = "";
  }

  /* =========================
     ID GENERATOR
  ========================== */

  private generateSequentialId(prefix: string, counterKey: string): string {
    const next = parseInt(localStorage.getItem(counterKey) || "0", 10) + 1;

    localStorage.setItem(counterKey, String(next));

    return `${prefix}-${String(next).padStart(6, "0")}`;
  }

  /* =========================
     LOCAL STORAGE
  ========================== */

  private appendToStoredList(storageKey: string, entry: any): void {
    const raw = localStorage.getItem(storageKey);

    let list: any[] = [];

    try {
      const parsed = raw ? JSON.parse(raw) : [];

      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      list = [];
    }

    list.push(entry);

    localStorage.setItem(storageKey, JSON.stringify(list));
  }

  /* =========================
     CLOSE MODALS
  ========================== */

  closeDraftModal(): void {
    this.showDraftModal = false;
  }

  closeReviewModal(): void {
    if (this.submitting) return;
    this.showReviewModal = false;
    this.submitError = "";
  }

  closeSuccessModal(): void {
    this.showSuccessModal = false;

    this.resetForm();
  }
}
