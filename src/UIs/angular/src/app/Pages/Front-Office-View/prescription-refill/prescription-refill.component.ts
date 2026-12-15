import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewChild,
  OnInit,
  OnDestroy,
  inject,
} from "@angular/core";

import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";

import { Subject, Subscription, finalize, takeUntil } from "rxjs";

import { PrescriptionRefillFacade } from "./store/prescription-refill.facade";
import { CommonFacade } from "../../../Store/Common/common.facade";
import { AuthFacade } from "../../../Store/Auth/auth.facade";
import {
  ICityModel,
  ICountryModel,
  IStateModel,
} from "../../../core/Models/location/location-master.model";
import { SharedPatientSearchComponent } from "../../../shared/Components/shared-patient-search/shared-patient-search.component";
import { LoadStatus } from "../../../utils/enum/load-status.enum";
import { PatientProfileResult } from "../../../core/Models/common/search-patient.model";
import { PatientSearchRequest } from "../../../core/Models/common/search-patient-profiles.model";

import {
  Medication,
  Pharmacy,
  Physician,
  RefillClinicalProfile,
  RefillRequestPayload,
} from "./model/prescription-refill.model";
import { PrescriptionRefillApiService } from "./service/prescription-refill.api.service";

interface PatientProfile {
  firstName: string;
  lastName: string;
  email: string;
  lastVisit: string;
  physicianId: string;
  diagnoses: string[];
  monitoring: string[];
}

type ModalName = "history" | "physician" | "signature" | "draft" | "success" | "cancel";

@Component({
  selector: "app-prescription-refill",
  standalone: true,
  imports: [CommonModule, FormsModule, SharedPatientSearchComponent],
  styleUrl: "./prescription-refill.component.css",
  templateUrl: "./prescription-refill.component.html",
})
export class PrescriptionRefillComponent implements OnInit, OnDestroy {
  @ViewChild("signatureCanvas")
  signatureCanvas!: ElementRef<HTMLCanvasElement>;

  private readonly facade = inject(PrescriptionRefillFacade);
  private readonly commonFacade = inject(CommonFacade);
  private readonly authFacade = inject(AuthFacade);
  private readonly refillApi = inject(PrescriptionRefillApiService);
  // The app runs without zone.js: values set from a plain store subscription need markForCheck().
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  private readonly destroy$ = new Subject<void>();

  // ---------------- PATIENT SEARCH (shared component) ----------------

  // Patient/SearchPatientProfiles results (one row per patient profile)
  patientProfiles$ = this.commonFacade.searchedpatientsProfiles$;
  isSearching$ = this.commonFacade.patientSearchLoadingStatus$;
  readonly LoadStatus = LoadStatus;

  // ---------------- STORE STREAMS ----------------

  medications$ = this.facade.medications$;
  allMedications$ = this.facade.allMedications$;
  clinical$ = this.facade.clinical$;
  loadingDetails$ = this.facade.loadingDetails$;
  physicians$ = this.facade.physicians$;

  // ---------------- STATE ----------------

  selectedPatientId: string | null = null;

  private ctx!: CanvasRenderingContext2D;
  private lastFocused: HTMLElement | null = null;
  private drawing = false;
  private hasInk = false;

  readonly DRAFTS_KEY = "prescriptionRefillDrafts_v1";
  readonly DRAFT_COUNTER_KEY = "prescriptionRefillDraftCounter_v1";

  readonly REQUEST_STATUS = "Pending Review";

  // ---------------- ADDRESS LOOKUPS (Location API) ----------------

  countryList: ICountryModel[] = [];
  stateList: IStateModel[] = [];
  cityList: ICityModel[] = [];

  /** Hospital doctors from Doctor/GetDoctorSpecialityList (id = AssociateId). */
  physicians: Physician[] = [];
  physiciansLoading = false;
  loadingPhysicians$ = this.facade.loadingPhysicians$;

  filteredPhysicians: Physician[] = [];

  patient: PatientProfileResult | null = null;
  physician: Physician | null = null;

  selectedMedicationIds = new Set<string>();

  // Patient information
  patientForm: any = this.emptyPatientForm();

  profile: PatientProfile | null = null;

  // Pharmacy (PrescriptionRefill/GetRefillPharmacies)
  pharmacies: Pharmacy[] = [];
  pharmacyLoading = false;
  private pharmacySub?: Subscription;

  usePreferred = true;
  /** Selected pharmacyId, "other" for a pharmacy not in the list, "" for none. */
  pharmacyKey: number | "other" | "" = "";

  pharmacyForm = {
    phone: "",
    address: "",
  };

  // Refill reason
  refillReason = "Refill remaining medication";
  notes = "";

  // Physician
  physicianSearch = "";

  // Signature
  signature = "";
  signatureModalError = false;

  // Date
  signDate = "";

  // Modal states
  showHistoryModal = false;
  showPhysicianModal = false;
  showSignatureModal = false;
  showDraftModal = false;
  showSuccessModal = false;
  showCancelModal = false;

  // Validation
  errors: Record<string, string> = {};

  // Request
  submitting = false;
  submitError = "";

  draftId = "";
  requestId = "";

  successData = {
    patient: "",
    medications: "",
    pharmacy: "",
    status: "",
  };

  activeMedications: Medication[] = [];
  /** Active and inactive, for the Medication History popup. */
  allMedications: Medication[] = [];

  /** True while medications and the clinical profile are loading for the selected patient. */
  loadingDetails = false;
  /** Placeholder rows/columns for the medications skeleton. */
  readonly skeletonRows = [1, 2, 3];
  readonly skeletonCols = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  // ---------------- GETTERS ----------------

  get medications(): Medication[] {
    return this.activeMedications;
  }

  get selectedMedications(): Medication[] {
    return this.activeMedications.filter((m) => this.selectedMedicationIds.has(m.id));
  }

  get selectedCount(): number {
    return this.selectedMedicationIds.size;
  }

  get allSelected(): boolean {
    return (
      this.activeMedications.length > 0 && this.selectedCount === this.activeMedications.length
    );
  }

  get someSelected(): boolean {
    return this.selectedCount > 0 && !this.allSelected;
  }

  get historyMedications(): Medication[] {
    return this.patient ? this.allMedications : [];
  }

  get currentDate(): string {
    return this.todayIso();
  }

  get physicianPhone(): string {
    return this.physician?.phone || "";
  }

  set physicianPhone(value: string) {
    if (this.physician) {
      this.physician.phone = value;
    }
  }

  // ---------------- LIFECYCLE ----------------

  ngOnInit(): void {
    this.facade.init();

    this.loadPharmacies();
    this.signDate = this.todayIso();

    this.medications$.pipe(takeUntil(this.destroy$)).subscribe((medications: Medication[]) => {
      this.activeMedications = medications ?? [];
      this.cdr.markForCheck();
    });

    this.allMedications$.pipe(takeUntil(this.destroy$)).subscribe((medications: Medication[]) => {
      this.allMedications = medications ?? [];
      this.cdr.markForCheck();
    });

    this.physicians$.pipe(takeUntil(this.destroy$)).subscribe((list: Physician[]) => {
      this.setPhysicians(list ?? []);
      this.cdr.markForCheck();
    });

    this.loadingPhysicians$.pipe(takeUntil(this.destroy$)).subscribe((loading) => {
      this.physiciansLoading = !!loading;
      this.cdr.markForCheck();
    });

    this.loadingDetails$.pipe(takeUntil(this.destroy$)).subscribe((loading) => {
      this.loadingDetails = !!loading;
      this.cdr.markForCheck();
    });

    this.clinical$.pipe(takeUntil(this.destroy$)).subscribe((clinical) => {
      this.applyClinical(clinical);
      this.cdr.markForCheck();
    });

    this.subscribeAddressLookups();
    this.authFacade.getCountries();
  }

  // ---------------- ADDRESS LOOKUPS ----------------

  private subscribeAddressLookups(): void {
    this.authFacade.selectCountry$.pipe(takeUntil(this.destroy$)).subscribe((data) => {
      this.countryList = data ?? [];

      // Only one country configured: pick it so the user can go straight to State.
      if (!this.patientForm.country && this.countryList.length === 1) {
        this.patientForm.country = this.countryList[0].countryId;
        this.onCountryChange();
      }
      this.cdr.markForCheck();
    });

    this.authFacade.selectState$.pipe(takeUntil(this.destroy$)).subscribe((data) => {
      this.stateList = data ?? [];
      this.cdr.markForCheck();
    });

    this.authFacade.selectCity$.pipe(takeUntil(this.destroy$)).subscribe((data) => {
      this.cityList = data ?? [];
      this.cdr.markForCheck();
    });
  }

  /** Country changed: clear state/city and load the country's states. */
  onCountryChange(): void {
    this.patientForm.state = "";
    this.patientForm.city = "";
    this.stateList = [];
    this.cityList = [];
    delete this.errors["state"];
    delete this.errors["city"];

    const countryId = Number(this.patientForm.country);
    if (countryId) this.authFacade.getStates(countryId);
  }

  /** State changed: clear city and load the state's cities. */
  onStateChange(): void {
    this.patientForm.city = "";
    this.cityList = [];
    delete this.errors["state"];
    delete this.errors["city"];

    const stateId = Number(this.patientForm.state);
    if (stateId) this.authFacade.getCities(stateId);
  }

  onCityChange(): void {
    delete this.errors["city"];
  }

  private nameOf<T>(list: T[], key: keyof T, id: unknown, nameKey: keyof T): string {
    const item = list.find((x) => String(x[key]) === String(id));
    return item ? String(item[nameKey]) : "";
  }

  get countryName(): string {
    return this.nameOf(this.countryList, "countryId", this.patientForm.country, "countryName");
  }

  get stateName(): string {
    return this.nameOf(this.stateList, "stateId", this.patientForm.state, "stateName");
  }

  get cityName(): string {
    return this.nameOf(this.cityList, "cityId", this.patientForm.city, "cityName");
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ---------------- HELPERS ----------------

  private emptyPatientForm() {
    return {
      firstName: "",
      lastName: "",
      dob: "",
      age: "",
      gender: "",
      mrn: "",
      phone: "",
      email: "",
      address1: "",
      address2: "",
      // Location lookup ids ("" = not selected)
      country: "" as number | "",
      state: "" as number | "",
      city: "" as number | "",
      postal: "",
    };
  }

  /** Clinical fields start empty; GetRefillPatientProfile fills them via applyClinical(). */
  buildProfile(patient: PatientProfileResult): PatientProfile {
    return {
      firstName: patient.firstName || "",
      lastName: patient.lastName || "",
      email: patient.email || "",
      lastVisit: "",
      physicianId: "",
      diagnoses: [],
      monitoring: [],
    };
  }

  /** Last visit, diagnoses, monitoring and the last treating physician from the API. */
  private applyClinical(clinical: RefillClinicalProfile | null): void {
    if (!this.profile) return;

    this.profile = {
      ...this.profile,
      lastVisit: clinical?.lastVisit ?? "",
      physicianId: clinical?.physicianId ? String(clinical.physicianId) : "",
      diagnoses: clinical?.diagnoses ?? [],
      monitoring: clinical?.monitoring ?? [],
    };

    // Prefill the prescribing physician with the last treating doctor, unless one is already chosen.
    if (!clinical?.physicianId || this.physician) return;

    const id = String(clinical.physicianId);
    const listed = this.physicians.find((p) => p.id === id);
    // The profile carries the doctor's phone; the doctor list doesn't.
    const doctor: Physician = {
      id,
      name: listed?.name || clinical.physicianName || "",
      department: listed?.department || clinical.department || "",
      phone: clinical.physicianPhone || listed?.phone || "",
    };
    if (!listed) {
      this.physicians = [doctor, ...this.physicians];
    }
    this.physician = doctor;
    delete this.errors["physician"];
  }

  // ---------------- DATE HELPERS ----------------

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

  todayIso(): string {
    const date = new Date();

    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
  }

  formatDate(value: string): string {
    if (!value) return "--";

    const date = new Date(value + "T00:00:00");
    if (isNaN(date.getTime())) return "--";

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  formatLongDate(value: string): string {
    if (!value) return "--";

    const date = new Date(value + "T00:00:00");
    if (isNaN(date.getTime())) return "--";

    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  formatAge(value: string): string {
    if (!value) return "";

    const dob = new Date(value.substring(0, 10) + "T00:00:00");
    const today = new Date();

    if (isNaN(dob.getTime()) || dob > today) return "";

    let years = today.getFullYear() - dob.getFullYear();
    let months = today.getMonth() - dob.getMonth();

    if (today.getDate() < dob.getDate()) months--;

    if (months < 0) {
      years--;
      months += 12;
    }

    if (years <= 0) {
      return `${months} ${months === 1 ? "month" : "months"}`;
    }

    return `${years} ${years === 1 ? "year" : "years"}`;
  }

  // ---------------- PATIENT SEARCH HANDLERS ----------------

  // Uses Patient/SearchPatientProfiles (same as booking): { name, dob, mobileNo }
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

  onProfileSelected(p: PatientProfileResult): void {
    if (!p) return;

    this.patient = p;
    this.selectedPatientId = String(p.profileId);

    this.profile = this.buildProfile(p);
    this.selectedMedicationIds.clear();

    this.facade.selectPatient(this.selectedPatientId);

    this.cityList = [];
    this.patientForm = {
      ...this.emptyPatientForm(),
      country: this.patientForm.country, // keep the chosen country and its states
      firstName: p.firstName ?? "",
      lastName: p.lastName ?? "",
      dob: this.toIsoDate(p.dateOfBirth),
      age: p.age != null ? `${p.age} ${p.ageTypeName ?? ""}`.trim() : "",
      gender: p.gender ?? "",
      mrn: p.patientRefNo ?? "",
      phone: p.phoneNumber ?? "",
      email: this.profile.email,
    };

    // Filled from GetRefillPatientProfile once it loads (applyClinical).
    this.physician = null;

    // Reload with the profile so the patient's preferred pharmacy is flagged.
    this.usePreferred = true;
    this.pharmacyKey = "";
    this.loadPharmacies(p.profileId);

    this.clearErrors();
  }

  onSwitchPatientProfile(): void {
    this.resetPatientState();
  }

  private resetPatientState(): void {
    this.patient = null;
    this.selectedPatientId = null;
    this.profile = null;
    this.physician = null;

    this.activeMedications = [];
    this.selectedMedicationIds.clear();

    this.facade.reset();

    // Keep the chosen country (and its loaded states); clear state and city.
    const country = this.patientForm.country;
    this.patientForm = { ...this.emptyPatientForm(), country };
    this.cityList = [];

    this.usePreferred = true;
    this.pharmacyKey = "";
    this.loadPharmacies();

    this.clearErrors();
  }

  // ---------------- MEDICATIONS ----------------

  toggleMedication(id: string, checked: boolean): void {
    if (checked) {
      this.selectedMedicationIds.add(id);
    } else {
      this.selectedMedicationIds.delete(id);
    }

    delete this.errors["medications"];
  }

  toggleAllMedications(checked: boolean): void {
    this.selectedMedicationIds.clear();

    if (checked) {
      this.medications.forEach((m) => this.selectedMedicationIds.add(m.id));
    }

    delete this.errors["medications"];
  }

  // ---------------- PHARMACY ----------------

  get preferredPharmacy(): Pharmacy | undefined {
    return this.pharmacies.find((p) => p.isPreferred);
  }

  get selectedPharmacy(): Pharmacy | undefined {
    return this.pharmacies.find((p) => p.pharmacyId === this.pharmacyKey);
  }

  /** Loads the hospital's pharmacies; with a profileId the patient's preferred one is flagged. */
  private loadPharmacies(profileId?: number | null): void {
    this.pharmacySub?.unsubscribe();
    this.pharmacyLoading = true;

    this.pharmacySub = this.refillApi
      .getPharmacies(profileId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (list) => this.setPharmacies(list ?? []),
        error: () => this.setPharmacies([]),
      });
  }

  private setPharmacies(list: Pharmacy[]): void {
    this.pharmacies = list;
    this.pharmacyLoading = false;

    // Nothing to prefill: let the user pick from the list.
    if (!this.preferredPharmacy) {
      this.usePreferred = false;
    }

    // Drop a selection that is no longer in the list.
    if (this.pharmacyKey !== "other" && !this.selectedPharmacy) {
      this.pharmacyKey = "";
    }

    this.applyPharmacy();
    this.cdr.markForCheck();
  }

  applyPharmacy(): void {
    if (this.usePreferred) {
      this.pharmacyKey = this.preferredPharmacy?.pharmacyId ?? "";
    }

    if (this.pharmacyKey === "other") {
      // Clear the listed pharmacy's values so the user can enter their own
      this.pharmacyForm.phone = "";
      this.pharmacyForm.address = "";
      return;
    }

    const pharmacy = this.selectedPharmacy;
    this.pharmacyForm.phone = pharmacy?.phone ?? "";
    this.pharmacyForm.address = pharmacy?.address ?? "";

    if (pharmacy) delete this.errors["pharmacy"];
  }

  onPreferredChange(): void {
    this.applyPharmacy();
  }

  onPharmacyChange(): void {
    this.applyPharmacy();
  }

  // ---------------- PHYSICIAN ----------------

  openPhysicianModal(): void {
    this.physicianSearch = "";
    this.filterPhysicians();
    this.openModal("physician");
  }

  filterPhysicians(): void {
    const query = this.physicianSearch.trim().toLowerCase();

    this.filteredPhysicians = this.physicians.filter(
      (p) => p.name.toLowerCase().includes(query) || p.department.toLowerCase().includes(query)
    );
  }

  selectPhysician(physician: Physician): void {
    // Copy: the list comes from the store (frozen), and the phone field edits this object.
    this.physician = { ...physician };
    this.closeModal("physician");
    delete this.errors["physician"];
  }

  /** New doctor list: keep the chosen/prefilled physician in it and in sync. */
  private setPhysicians(list: Physician[]): void {
    this.physicians = list;

    const current = this.physician;
    if (current) {
      const match = list.find((p) => p.id === current.id);
      if (match) {
        // The API list has no phone; keep the one typed or prefilled.
        this.physician = { ...match, phone: current.phone || match.phone };
      } else {
        this.physicians = [current, ...list];
      }
    }

    if (this.showPhysicianModal) this.filterPhysicians();
  }

  // ---------------- REFILL REASON ----------------

  onReasonChange(): void {
    delete this.errors["reason"];
    delete this.errors["notes"];
  }

  // ---------------- MODALS ----------------

  private setModal(name: ModalName, value: boolean): void {
    switch (name) {
      case "history":
        this.showHistoryModal = value;
        break;
      case "physician":
        this.showPhysicianModal = value;
        break;
      case "signature":
        this.showSignatureModal = value;
        break;
      case "draft":
        this.showDraftModal = value;
        break;
      case "success":
        this.showSuccessModal = value;
        break;
      case "cancel":
        this.showCancelModal = value;
        break;
    }
  }

  openModal(name: ModalName): void {
    this.lastFocused = document.activeElement as HTMLElement;
    this.setModal(name, true);
  }

  closeModal(name: ModalName): void {
    this.setModal(name, false);

    if (name === "success") {
      this.clearAll();
    }

    if (this.lastFocused) {
      this.lastFocused.focus();
      this.lastFocused = null;
    }
  }

  // ---------------- SIGNATURE ----------------

  openSignature(): void {
    this.openModal("signature");
    this.signatureModalError = false;

    setTimeout(() => this.setupCanvas());
  }

  setupCanvas(): void {
    if (!this.signatureCanvas) return;

    const canvas = this.signatureCanvas.nativeElement;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));

    this.ctx = canvas.getContext("2d")!;

    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.ctx.lineWidth = 2.2;
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";
    this.ctx.strokeStyle = "#183153";

    this.hasInk = false;
  }

  private canvasPoint(event: PointerEvent) {
    const rect = this.signatureCanvas.nativeElement.getBoundingClientRect();

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  onPointerDown(event: PointerEvent): void {
    this.drawing = true;

    const point = this.canvasPoint(event);

    this.ctx.beginPath();
    this.ctx.moveTo(point.x, point.y);
    this.ctx.lineTo(point.x + 0.01, point.y + 0.01);
    this.ctx.stroke();

    this.hasInk = true;
    this.signatureModalError = false;

    this.signatureCanvas.nativeElement.setPointerCapture(event.pointerId);

    event.preventDefault();
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.drawing) return;

    const point = this.canvasPoint(event);

    this.ctx.lineTo(point.x, point.y);
    this.ctx.stroke();

    event.preventDefault();
  }

  onPointerUp(): void {
    this.drawing = false;
  }

  clearCanvas(): void {
    this.setupCanvas();
    this.signatureModalError = false;
  }

  applySignature(): void {
    if (!this.hasInk) {
      this.signatureModalError = true;
      return;
    }

    this.signature = this.signatureCanvas.nativeElement.toDataURL("image/png");

    this.closeModal("signature");
    delete this.errors["signature"];
  }

  clearSignature(): void {
    this.signature = "";
  }

  // ---------------- VALIDATION ----------------

  clearErrors(): void {
    this.errors = {};
  }

  validate(): boolean {
    this.clearErrors();

    if (!this.patient) {
      this.errors["patient"] = "Please search for and select a patient profile.";
    }

    const phone: string = this.patientForm.phone ?? "";
    const phoneDigits = phone.replace(/\D/g, "");

    if (!phone.trim()) {
      this.errors["phone"] = "Phone number is required.";
    } else if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      this.errors["phone"] = "Enter a valid phone number.";
    }

    const email: string = this.patientForm.email ?? "";

    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      this.errors["email"] = "Enter a valid email address.";
    }

    if (!(this.patientForm.address1 ?? "").trim()) {
      this.errors["address1"] = "Address line 1 is required.";
    }

    if (!this.patientForm.city) {
      this.errors["city"] = "City is required.";
    }

    const postal: string = (this.patientForm.postal ?? "").trim();

    if (postal && !/^[A-Za-z0-9\- ]{3,10}$/.test(postal)) {
      this.errors["postal"] = "Enter a valid postal / zip code.";
    }

    const selected = this.selectedMedications;

    if (!selected.length) {
      this.errors["medications"] = "Select at least one medication to request a refill.";
    }

    if (!this.pharmacyKey) {
      this.errors["pharmacy"] = "Select a pharmacy.";
    } else if (
      this.pharmacyKey === "other" &&
      !this.pharmacyForm.phone.trim() &&
      !this.pharmacyForm.address.trim()
    ) {
      this.errors["pharmacy"] = "Enter the pharmacy phone number or address.";
    }

    if (!this.refillReason) {
      this.errors["reason"] = "Select a reason for the refill.";
    } else if (
      this.refillReason === "Refill remaining medication" &&
      selected.some((m) => m.refillsRemaining === 0)
    ) {
      this.errors["reason"] =
        'A selected medication has no refills remaining. Choose "No refills remaining" instead.';
    }

    if (this.refillReason === "Other" && !this.notes.trim()) {
      this.errors["notes"] = "Please describe the reason in additional information.";
    }

    if (!this.physician) {
      this.errors["physician"] = "Prescribing physician is required.";
    }

    if (!this.signature) {
      this.errors["signature"] = "Physician signature is required.";
    }

    if (!this.signDate) {
      this.errors["signDate"] = "Date signed is required.";
    } else if (this.signDate > this.todayIso()) {
      this.errors["signDate"] = "Date signed cannot be in the future.";
    }

    return Object.keys(this.errors).length === 0;
  }

  // ---------------- DATA COLLECTION ----------------

  pharmacyData() {
    const pharmacy = this.selectedPharmacy;
    return {
      id: pharmacy?.pharmacyId ?? null,
      name: pharmacy?.name ?? "Other pharmacy",
      phone: this.pharmacyForm.phone.trim(),
      address: this.pharmacyForm.address.trim(),
      preferred: this.usePreferred,
    };
  }

  collectData(): any {
    return {
      patientId: this.patient?.patientId ?? "",
      patientName: `${this.patientForm.firstName} ${this.patientForm.lastName}`,
      mrn: this.patientForm.mrn,

      contact: {
        phone: (this.patientForm.phone ?? "").trim(),
        email: (this.patientForm.email ?? "").trim(),
        address1: (this.patientForm.address1 ?? "").trim(),
        address2: (this.patientForm.address2 ?? "").trim(),
        countryId: Number(this.patientForm.country) || null,
        country: this.countryName,
        stateId: Number(this.patientForm.state) || null,
        state: this.stateName,
        cityId: Number(this.patientForm.city) || null,
        city: this.cityName,
        postal: (this.patientForm.postal ?? "").trim(),
      },

      medications: this.selectedMedications.map((m) => ({
        id: m.id,
        name: m.name,
        strength: m.strength,
        refills: m.refillsRemaining,
      })),

      pharmacy: this.pharmacyData(),
      reason: this.refillReason,
      notes: this.notes.trim(),

      physician: {
        id: this.physician?.id || "", // AssociateId: SaveRefillRequest's PhysicianId
        name: this.physician?.name || "",
        department: this.physician?.department || "",
        phone: this.physician?.phone || "",
      },

      signature: this.signature,
      signedOn: this.signDate,
    };
  }

  // ---------------- LOCAL STORAGE (drafts only: there is no draft API yet) ----------------

  nextId(prefix: string, counterKey: string): string {
    const next = parseInt(localStorage.getItem(counterKey) || "0", 10) + 1;

    localStorage.setItem(counterKey, String(next));

    return `${prefix}-${String(next).padStart(6, "0")}`;
  }

  appendToList(key: string, entry: any): void {
    let list: any[] = [];

    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      list = [];
    }

    list.push(entry);
    localStorage.setItem(key, JSON.stringify(list));
  }

  // ---------------- SAVE DRAFT ----------------

  saveDraft(): void {
    this.clearErrors();

    if (!this.patient) {
      this.errors["patient"] = "Please search for and select a patient profile.";
      return;
    }

    this.draftId = this.nextId("DFT", this.DRAFT_COUNTER_KEY);

    const draft = {
      ...this.collectData(),
      draftId: this.draftId,
      status: "Draft",
      savedAt: new Date().toISOString(),
    };

    this.appendToList(this.DRAFTS_KEY, draft);

    this.openModal("draft");
  }

  // ---------------- SUBMIT REQUEST ----------------

  /** Form -> SaveRefillRequest body. */
  private buildRefillPayload(): RefillRequestPayload {
    const text = (v: string | null | undefined) => (v ?? "").trim() || null;
    const pharmacy = this.selectedPharmacy;

    return {
      profileId: Number(this.patient?.profileId),
      physicianId: Number(this.physician?.id),
      physicianPhone: text(this.physician?.phone),
      contact: {
        phone: text(this.patientForm.phone),
        email: text(this.patientForm.email),
        address1: text(this.patientForm.address1),
        address2: text(this.patientForm.address2),
        city: text(this.cityName),
        state: text(this.stateName),
        postal: text(this.patientForm.postal),
      },
      medications: this.selectedMedications.map((m) => ({ itemId: Number(m.id) })),
      pharmacy: {
        pharmacyId: pharmacy?.pharmacyId ?? null,
        name: pharmacy ? pharmacy.name : "Other pharmacy",
        phone: text(this.pharmacyForm.phone),
        address: text(this.pharmacyForm.address),
        isPreferred: !!pharmacy && this.usePreferred,
      },
      reason: this.refillReason,
      notes: text(this.notes),
      signature: this.signature,
      signedOn: this.signDate,
    };
  }

  submitRequest(): void {
    if (this.submitting) return;
    this.submitError = "";
    if (!this.validate()) return;

    const payload = this.buildRefillPayload();
    if (!payload.profileId || !payload.physicianId) {
      this.submitError = "Select the patient and prescribing physician again.";
      return;
    }

    this.submitting = true;
    this.cdr.markForCheck();

    this.refillApi
      .submitRefill(payload)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => {
          this.submitting = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: (result) => {
          this.requestId = result.id;
          this.successData = {
            patient:
              result.patientName || `${this.patientForm.firstName} ${this.patientForm.lastName}`,
            medications: result.medications.join(", "),
            pharmacy: result.pharmacy || payload.pharmacy.name || "",
            status: result.status || this.REQUEST_STATUS,
          };
          this.openModal("success");
        },
        error: (e) => {
          // The interceptor already toasts API rejections; keep the reason by the button too.
          this.submitError =
            e?.error?.data?.responseMessage ||
            e?.error?.statusMessage ||
            e?.message ||
            "Could not submit the refill request. Please try again.";
        },
      });
  }

  // ---------------- RESET ----------------

  clearAll(): void {
    this.resetPatientState();
    this.commonFacade.clearPatientSearch();

    this.refillReason = "Refill remaining medication";
    this.notes = "";

    this.clearSignature();

    this.signDate = this.todayIso();

    this.clearErrors();

    this.submitting = false;
    this.submitError = "";
  }

  cancelRequest(): void {
    this.openModal("cancel");
  }

  discardRequest(): void {
    this.closeModal("cancel");
    this.clearAll();

    this.router.navigate(["/front-office/dashboard"]);
  }

  // ---------------- HISTORY ----------------

  openHistory(): void {
    this.openModal("history");
  }
}
