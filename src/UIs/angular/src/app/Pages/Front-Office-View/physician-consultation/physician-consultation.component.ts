import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
} from "@angular/core";

import {
  FormArray,
  FormGroup,
  ReactiveFormsModule,
  UntypedFormBuilder,
  UntypedFormGroup,
} from "@angular/forms";

import { Subject } from "rxjs";
import { distinctUntilChanged, filter, map, takeUntil, tap } from "rxjs/operators";
import {
  ISearchPatientRequestModel,
  ISearchPatientResponseModel,
} from "../../../core/Models/common/search-patient.model";
import { CommonFacade } from "../../../Store/Common/common.facade";
import { SharedPatientSearchComponent } from "../../../shared/Components/shared-patient-search/shared-patient-search.component";
import { LoadStatus } from "../../../utils/enum/load-status.enum";
import { AsyncPipe, DatePipe, NgFor } from "@angular/common";
import { DoctorFacade } from "../../../Store/Doctor/doctor.facade";
import { AuthFacade } from "../../../Store/Auth/auth.facade";
import {
  ICityModel,
  ICountryModel,
  IStateModel,
} from "../../../core/Models/location/location-master.model";
import { MasterFacade } from "../../../Store/Master/master.facade";
import { IRelationTypeModel } from "../../../core/Models/master/relation-type.model";
import { IOtpTypeModel } from "../../../core/Models/master/otp-type.model";
import { IStatusMaster } from "../../../core/Models/master/status-master.model";
import {
  DoctorProfileModel,
  DoctorSpeciality,
} from "../../../core/Models/doctor/doctor-detail.model";
import { IDataRequestModel } from "../../../core/Models/common/data-request.model";
import { IDoctorTimeSlotModel } from "../../../core/Models/doctor/doctor-time-slots.model";
import { Router, RouterLink } from "@angular/router";
import { PhysicianConsultationFacade } from "./store/physician-consultation.facade";
import {
  ConsultationDraft,
  CreateConsultationRequest,
  CreatedConsultation,
} from "./model/physician-consultation.model";

/** localStorage key for "Save Draft". */
const DRAFT_STORAGE_KEY = "physicianConsultationDraft";

/** "" / null -> null, anything else -> number (NaN stays NaN so range checks reject it). */
const toNumber = (value: unknown): number | null =>
  value === "" || value === null || value === undefined ? null : Number(value);

/** Trimmed text, or null when empty. */
const toText = (value: unknown): string | null => {
  const text = (value ?? "").toString().trim();
  return text ? text : null;
};

/** Range check for an optional vital; null means "not entered", which is allowed. */
/**
 * API date (e.g. "05/18/1995 00:00:00" or "1995-05-18T00:00:00") -> "yyyy-MM-dd",
 * the only format an <input type="date"> accepts. Returns "" when it cannot be read.
 */
const toDateInputValue = (value: string | null | undefined): string => {
  if (!value) return "";
  const pad = (n: string) => n.padStart(2, "0");

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(value);
  if (iso) return `${iso[1]}-${pad(iso[2])}-${pad(iso[3])}`;

  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(value); // MM/dd/yyyy
  if (us) return `${us[3]}-${pad(us[1])}-${pad(us[2])}`;

  return "";
};

const outOfRange = (value: number | null, min: number, max: number): boolean =>
  value !== null && (isNaN(value) || value < min || value > max);

@Component({
  selector: "app-physician-consultation",
  standalone: true,
  imports: [ReactiveFormsModule, SharedPatientSearchComponent, AsyncPipe, DatePipe, RouterLink],
  templateUrl: "./physician-consultation.component.html",
  styleUrl: "./physician-consultation.component.css",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhysicianConsultationComponent implements OnInit, OnDestroy {
  readonly totalSteps = 6;
  currentStep = 1;
  painLevel: number | null = null;
  destroy$ = new Subject<void>();
  painLevels: number[] = Array.from({ length: 11 }, (_, index) => index);
  noMedications = false;

  allergyOptions: string[] = ["No Known Allergies", "Allergies Present"];
  allergyStatus: string | null = null;

  urgency = "Routine";
  urgencies = [
    { value: "Routine", hint: "Standard" },
    { value: "Soon", hint: "Within days" },
    { value: "Urgent", hint: "Prompt care" },
    { value: "Emergency", hint: "Immediate" },
  ];

  selectedSpecialty = "";
  specialtyIcons: Record<string, string> = {
    Cardiology: "♡",
    Neurology: "◉",
    Orthopedics: "✚",
    Pulmonology: "◌",
    Ophthalmology: "◉",
    Endocrinology: "+",
    Surgery: "✚",
    Psychiatry: "○",
    Nephrology: "♢",
    Oncology: "+",
  };
  preferredPhysician: number = 0;
  physicianList: DoctorSpeciality[] = [];
  filteredPhysicians: DoctorProfileModel[] = [];

  patientType: "existing" | "new" = "existing";
  accountHolder: "self" | "other" | null = null;

  rpState: "search" | "found" | "notFound" | "linked" = "search";
  consultationForm!: UntypedFormGroup;
  searchedPatients: ISearchPatientResponseModel[] = [];
  // isSearching: LoadStatus = LoadStatus.NotLoaded;
  selectedPatient: ISearchPatientResponseModel | null = null;

  patients$ = this.commonFacade.searchedPatient$;
  isSearching$ = this.commonFacade.patientSearchLoadingStatus$;
  LoadStatus = LoadStatus;
  countryList: ICountryModel[] = [];
  stateList: IStateModel[] = [];
  cityList: ICityModel[] = [];
  relationTypeList: IRelationTypeModel[] = [];
  otpTypeList: IOtpTypeModel[] = [];
  visitTypeList: IStatusMaster[] = [];
  visitPurposeList: IStatusMaster[] = [];
  specialties: { value: string; icon: string }[] = [];
  timeSlots: IDoctorTimeSlotModel[] = [];

  isSubmitting$ = this.physicianConsultationFacade.isSubmitting$;
  createdConsultation: CreatedConsultation | null = null;
  showSuccessModal = false;

  validationMessage = "";
  validationTitle = "Please Review";
  validationVariant: "info" | "error" | "success" = "info";

  /** A draft found in localStorage when the page opened, until restored or discarded. */
  pendingDraft: ConsultationDraft | null = null;

  constructor(
    private fb: UntypedFormBuilder,
    private commonFacade: CommonFacade,
    public doctorFacade: DoctorFacade,
    private authFacade: AuthFacade,
    private masterFacade: MasterFacade,
    private physicianConsultationFacade: PhysicianConsultationFacade,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.subscribeMasterData();

    // Start clean: a consultation saved on an earlier visit must not reopen the success modal.
    this.physicianConsultationFacade.reset();
    this.subscribeConsultationResult();
    this.pendingDraft = this.readDraft();

    this.masterFacade.loadRelationTypeList();
    this.masterFacade.loadOtpTypeList();
    this.masterFacade.getStatusKeyList();
    this.doctorFacade.getDoctorList();
    this.authFacade.getCountries();

    // Country selected -> load states
    this.patientForm
      .get("address.country")
      ?.valueChanges.pipe(
        filter((id) => !!id),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe((countryId) => {
        this.patientForm.get("address")?.patchValue({ state: "", city: "" }, { emitEvent: false });
        this.stateList = [];
        this.cityList = [];
        this.authFacade.getStates(Number(countryId));
      });

    // State selected -> load cities
    this.patientForm
      .get("address.state")
      ?.valueChanges.pipe(
        filter((id) => !!id),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe((stateId) => {
        this.patientForm.get("address")?.patchValue({ city: "" }, { emitEvent: false });
        this.cityList = [];
        this.authFacade.getCities(Number(stateId));
      });

    this.addMedication();
    this.subscribePhysicianList();
    this.historyForm
      .get("vitals.vitalHeight")
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.calculateBMI());

    this.historyForm
      .get("vitals.vitalWeight")
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => this.calculateBMI());
  }

  subscribePhysicianList(): void {
    this.doctorFacade.getDoctorList$
      .pipe(
        takeUntil(this.destroy$),
        tap((data: DoctorSpeciality[]) => {
          this.physicianList = data ?? [];

          this.specialties = this.physicianList.map((specialty) => ({
            value: specialty.category,
            icon: this.specialtyIcons[specialty.category] ?? "✚",
          }));

          // A restored draft may have picked a specialty before the list arrived.
          if (this.selectedSpecialty) {
            this.filteredPhysicians =
              this.physicianList.find((s) => s.category === this.selectedSpecialty)?.doctors ?? [];
          }
          this.cdr.markForCheck();
        })
      )
      .subscribe();

    this.doctorFacade.selectDoctorTimeSlotList$
      .pipe(takeUntil(this.destroy$))
      .subscribe((slots: IDoctorTimeSlotModel[]) => {
        this.timeSlots = slots ?? [];
        this.cdr.markForCheck();
      });
  }

  subscribeConsultationResult(): void {
    this.physicianConsultationFacade.createdConsultation$
      .pipe(takeUntil(this.destroy$))
      .subscribe((created) => {
        this.createdConsultation = created;
        if (created) {
          this.showSuccessModal = true;
          this.clearDraft();
        }
        this.cdr.markForCheck();
      });

    this.physicianConsultationFacade.error$
      .pipe(
        filter((error): error is string => !!error),
        takeUntil(this.destroy$)
      )
      .subscribe((error) => this.showValidation(error, "error", "Could Not Save"));
  }

  subscribeMasterData() {
    // 1. Subscribe to the store streams first
    this.authFacade.selectCountry$.pipe(takeUntil(this.destroy$)).subscribe((data) => {
      this.countryList = data ?? [];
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
    this.masterFacade.getRelationsList$.pipe(takeUntil(this.destroy$)).subscribe((data) => {
      this.relationTypeList = data ?? [];
    });
    this.masterFacade.getOtpTypeList$.pipe(takeUntil(this.destroy$)).subscribe((data) => {
      this.otpTypeList = data ?? [];
    });
    this.masterFacade.statusKeyList$.pipe(takeUntil(this.destroy$)).subscribe((data) => {
      const categories = data ?? [];

      this.visitTypeList = categories.find((x) => x.category === "VisitType")?.statuses ?? [];

      this.visitPurposeList = categories.find((x) => x.category === "VisitPurpose")?.statuses ?? [];
    });
  }

  initForm() {
    this.consultationForm = this.fb.group({
      // STEP 1: Patient Information
      patient: this.fb.group({
        patientType: ["existing"],
        selectedPatientId: [""],

        personalInfo: this.fb.group({
          firstName: [""],
          phone: [""],
          dateOfBirth: [""],
          gender: [""],
          email: [""],
          preferredLanguage: [""],
        }),

        account: this.fb.group({
          accountHolder: [""],
          accountHolderName: [""],
          relationToPatient: [""],
        }),

        address: this.fb.group({
          address: [""],
          country: [""],
          city: [""],
          state: [""],
          pinCode: [""],
        }),

        insurance: this.fb.group({
          provider: [""],
          policy: [""],
          coverageType: [""],
          insuranceCard: [null as File | null],
        }),

        emergencyContact: this.fb.group({
          emergencyName: [""],
          emergencyRelation: [""],
          emergencyPhone: [""],
          emergencyAlternatePhone: [""],
        }),

        communication: this.fb.group({
          contactMethod: [""],
          appointmentReminder: [""],
        }),

        pharmacy: this.fb.group({
          pharmacyName: [""],
          pharmacyPhone: [""],
          pharmacyAddress: [""],
        }),
      }),

      // STEP 2: Appointment Information
      appointment: this.fb.group({
        preferredDate: [""],
        preferredTime: [""],
        consultationMode: [""],
        visitType: [""],
        reasonForVisit: [""],
        referredBy: [""],

        specialty: [""],
        preferredPhysician: [""],
        referralSource: [""],
        appointmentNotes: [""],
      }),

      // STEP 3: Symptoms
      symptoms: this.fb.group({
        chiefComplaint: [""],
        symptomDuration: [""],
        symptomOnset: [""],

        hpi: this.fb.group({
          location: [""],
          quality: [""],
          severity: [""],
          pattern: [""],
          aggravating: [""],
          relieving: [""],
          progression: [""],
        }),

        associatedSymptoms: [[] as string[]],
        otherSymptoms: [""],

        painLevel: [null as number | null],
        urgency: ["Routine"],
      }),

      // STEP 4: Medical History
      history: this.fb.group({
        medical: this.fb.group({
          existingConditions: [""],
          previousDiagnoses: [""],
          chronicIllnesses: [""],
        }),

        surgical: this.fb.group({
          previousSurgeries: [""],
          surgicalProcedure: [""],
          surgeryDate: [""],
          surgeryNotes: [""],
        }),

        allergies: this.fb.group({
          allergyStatus: [""],
          drugAllergies: [""],
          foodAllergies: [""],
          otherAllergies: [""],
          allergyReaction: [""],
        }),

        noMedications: [false],
        medications: this.fb.array([]),

        vitals: this.fb.group({
          vitalBp: [""],
          vitalHr: [""],
          vitalTemp: [""],
          vitalRr: [""],
          vitalSpo2: [""],
          vitalHeight: [""],
          vitalWeight: [""],
          vitalBmi: [""],
        }),

        screening: this.fb.group({
          redFlags: [""],
          fallRisk: [""],
          mobilityAssist: [""],
          interpreterRequired: [""],
          pregnancyStatus: [""],
        }),

        familyHistory: [[] as string[]],

        lifestyle: this.fb.group({
          smoking: [""],
          alcohol: [""],
          exercise: [""],
          lifestyleNotes: [""],
        }),

        documents: this.fb.group({
          labReports: [[] as File[]],
          medicalReports: [[] as File[]],
        }),
      }),

      // STEP 5: Consent
      consent: this.fb.group({
        consentAccurate: [false],
        consentConsultation: [false],
        consentPrivacy: [false],
        consentTelemedicine: [false],
      }),
    });
  }

  private createMedicationGroup(): FormGroup {
    return this.fb.group({
      name: [""],
      dose: [""],
      route: [""],
      frequency: [""],
      indication: [""],
      takingStatus: [""],
      notes: [""],
    });
  }
  get medicationsArray(): FormArray {
    return this.consultationForm.get("history.medications") as FormArray;
  }

  get patientForm(): FormGroup {
    return this.consultationForm.get("patient") as FormGroup;
  }

  get appointmentForm(): FormGroup {
    return this.consultationForm.get("appointment") as FormGroup;
  }

  get symptomsForm(): FormGroup {
    return this.consultationForm.get("symptoms") as FormGroup;
  }

  get historyForm(): FormGroup {
    return this.consultationForm.get("history") as FormGroup;
  }

  get consentForm(): FormGroup {
    return this.consultationForm.get("consent") as FormGroup;
  }

  get accountForm(): FormGroup {
    return this.patientForm.get("account") as FormGroup;
  }

  onInsuranceCardChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.patientForm.get("insurance.insuranceCard")?.setValue(file);

    this.patientForm.get("insurance.insuranceCard")?.markAsDirty();
  }

  addMedication(): void {
    this.medicationsArray.push(this.createMedicationGroup());
  }

  removeMedication(index: number): void {
    this.medicationsArray.removeAt(index);
  }

  onAccountHolderChange(value: "self" | "other"): void {
    this.accountHolder = value;

    this.patientForm.get("account.accountHolder")?.setValue(value);
    this.patientForm.get("account.accountHolder")?.markAsDirty();

    this.rpState = "search";
  }

  onPatientTypeChange(type: "existing" | "new"): void {
    this.patientType = type;

    this.patientForm.get("patientType")?.setValue(type);
    this.patientForm.get("patientType")?.markAsDirty();

    if (type === "new") {
      this.patientForm.get("personalInfo")?.reset();
      this.patientForm.get("selectedPatientId")?.setValue("");
      this.selectedPatient = null;
    }
  }

  onPatientSelected(patient: ISearchPatientResponseModel): void {
    this.selectedPatient = patient;

    // Explicitly keep the Existing Patient flow
    this.patientType = "existing";

    this.consultationForm.patchValue({
      patient: {
        selectedPatientId: patient.patientId,
        patientType: "existing",
        personalInfo: {
          firstName: patient.firstName ?? "",
          lastName: patient.lastName ?? "",
          phone: patient.phoneNumber ?? "",
          dateOfBirth: toDateInputValue(patient.dateOfBirth),
          gender: patient.gender ?? "",
          email: patient.email ?? "",
        },
      },
    });

    this.goToStep(1);
  }

  clearPatientSearch(): void {
    this.commonFacade.clearPatientSearch();
    this.searchedPatients = [];
    this.selectedPatient = null;
  }

  /**
   * The search dropped its selection (Switch Profile, a new search or Clear): forget this
   * page's copy of the patient. Searching here would replace the search's result list.
   */
  onSwitchPatientProfile(): void {
    this.selectedPatient = null;
    this.consultationForm.patchValue({
      patient: {
        selectedPatientId: null,
        personalInfo: {
          firstName: "",
          lastName: "",
          phone: "",
          dateOfBirth: "",
          gender: "",
          email: "",
        },
      },
    });
  }

  selectSpecialty(specialty: string): void {
    this.selectedSpecialty = specialty;

    // Update the form control
    this.appointmentForm.get("specialty")?.setValue(specialty);

    // Find the selected speciality from API response
    const selected = this.physicianList.find((s) => s.category === specialty);

    // Filter doctors belonging to that speciality
    this.filteredPhysicians = selected?.doctors ?? [];

    // Reset previously selected physician
    this.appointmentForm.get("preferredPhysician")?.reset("");
  }

  selectAllergy(status: string): void {
    this.allergyStatus = status;

    const control = this.historyForm.get("allergies.allergyStatus");
    control?.setValue(status);
    control?.markAsDirty();
  }

  selectUrgency(value: string): void {
    this.urgency = value;

    const control = this.symptomsForm.get("urgency");
    control?.setValue(value);
    control?.markAsDirty();
  }

  selectPainLevel(level: number): void {
    this.painLevel = level;

    const control = this.symptomsForm.get("painLevel");
    control?.setValue(level);
    control?.markAsDirty();
  }

  onPhysicianChange(event: Event) {
    const selectElement = event.target as HTMLSelectElement;
    const associateId = selectElement.value;
    this.preferredPhysician = parseInt(associateId);
    this.loadTimeSlots();
  }

  onPreferredDateChange(event: Event) {
    this.loadTimeSlots();
  }

  /** Slots depend on both physician and date, so reload when either changes. */
  private loadTimeSlots(): void {
    this.appointmentForm.get("preferredTime")?.setValue("");
    this.timeSlots = [];

    const associateId = toNumber(this.appointmentForm.get("preferredPhysician")?.value);
    const date = this.appointmentForm.get("preferredDate")?.value;
    if (!associateId || !date) return;

    const payload: IDataRequestModel = {
      associateId,
      fromDate: date,
      toDate: date,
    };
    this.doctorFacade.getDoctorTimeSlotList(payload);
  }

  get selectedPhysicianName(): string {
    const associateId = toNumber(this.appointmentForm.get("preferredPhysician")?.value);
    return this.filteredPhysicians.find((p) => p.associateId === associateId)?.name ?? "";
  }

  get selectedSlotLabel(): string {
    const slotId = toNumber(this.appointmentForm.get("preferredTime")?.value);
    const slot = this.timeSlots.find((s) => s.slotId === slotId);
    return slot ? `${slot.startTime} - ${slot.endTime}` : "";
  }

  get selectedVisitTypeLabel(): string {
    const id = toNumber(this.appointmentForm.get("visitType")?.value);
    return this.visitTypeList.find((v) => v.statusId === id)?.statusKey ?? "";
  }

  get selectedVisitPurposeLabel(): string {
    const id = toNumber(this.appointmentForm.get("reasonForVisit")?.value);
    return this.visitPurposeList.find((v) => v.statusId === id)?.statusKey ?? "";
  }

  get needsTelemedicineConsent(): boolean {
    const mode = this.appointmentForm.get("consultationMode")?.value;
    return !!mode && mode !== "In Person";
  }

  get isFemalePatient(): boolean {
    return this.patientForm.get("personalInfo.gender")?.value === "Female";
  }

  toggleNoMedications(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;

    this.noMedications = checked;

    const control = this.consultationForm.get("history.noMedications");
    control?.setValue(checked);
    control?.markAsDirty();

    if (checked) {
      this.medicationsArray.clear();
    } else if (this.medicationsArray.length === 0) {
      this.addMedication();
    }
  }

  goToStep(step: number): void {
    if (step < 1 || step > this.totalSteps) return;

    // Going forward checks every step in between; going back is always allowed.
    for (let s = this.currentStep; s < step; s++) {
      const message = this.validateStep(s);
      if (message) {
        this.currentStep = s;
        this.showValidation(message);
        return;
      }
    }

    this.currentStep = step;

    // When navigating to the Patient step,
    // don't reset an already selected patient.
    if (step === 1 && this.selectedPatient) {
      this.patientType = "existing";
    }
  }

  private calculateBMI(): void {
    const heightCm = Number(this.historyForm.get("vitals.vitalHeight")?.value);

    const weightKg = Number(this.historyForm.get("vitals.vitalWeight")?.value);

    const bmiControl = this.historyForm.get("vitals.vitalBmi");

    if (heightCm > 0 && weightKg > 0) {
      const heightM = heightCm / 100;
      const bmi = weightKg / (heightM * heightM);

      bmiControl?.setValue(bmi.toFixed(1), {
        emitEvent: false,
      });
    } else {
      bmiControl?.setValue("", {
        emitEvent: false,
      });
    }
  }

  nextStep(): void {
    if (this.currentStep < this.totalSteps) this.goToStep(this.currentStep + 1);
  }

  /**
   * The checks the API makes (CreatePhysicianConsultationCommandHandler.Validate), per step,
   * so the user is stopped on the step with the problem. Returns the message, or null if fine.
   */
  private validateStep(step: number): string | null {
    const appointment = this.appointmentForm.value;
    const symptoms = this.symptomsForm.value;
    const history = this.historyForm.value;

    switch (step) {
      case 1:
        if (this.patientForm.get("patientType")?.value === "new")
          return "A consultation can only be booked for a registered patient. Please register the patient first, then select them as an existing patient.";
        if (!this.selectedPatient?.patientId || !this.selectedPatient?.profileId)
          return "Please search for and select the patient.";
        return null;

      case 2:
        if (!this.selectedSpecialty) return "Please select a medical specialty.";
        if (!toNumber(appointment.preferredPhysician)) return "Please select a physician.";
        if (!appointment.preferredDate) return "Please select the preferred date.";
        if (!toNumber(appointment.preferredTime)) return "Please select an appointment time.";
        if (!appointment.consultationMode) return "Please select the consultation mode.";
        if (!toNumber(appointment.visitType)) return "Please select the visit type.";
        if (!toNumber(appointment.reasonForVisit)) return "Please select the reason for visit.";
        return null;

      case 3: {
        const complaint = toText(symptoms.chiefComplaint);
        if (!complaint) return "Please enter the chief complaint.";
        if (complaint.length > 500) return "The chief complaint can be at most 500 characters.";
        if (!symptoms.symptomDuration) return "Please select the duration of symptoms.";
        return null;
      }

      case 4: {
        const v = history.vitals ?? {};
        const bp = toText(v.vitalBp);
        if (bp && !/^\d{2,3}\/\d{2,3}$/.test(bp)) return "Blood pressure must look like 120/80.";
        if (outOfRange(toNumber(v.vitalHr), 20, 250)) return "Heart rate must be between 20 and 250 bpm.";
        if (outOfRange(toNumber(v.vitalTemp), 30, 45)) return "Temperature must be between 30 and 45 °C.";
        if (outOfRange(toNumber(v.vitalRr), 4, 80))
          return "Respiratory rate must be between 4 and 80 per minute.";
        if (outOfRange(toNumber(v.vitalSpo2), 50, 100)) return "SpO2 must be between 50 and 100%.";
        if (outOfRange(toNumber(v.vitalHeight), 30, 250)) return "Height must be between 30 and 250 cm.";
        if (outOfRange(toNumber(v.vitalWeight), 1, 500)) return "Weight must be between 1 and 500 kg.";
        return null;
      }

      case 5: {
        const allergies = history.allergies ?? {};
        if (!this.allergyOptions.includes(allergies.allergyStatus))
          return "Please select the allergy status.";
        if (
          allergies.allergyStatus === "Allergies Present" &&
          !toText(allergies.drugAllergies) &&
          !toText(allergies.foodAllergies) &&
          !toText(allergies.otherAllergies)
        )
          return "Please enter at least one allergy.";
        if (
          !history.noMedications &&
          this.filledMedications().some((m) => !toText(m.name) || !m.takingStatus)
        )
          return "Each medication needs a name and a taking status.";
        return null;
      }

      case 6: {
        const consent = this.consentForm.value;
        if (!consent.consentAccurate || !consent.consentConsultation || !consent.consentPrivacy)
          return "Please accept all the required consents.";
        if (this.needsTelemedicineConsent && !consent.consentTelemedicine)
          return "Telemedicine consent is required for a video or telephonic consultation.";
        return null;
      }
    }
    return null;
  }

  /** Medication rows with anything entered; fully empty rows are ignored. */
  private filledMedications(): Record<string, string>[] {
    return (this.medicationsArray.value as Record<string, string>[]).filter((m) =>
      Object.values(m).some((value) => !!toText(value))
    );
  }

  /** Form -> CreatePhysicianConsultationRequestModel. */
  private buildRequest(): CreateConsultationRequest {
    const appointment = this.appointmentForm.value;
    const symptoms = this.symptomsForm.value;
    const history = this.historyForm.value;
    const consent = this.consentForm.value;
    const patient = this.patientForm.value;
    const vitals = history.vitals ?? {};
    const screening = history.screening ?? {};

    return {
      patientId: this.selectedPatient?.patientId ?? 0,
      profileId: this.selectedPatient?.profileId ?? 0,
      appointment: {
        associateId: toNumber(appointment.preferredPhysician) ?? 0,
        slotId: toNumber(appointment.preferredTime) ?? 0,
        consultationMode: appointment.consultationMode,
        visitTypeId: toNumber(appointment.visitType) ?? 0,
        visitPurposeId: toNumber(appointment.reasonForVisit) ?? 0,
        otpTypeId: toNumber(patient.communication?.contactMethod),
        referralSource: toText(appointment.referralSource),
        referredBy: toText(appointment.referredBy),
        notes: toText(appointment.appointmentNotes),
      },
      symptoms: {
        chiefComplaint: toText(symptoms.chiefComplaint) ?? "",
        symptomDuration: symptoms.symptomDuration,
        symptomOnset: toText(symptoms.symptomOnset),
        hpi: {
          location: toText(symptoms.hpi?.location),
          quality: toText(symptoms.hpi?.quality),
          severity: toText(symptoms.hpi?.severity),
          pattern: toText(symptoms.hpi?.pattern),
          aggravating: toText(symptoms.hpi?.aggravating),
          relieving: toText(symptoms.hpi?.relieving),
          progression: toText(symptoms.hpi?.progression),
        },
        associatedSymptoms: symptoms.associatedSymptoms ?? [],
        otherSymptoms: toText(symptoms.otherSymptoms),
        painLevel: symptoms.painLevel ?? null,
        urgency: symptoms.urgency || "Routine",
      },
      history: {
        existingConditions: toText(history.medical?.existingConditions),
        previousDiagnoses: toText(history.medical?.previousDiagnoses),
        chronicIllnesses: toText(history.medical?.chronicIllnesses),
        previousSurgeries: toText(history.surgical?.previousSurgeries),
        surgicalProcedure: toText(history.surgical?.surgicalProcedure),
        surgeryDate: toText(history.surgical?.surgeryDate),
        surgeryNotes: toText(history.surgical?.surgeryNotes),
        allergyStatus: history.allergies?.allergyStatus,
        drugAllergies: toText(history.allergies?.drugAllergies),
        foodAllergies: toText(history.allergies?.foodAllergies),
        otherAllergies: toText(history.allergies?.otherAllergies),
        allergyReaction: toText(history.allergies?.allergyReaction),
        noMedications: !!history.noMedications,
        medications: history.noMedications
          ? []
          : this.filledMedications().map((m) => ({
              name: toText(m["name"]) ?? "",
              dose: toText(m["dose"]),
              route: toText(m["route"]),
              frequency: toText(m["frequency"]),
              indication: toText(m["indication"]),
              takingStatus: m["takingStatus"],
              notes: toText(m["notes"]),
            })),
        familyHistory: history.familyHistory ?? [],
        smoking: toText(history.lifestyle?.smoking),
        alcohol: toText(history.lifestyle?.alcohol),
        exercise: toText(history.lifestyle?.exercise),
        lifestyleNotes: toText(history.lifestyle?.lifestyleNotes),
      },
      vitals: {
        bloodPressure: toText(vitals.vitalBp),
        heartRate: toNumber(vitals.vitalHr),
        temperature: toNumber(vitals.vitalTemp),
        respiratoryRate: toNumber(vitals.vitalRr),
        spO2: toNumber(vitals.vitalSpo2),
        heightCm: toNumber(vitals.vitalHeight),
        weightKg: toNumber(vitals.vitalWeight),
      },
      screening: {
        redFlags: toText(screening.redFlags),
        fallRisk: toText(screening.fallRisk),
        mobilityAssist: toText(screening.mobilityAssist),
        interpreterRequired: toText(screening.interpreterRequired),
        pregnancyStatus: this.isFemalePatient ? toText(screening.pregnancyStatus) : null,
      },
      consent: {
        infoAccuracy: !!consent.consentAccurate,
        treatmentConsent: !!consent.consentConsultation,
        privacyConsent: !!consent.consentPrivacy,
        telemedicineConsent: this.needsTelemedicineConsent ? !!consent.consentTelemedicine : null,
      },
      // HospitalId is taken from the token by the API.
      hospitalId: 0,
      createdBy: "",
    };
  }

  showValidation(
    message: string,
    variant: "info" | "error" | "success" = "info",
    title = "Please Review"
  ): void {
    this.validationMessage = message;
    this.validationVariant = variant;
    this.validationTitle = title;
    this.cdr.markForCheck();
  }

  closeValidation(): void {
    this.validationMessage = "";
    this.cdr.markForCheck();
  }

  closeSuccessModal(): void {
    this.showSuccessModal = false;
    this.cdr.markForCheck();
  }

  /** There is no consultation detail page yet, so show the review summary. */
  viewConsultation(): void {
    this.showSuccessModal = false;
    this.currentStep = this.totalSteps;
    window.scrollTo({ top: 0, behavior: "smooth" });
    this.cdr.markForCheck();
  }

  goToNextAction(page: "payment-gateway" | "lab-service" | "prescription-refill"): void {
    this.router.navigate([`/front-office/${page}`]);
  }

  previousStep(): void {
    if (this.currentStep > 1) this.currentStep--;
  }

  toggleArrayValue(controlPath: string, value: string, event: Event): void {
    const control = this.consultationForm.get(controlPath);
    const checkbox = event.target as HTMLInputElement;

    const currentValues: string[] = control?.value ?? [];

    const updatedValues = checkbox.checked
      ? [...currentValues, value]
      : currentValues.filter((item) => item !== value);

    control?.setValue(updatedValues);
    control?.markAsDirty();
  }

  onDocumentsChange(event: Event, controlName: "labReports" | "medicalReports"): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);

    this.consultationForm.get(`history.documents.${controlName}`)?.setValue(files);

    this.consultationForm.get(`history.documents.${controlName}`)?.markAsDirty();
  }

  /** Keeps the form in this browser's localStorage. Uploaded files are not kept. */
  saveDraft(): void {
    const formValue = this.consultationForm.getRawValue();
    formValue.patient.insurance.insuranceCard = null;
    formValue.history.documents = { labReports: [], medicalReports: [] };

    const draft: ConsultationDraft = {
      savedAt: new Date().toISOString(),
      currentStep: this.currentStep,
      formValue,
      medicationCount: this.medicationsArray.length,
      selectedPatient: this.selectedPatient,
      selectedSpecialty: this.selectedSpecialty,
    };

    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      this.pendingDraft = null;
      this.showValidation(
        "Your draft is saved in this browser. Uploaded files are not included in the draft.",
        "success",
        "Draft Saved"
      );
    } catch {
      this.showValidation("The draft could not be saved in this browser.", "error", "Draft Not Saved");
    }
  }

  restoreDraft(): void {
    const draft = this.pendingDraft;
    this.pendingDraft = null;
    if (!draft) return;

    const value = draft.formValue ?? {};

    this.medicationsArray.clear();
    for (let i = 0; i < (draft.medicationCount ?? 0); i++) this.addMedication();
    this.consultationForm.patchValue(value);

    this.selectedPatient = draft.selectedPatient ?? null;
    this.patientType = value.patient?.patientType === "new" ? "new" : "existing";
    this.selectedSpecialty = draft.selectedSpecialty ?? "";
    this.filteredPhysicians =
      this.physicianList.find((s) => s.category === this.selectedSpecialty)?.doctors ?? [];
    this.preferredPhysician = toNumber(value.appointment?.preferredPhysician) ?? 0;
    this.painLevel = value.symptoms?.painLevel ?? null;
    this.urgency = value.symptoms?.urgency || "Routine";
    this.allergyStatus = value.history?.allergies?.allergyStatus || null;
    this.noMedications = !!value.history?.noMedications;

    // Slots are not in the draft: reload them, then put the saved slot back.
    const slotId = value.appointment?.preferredTime ?? "";
    this.loadTimeSlots();
    this.appointmentForm.get("preferredTime")?.setValue(slotId);

    this.currentStep = Math.min(Math.max(draft.currentStep ?? 1, 1), this.totalSteps);
    this.cdr.markForCheck();
  }

  discardDraft(): void {
    this.clearDraft();
    this.cdr.markForCheck();
  }

  private readDraft(): ConsultationDraft | null {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ConsultationDraft) : null;
    } catch {
      return null;
    }
  }

  private clearDraft(): void {
    this.pendingDraft = null;
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // storage not available; nothing to clear
    }
  }

  searchPatientRequest(payload: ISearchPatientRequestModel): void {
    this.commonFacade.searchPatient(payload);
  }

  submitConsultation(): void {
    if (this.createdConsultation) return;

    for (let step = 1; step <= this.totalSteps; step++) {
      const message = this.validateStep(step);
      if (message) {
        this.currentStep = step;
        this.showValidation(message);
        return;
      }
    }

    this.physicianConsultationFacade.createConsultation(this.buildRequest());
  }

  ngOnDestroy(): void {
    this.physicianConsultationFacade.reset();
    this.destroy$.next();
    this.destroy$.complete();
  }
}
