import { Component, Input, OnDestroy, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  FormBuilder,
  FormGroup,
  FormControl,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
} from "@angular/forms";
import { Store } from "@ngrx/store";
import { Actions, ofType } from "@ngrx/effects";
import { Router } from "@angular/router";
import { HttpClient } from "@angular/common/http";
import { Subject } from "rxjs";
import { filter, take, takeUntil } from "rxjs/operators";

import { AppState } from "src/app/Store/app.state";

import { selectCity, selectCountry, selectState } from "src/app/Store/Auth/auth.selectors";

import { getCities, getCountries, getStates } from "src/app/Store/Auth/auth.actions";

import { getPatientListForReceptionist } from "src/app/Store/Patient/patient.action";

import { selectPatientListForReceptionist } from "src/app/Store/Patient/patient.selectors";

import {
  requestOtpFailure,
  requestOtpSuccess,
} from "src/app/Store/Otp-passwords/otp-passwords.actions";
import { OtpPurpose } from "../../../core/Models/common/otp.model";
import { ReceptionistAppointmentRequestModel } from "../../../core/Models/appointment/appointment.model";

import { MasterFacade } from "../../../Store/Master/master.facade";
import { PatientFacade } from "../../../Store/Patient/patient.facade";
import { CommonFacade } from "../../../Store/Common/common.facade";
import { OtpPasswordsFacade } from "../../../Store/Otp-passwords/otp-passwords.facade";

import {
  ISearchPatientRequestModel,
  ISearchPatientResponseModel,
  PatientProfileResult,
} from "../../../core/Models/common/search-patient.model";

import { SharedPatientSearchComponent } from "../../../shared/Components/shared-patient-search/shared-patient-search.component";
import { LoadStatus } from "../../../utils/enum/load-status.enum";
import { PatientSearchRequest } from "../../../core/Models/common/search-patient-profiles.model";
import { AppointmentFacade } from "../../../Store/Appointments/appointment.facade";
import { IStatusCategory, IStatusMaster } from "../../../core/Models/master/status-master.model";

interface Patient {
  id: number | string;
  patientId?: number;
  profileId?: number;
  firstName: string;
  lastName: string;
  gender?: string;
  dateOfBirth?: string;
  age?: number;
  ageType?: "years" | "months";
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  permanentAddress?: string;
  permanentCity?: string;
  permanentState?: string;
  permanentPinCode?: string;
}

interface ResponsibleParty {
  id?: number | string;
  name: string;
  phone?: string;
  email?: string;
  relation?: string;
  address?: string;
}

@Component({
  selector: "app-booking-patient-information",
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, SharedPatientSearchComponent],
  templateUrl: "./booking-patient-information.component.html",
  styleUrl: "./booking-patient-information.component.css",
  changeDetection: ChangeDetectionStrategy.Default,
})
export class BookingPatientInformationComponent implements OnInit, OnDestroy {
  @Input() doctor!: any;
  @Input() selectedDate = "";
  @Input() selectedSlot: any;

  private destroy$ = new Subject<void>();

  user: any = null;

  // Forms
  bookingForm!: FormGroup;
  patientSearchForm!: FormGroup;
  responsiblePartySearchForm!: FormGroup;
  responsiblePartyForm!: FormGroup;
  insuranceForm!: FormGroup;
  paymentForm!: FormGroup;

  // Patient search
  searchedPatients: ISearchPatientResponseModel[] = [];
  isSearching: any = 1;

  patients: Patient[] = [];
  selectedPatient: Patient | null = null;
  highlightedPatient: Patient | null = null;

  patientType: "existing" | "new" = "existing";

  // Visit options from the master status-key list
  visitPurposes: IStatusMaster[] = [];
  visitTypes: IStatusMaster[] = [];

  // Address data
  states: any[] = [];
  countries: any[] = [];
  cities: any[] = [];
  permanentCities: any[] = [];

  selectedCountryId: number | null = null;

  private activeCityTarget: "city" | "permanentCity" = "city";

  citiesLoading = false;

  // Booking state
  bookingSuccess = false;
  bookingFailed = false;
  bookingErrorMessage = "";
  bookingInProgress = false;
  // Slot chosen on the doctor availability page (kept in the store when this page is opened by route)
  private storeSlotId = 0;

  // Email OTP for the booking: sent from here, verified on the OTP page, which then books
  appointmentOtpSending = false;
  private pendingBookingRequest: ReceptionistAppointmentRequestModel | null = null;

  responsiblePartyOtpModal = false;
  responsiblePartyChannelModal = false;

  otp = "";
  otpError = "";
  otpTimeRemaining = 60;
  private otpTimer?: ReturnType<typeof setInterval>;

  otpMethod: "mobile" | "email" | "none" | null = null;
  rpOtpChannel: "phone" | "email" | "none" = "phone";

  // Modal state
  selectPatientModal = false;
  savedInfoModal = false;
  insuranceModal = false;
  paymentModal = false;

  // Responsible party
  responsiblePartySearchError = "";
  responsiblePartyFound: ResponsibleParty | null = null;
  responsiblePartySearched = false;
  responsiblePartyNotFound = false;

  // Other state
  accountHolder: "self" | "other" | null = null;
  insuranceChoice: "yes" | "no" | null = null;
  // Set once the insurance / payment popup has been confirmed for the current choice
  insuranceConfirmed: "yes" | "no" | null = null;
  patientFormError = "";
  // Same options as the patient registration page
  paymentTypes = ["Credit Card", "Debit Card"];
  // Field errors appear only after Confirm has been clicked for that form
  private submittedForms = new Set<FormGroup>();

  linkedAccountMessage = "";

  savedInfoType: "phone" | "email" | null = null;
  savedInfoPatient: Patient | null = null;

  patientProfiles$ = this.commonFacade.searchedpatientsProfiles$;
  isSearching$ = this.commonFacade.patientSearchLoadingStatus$;
  LoadStatus = LoadStatus;

  constructor(
    private fb: FormBuilder,
    private store: Store<AppState>,
    private router: Router,
    private http: HttpClient,
    private actions$: Actions,
    private masterFacade: MasterFacade,
    private otpPasswordsFacade: OtpPasswordsFacade,
    private patientFacade: PatientFacade,
    private commonFacade: CommonFacade,
    private appointmentFacade: AppointmentFacade
  ) {}

  get patientDobControl(): FormControl {
    return this.patientSearchForm.get("dob") as FormControl;
  }

  ngOnInit(): void {
    this.loadUser();
    this.createForms();
    this.lockPatientFields();
    this.InitialApiCall();
    this.loadPatients();
    this.setupFormSubscriptions();
    this.setupPatientSearchSubscriptions();
    this.setupBookingOtpSubscription();

    this.appointmentFacade.selectedSlotId$
      .pipe(takeUntil(this.destroy$))
      .subscribe((slotId) => (this.storeSlotId = Number(slotId) || 0));
  }

  private loadUser(): void {
    try {
      this.user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      this.user = null;
    }
  }

  // =====================================================
  // FORMS
  // =====================================================

  private createForms(): void {
    this.bookingForm = this.fb.group({
      patientType: ["existing", Validators.required],

      patientId: [null],
      profileId: [null],

      firstName: ["", Validators.required],
      lastName: ["", Validators.required],
      gender: ["", Validators.required],
      dateOfBirth: ["", [Validators.required, this.notFutureDate]],

      age: ["", [Validators.required, Validators.min(0)]],
      ageType: ["years", Validators.required],
      ageTypeId: [null],

      phone: ["", [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],

      email: ["", [Validators.required, Validators.email]],

      address: ["", Validators.required],
      city: ["", Validators.required],
      state: ["", Validators.required],

      pinCode: ["", [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],

      sameAsPresentAddress: [false],

      permanentAddress: ["", Validators.required],
      permanentCity: ["", Validators.required],
      permanentState: ["", Validators.required],
      permanentCountry: ["", Validators.required],

      permanentPinCode: ["", [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],

      visitPurpose: ["", Validators.required],
      visitType: ["", Validators.required],

      otp: ["", Validators.required],
      insurance: ["", Validators.required],

      accountHolder: [""],
      accountHolderName: [""],
      relationToPatient: [""],
      relationTypeId: [null],
    });

    this.patientSearchForm = this.fb.group({
      search: [""],
      dob: [""],
    });

    this.responsiblePartySearchForm = this.fb.group({
      mobile: ["", Validators.pattern(/^[0-9]{10}$/)],
      name: [""],
      dob: [""],
    });

    this.responsiblePartyForm = this.fb.group({
      accountHolder: ["", Validators.required],
      accountHolderName: [""],
      relationToPatient: [""],
    });

    this.insuranceForm = this.fb.group({
      provider: ["", Validators.required],
      policy: ["", Validators.required],
      groupId: ["", Validators.required],
      holderName: ["", [Validators.required, Validators.pattern(/^[A-Za-z]+(?: [A-Za-z]+)*$/)]],
      address: ["", Validators.required],
    });

    this.paymentForm = this.fb.group({
      paymentType: ["", Validators.required],
      cardHolder: ["", [Validators.required, Validators.pattern(/^[A-Za-z]+(?: [A-Za-z]+)*$/)]],
      cardNumber: ["", [Validators.required, this.cardNumberValidator]],
      expiry: ["", [Validators.required, this.expiryValidator]],
    });
  }

  // =====================================================
  // INITIAL API CALLS
  // =====================================================

  private InitialApiCall(): void {
    this.store.dispatch(getCountries());

    this.masterFacade.getStatusKeyList();

    if (this.user?.refId) {
      this.store.dispatch(
        getPatientListForReceptionist({
          receptionistId: this.user.refId,
        })
      );
    }

    this.store
      .select(selectCountry)
      .pipe(
        filter((res: any) => {
          const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];

          return list.length > 0;
        }),
        take(1),
        takeUntil(this.destroy$)
      )
      .subscribe((res: any) => {
        this.countries = Array.isArray(res) ? res : (res?.data ?? []);
        this.getCurrentLocation();
      });

    this.store
      .select(selectState)
      .pipe(takeUntil(this.destroy$))
      .subscribe((res: any) => {
        this.states = Array.isArray(res) ? res : (res?.data ?? []);
      });

    this.store
      .select(selectCity)
      .pipe(takeUntil(this.destroy$))
      .subscribe((res: any) => {
        const cityList = Array.isArray(res) ? res : (res?.data ?? []);

        if (this.activeCityTarget === "permanentCity") {
          this.permanentCities = cityList;
        } else {
          this.cities = cityList;
        }

        this.citiesLoading = false;
      });

    this.masterFacade.statusKeyList$
      .pipe(takeUntil(this.destroy$))
      .subscribe((res: IStatusCategory[] | null) => {
        const categories = Array.isArray(res) ? res : [];
        const statusesOf = (category: string) =>
          categories.find((item) => item.category === category)?.statuses ?? [];

        this.visitPurposes = statusesOf("VisitPurpose");
        this.visitTypes = statusesOf("VisitType");
      });

    this.store
      .select(selectPatientListForReceptionist)
      .pipe(takeUntil(this.destroy$))
      .subscribe((res: any) => {
        console.log("Patients:", res);
      });
  }

  private loadPatients(): void {
    this.patientFacade.selectPatientListByReceptionList$
      .pipe(takeUntil(this.destroy$))
      .subscribe((data: any) => {
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];

        this.patients = list.map((item: any) => ({
          ...item,
          id: item.id ?? item.patientId,
          patientId: item.patientId ?? item.id,
          firstName: item.firstName ?? "",
          lastName: item.lastName ?? "",
          phone: item.phone ?? item.phoneNumber ?? "",
        }));
      });
  }

  // =====================================================
  // SHARED PATIENT SEARCH
  // =====================================================

  private setupPatientSearchSubscriptions(): void {
    this.commonFacade.searchedPatient$.pipe(takeUntil(this.destroy$)).subscribe((res: any) => {
      this.searchedPatients = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
    });

    this.commonFacade.patientSearchLoadingStatus$
      .pipe(takeUntil(this.destroy$))
      .subscribe((status: any) => {
        this.isSearching = status;
      });
  }

  searchPatientRequest(payload: PatientSearchRequest): void {
    console.log("searchPatientRequest");
    this.commonFacade.searchPatientProfiles(payload);
  }

  clearPatientSearch(): void {
    this.commonFacade.clearPatientSearch();

    this.searchedPatients = [];
    this.selectedPatient = null;
  }

  onSwitchPatientProfile(): void {
    this.clearPatientDetails();
  }
  onPatientTypeChange(type: string): void {
    if (type === "new") {
      this.commonFacade.redirectToPatientRegistration();
    }
  }
  onProfileSelected(profile: PatientProfileResult): void {
    if (!profile) return;

    const p = profile as any;
    const dob = this.toIsoDate(p.dateOfBirth); // "01/20/2005 00:00:00" -> "2005-01-20"

    this.patientType = "existing";
    this.patientFormError = "";

    this.selectedPatient = {
      id: p.patientId ?? p.profileId,
      patientId: p.patientId,
      profileId: p.profileId,
      firstName: p.firstName ?? "",
      lastName: p.lastName ?? "",
      phone: p.phoneNumber ?? "",
      dateOfBirth: dob,
      gender: p.gender ?? "",
      email: p.email ?? "",
    };

    this.bookingForm.patchValue({
      patientId: p.patientId ?? null,
      profileId: p.profileId ?? null,
      relationTypeId: p.relationTypeId ?? null,

      firstName: p.firstName ?? "",
      lastName: p.lastName ?? "",
      gender: p.gender ?? "",
      dateOfBirth: dob, // <-- was the old slice(0, 10) line
      phone: p.phoneNumber ?? "",
      email: p.email ?? "",
    });

    // No usable DOB: fall back to the age the API sent (age: 21, ageTypeName: "Years")
    if (!dob && p.age != null) {
      this.bookingForm.patchValue({
        age: p.age,
        ageType: String(p.ageTypeName ?? "")
          .toLowerCase()
          .startsWith("month")
          ? "months"
          : "years",
      });
    }

    this.lockPatientFields();
    this.linkedAccountMessage = "";
  }

  // =====================================================
  // APPOINTMENT BOOKING
  // =====================================================

  async submitBooking(): Promise<void> {
    this.bookingErrorMessage = "";
    this.bookingSuccess = false;
    this.bookingFailed = false;
    this.patientFormError = "";
    this.submittedForms.add(this.bookingForm);

    if (!this.bookingForm.get("profileId")?.value) {
      this.patientFormError = "Please search for and select a patient profile before continuing.";
      return;
    }

    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    const insurance = this.bookingForm.get("insurance")?.value;
    if (insurance === "yes" && this.insuranceConfirmed !== "yes") {
      this.insuranceModal = true;
      return;
    }
    if (insurance === "no" && this.insuranceConfirmed !== "no") {
      this.paymentModal = true;
      return;
    }

    if (!this.slotId) {
      this.bookingErrorMessage =
        "No time slot is selected. Please go back to Doctor Availability and choose a slot.";
      return;
    }

    const otpMethod = this.bookingForm.get("otp")?.value;

    if (otpMethod === "mobile") {
      this.bookingErrorMessage =
        "Mobile OTP verification is not available yet. Please select Email Address or None.";
      return;
    }

    if (otpMethod === "email") {
      // OTP first: the code goes to the account holder's email, then the OTP page books the appointment
      this.sendBookingOtp();
      return;
    }
  }

  get slotId(): number {
    return Number(this.selectedSlot?.slotId) || this.storeSlotId;
  }

  /** The booking request; the OTP page sends it to CreateAppointmentByReceptionist once the OTP is verified. */
  private buildBookingRequest(otpMethod: "email"): ReceptionistAppointmentRequestModel {
    const hasInsurance = this.bookingForm.get("insurance")?.value === "yes";
    const toId = (value: unknown) => Number(value) || null;

    return {
      patientId: Number(this.bookingForm.get("patientId")?.value) || 0,
      profileId: Number(this.bookingForm.get("profileId")?.value) || 0,
      slotId: this.slotId,
      visitPurposeId: toId(this.bookingForm.get("visitPurpose")?.value),
      visitTypeId: toId(this.bookingForm.get("visitType")?.value),
      otpMethod,
      insurance: hasInsurance,
      insuranceData: hasInsurance
        ? {
            provider: this.insuranceForm.get("provider")?.value ?? "",
            policy: this.insuranceForm.get("policy")?.value ?? "",
            groupId: this.insuranceForm.get("groupId")?.value ?? "",
            holderName: this.insuranceForm.get("holderName")?.value ?? "",
            address: this.insuranceForm.get("address")?.value ?? "",
          }
        : null,
      paymentData: hasInsurance
        ? null
        : {
            paymentType: this.paymentForm.get("paymentType")?.value ?? "",
            cardHolder: this.paymentForm.get("cardHolder")?.value ?? "",
            cardNumber: this.digitsOnly(this.paymentForm.get("cardNumber")?.value),
            expiry: this.paymentForm.get("expiry")?.value ?? "",
          },
    };
  }

  /**
   * Auth/RequestOtp with purpose Appointment and referenceId = profile id: the server sends the code to the
   * profile's account holder email. When it is sent, the OTP page opens with the booking request.
   */
  sendBookingOtp(): void {
    if (this.appointmentOtpSending) return;

    this.pendingBookingRequest = this.buildBookingRequest("email");
    this.appointmentOtpSending = true;
    this.otpPasswordsFacade.requestOtp("", OtpPurpose.Appointment, this.pendingBookingRequest.profileId);
  }

  private setupBookingOtpSubscription(): void {
    this.actions$
      .pipe(
        ofType(requestOtpSuccess, requestOtpFailure),
        filter((action) => action.purpose === OtpPurpose.Appointment),
        takeUntil(this.destroy$)
      )
      .subscribe((action) => {
        this.appointmentOtpSending = false;

        if (action.type === requestOtpSuccess.type && this.pendingBookingRequest) {
          const response = (action as ReturnType<typeof requestOtpSuccess>).response;
          this.router.navigate(["/front-office/otp-verification-for-appointment"], {
            state: {
              flow: "receptionist-booking",
              bookingRequest: this.pendingBookingRequest,
              otpMessage: response?.responseMessage ?? "",
            },
          });
          return;
        }

        this.bookingErrorMessage = (action as ReturnType<typeof requestOtpFailure>).error;
      });
  }

  // =====================================================
  // COUNTRY, STATE AND CITY
  // =====================================================

  onCountryChange(event: Event): void {
    const countryId = Number((event.target as HTMLSelectElement).value);

    this.selectedCountryId = countryId || null;

    this.bookingForm.patchValue({
      permanentState: "",
      permanentCity: "",
    });

    this.permanentCities = [];

    if (countryId) {
      this.getStatesByCountry(countryId);
    }
  }

  onStateChange(event: Event, target: "state" | "permanentState" = "state"): void {
    const stateId = Number((event.target as HTMLSelectElement).value);

    const cityControl = target === "permanentState" ? "permanentCity" : "city";

    if (!stateId) {
      if (target === "permanentState") {
        this.permanentCities = [];
      } else {
        this.cities = [];
      }

      this.bookingForm.patchValue({
        [cityControl]: "",
      });

      return;
    }

    this.activeCityTarget = cityControl;
    this.citiesLoading = true;

    this.bookingForm.patchValue({
      [cityControl]: "",
    });

    this.getCitiesByState(stateId);
  }

  private getCitiesByState(stateId: number): void {
    this.store.dispatch(
      getCities({
        stateId,
      })
    );
  }

  private getStatesByCountry(countryId: number): void {
    this.store.dispatch(
      getStates({
        countryId,
      })
    );
  }

  // =====================================================
  // CURRENT LOCATION
  // =====================================================

  private getCurrentLocation(): void {
    if (!navigator.geolocation) {
      console.log("Geolocation is not supported by this browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.getCountryFromLocation(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        console.log("Unable to get current location:", error);
      }
    );
  }

  private getCountryFromLocation(latitude: number, longitude: number): void {
    const url =
      "https://nominatim.openstreetmap.org/reverse" +
      `?format=jsonv2&lat=${latitude}&lon=${longitude}`;

    this.http
      .get<any>(url)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const countryCode = response?.address?.country_code?.toUpperCase();

          if (countryCode) {
            this.findCountryAndLoadStates(countryCode);
          }
        },
        error: (error) => {
          console.error("Reverse geocoding failed:", error);
        },
      });
  }

  private findCountryAndLoadStates(countryCode: string): void {
    const country = this.countries.find(
      (item: any) => item.countryCode?.toUpperCase() === countryCode.toUpperCase()
    );

    if (!country) {
      console.log("Country not found in API list:", countryCode);
      return;
    }

    this.selectedCountryId = country.countryId;

    this.bookingForm.patchValue({
      permanentCountry: country.countryId,
    });

    this.getStatesByCountry(country.countryId);
  }

  // =====================================================
  // FORM VALUE SUBSCRIPTIONS
  // =====================================================

  private setupFormSubscriptions(): void {
    this.bookingForm
      .get("sameAsPresentAddress")
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((checked) => {
        if (checked) {
          this.copyPresentAddress();
        }
        this.setPermanentAddressLocked(!!checked);
      });

    // Keep the permanent address mirrored while "Same as Present Address" is ticked
    ["address", "state", "city", "pinCode"].forEach((name) =>
      this.bookingForm
        .get(name)
        ?.valueChanges.pipe(takeUntil(this.destroy$))
        .subscribe(() => {
          if (this.bookingForm.get("sameAsPresentAddress")?.value) {
            this.copyPresentAddress();
          }
        })
    );

    this.bookingForm
      .get("insurance")
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        this.insuranceChoice = value;
        this.insuranceConfirmed = null;

        this.insuranceModal = value === "yes";
        this.paymentModal = value === "no";
      });

    this.bookingForm
      .get("accountHolder")
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        this.accountHolder = value;
      });
    this.bookingForm
      .get("dateOfBirth")
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((dob: string | null) => this.updateAgeFromDob(dob));
  }

  // =====================================================
  // EXISTING PATIENT MODAL
  // =====================================================

  get filteredPatients(): Patient[] {
    const search = this.patientSearchForm?.get("search")?.value?.trim()?.toLowerCase() || "";

    const dob = this.patientSearchForm?.get("dob")?.value || "";

    return this.patients.filter((patient) => {
      const fullName = `${patient.firstName} ${patient.lastName}`.toLowerCase();

      const matchesName = !search || fullName.includes(search);
      const matchesDob = !dob || patient.dateOfBirth === dob;

      return matchesName && matchesDob;
    });
  }

  openSelectPatientModal(): void {
    this.selectPatientModal = true;

    this.patientSearchForm.reset({
      search: "",
      dob: "",
    });

    this.highlightedPatient = null;
  }

  closeSelectPatientModal(): void {
    this.selectPatientModal = false;
  }

  selectPatient(patient: Patient): void {
    this.highlightedPatient = patient;
  }

  confirmPatientSelection(): void {
    if (!this.highlightedPatient) {
      return;
    }

    const patient = this.highlightedPatient;

    this.selectedPatient = patient;

    this.bookingForm.patchValue({
      patientId: patient.patientId ?? patient.id,
      profileId: patient.profileId ?? null,

      firstName: patient.firstName ?? "",
      lastName: patient.lastName ?? "",
      gender: patient.gender ?? "",
      dateOfBirth: patient.dateOfBirth ?? "",
      age: patient.age ?? "",
      ageType: patient.ageType ?? "years",

      phone: patient.phone ?? "",
      email: patient.email ?? "",

      address: patient.address ?? "",
      city: patient.city ?? "",
      state: patient.state ?? "",
      pinCode: patient.pinCode ?? "",

      permanentAddress: patient.permanentAddress ?? "",
      permanentCity: patient.permanentCity ?? "",
      permanentState: patient.permanentState ?? "",
      permanentPinCode: patient.permanentPinCode ?? "",
    });

    this.closeSelectPatientModal();
  }

  // =====================================================
  // RESPONSIBLE PARTY
  // =====================================================

  searchResponsibleParty(): void {
    const form = this.responsiblePartySearchForm;

    const mobile = (form.get("mobile")?.value || "").trim();
    const name = (form.get("name")?.value || "").trim();
    const dob = form.get("dob")?.value || "";

    this.responsiblePartySearchError = "";
    this.responsiblePartyFound = null;
    this.responsiblePartyNotFound = false;
    this.responsiblePartySearched = false;

    if (!mobile && !name) {
      this.responsiblePartySearchError = "Please enter mobile number or patient full name.";
      return;
    }

    if (mobile && !/^[0-9]{10}$/.test(mobile)) {
      this.responsiblePartySearchError = "Please enter a valid 10-digit mobile number.";
      return;
    }

    const result = this.patients.find((patient) => {
      const patientFullName = `${patient.firstName} ${patient.lastName}`.trim().toLowerCase();

      if (mobile) {
        return patient.phone === mobile;
      }

      if (name) {
        const nameMatch = patientFullName === name.toLowerCase();

        return dob ? nameMatch && patient.dateOfBirth === dob : nameMatch;
      }

      return false;
    });

    this.responsiblePartySearched = true;

    if (result) {
      this.responsiblePartyFound = {
        id: result.id,
        name: `${result.firstName} ${result.lastName}`,
        phone: result.phone,
        email: result.email,
      };

      this.responsiblePartyNotFound = false;
    } else {
      this.responsiblePartyFound = null;
      this.responsiblePartyNotFound = true;
    }
  }

  continueWithAccount(): void {
    if (!this.responsiblePartyFound) {
      return;
    }

    this.linkedAccountMessage = `Account linked with ${this.responsiblePartyFound.name}`;

    this.responsiblePartyChannelModal = true;
  }

  searchAgainResponsibleParty(): void {
    this.responsiblePartyFound = null;
    this.responsiblePartyNotFound = false;
    this.responsiblePartySearched = false;
    this.responsiblePartySearchError = "";

    this.responsiblePartySearchForm.reset();
  }

  // =====================================================
  // RESPONSIBLE PARTY OTP
  // =====================================================

  continueResponsiblePartyChannel(): void {
    this.responsiblePartyChannelModal = false;
    this.responsiblePartyOtpModal = true;
    this.otpError = "";

    this.startOtpTimer();
  }

  closeResponsiblePartyChannelModal(): void {
    this.responsiblePartyChannelModal = false;
  }

  closeResponsiblePartyOtpModal(): void {
    this.responsiblePartyOtpModal = false;
    this.stopOtpTimer();
  }

  changeRpOtpChannel(): void {
    this.responsiblePartyOtpModal = false;
    this.responsiblePartyChannelModal = true;
    this.stopOtpTimer();
  }

  verifyResponsiblePartyOtp(): void {
    // MOCK ONLY: Replace with the actual OTP verification API.
    if (this.otp === "1234") {
      this.responsiblePartyOtpModal = false;
      this.linkedAccountMessage = "Responsible party verified successfully.";

      this.stopOtpTimer();
    } else {
      this.otpError = "Incorrect OTP. Please try again.";
    }
  }

  resendOtp(): void {
    this.otp = "";
    this.otpError = "";
    this.startOtpTimer();
  }

  startOtpTimer(): void {
    this.stopOtpTimer();

    this.otpTimeRemaining = 60;

    this.otpTimer = setInterval(() => {
      this.otpTimeRemaining--;

      if (this.otpTimeRemaining <= 0) {
        this.stopOtpTimer();
      }
    }, 1000);
  }

  stopOtpTimer(): void {
    if (this.otpTimer) {
      clearInterval(this.otpTimer);
      this.otpTimer = undefined;
    }
  }

  get otpTimerText(): string {
    const minutes = Math.floor(this.otpTimeRemaining / 60)
      .toString()
      .padStart(2, "0");

    const seconds = (this.otpTimeRemaining % 60).toString().padStart(2, "0");

    return `${minutes}:${seconds}`;
  }

  // =====================================================
  // INSURANCE
  // =====================================================

  openInsuranceModal(): void {
    this.insuranceModal = true;
  }

  closeInsuranceModal(): void {
    this.insuranceModal = false;
    this.submittedForms.delete(this.insuranceForm);
    if (this.insuranceConfirmed !== "yes") this.clearInsuranceChoice();
  }

  private clearInsuranceChoice(): void {
    this.bookingForm.get("insurance")?.setValue("", { emitEvent: false });
    this.insuranceChoice = null;
    this.insuranceConfirmed = null;
  }

  confirmInsurance(): void {
    this.submittedForms.add(this.insuranceForm);
    if (this.insuranceForm.invalid) {
      this.insuranceForm.markAllAsTouched();
      return;
    }

    this.insuranceModal = false;
    this.insuranceConfirmed = "yes";
  }

  // =====================================================
  // PAYMENT
  // =====================================================

  openPaymentModal(): void {
    this.paymentModal = true;
  }

  closePaymentModal(): void {
    this.paymentModal = false;
    this.submittedForms.delete(this.paymentForm);
    if (this.insuranceConfirmed !== "no") this.clearInsuranceChoice();
  }

  confirmPayment(): void {
    this.submittedForms.add(this.paymentForm);
    if (this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      return;
    }

    this.paymentModal = false;
    this.insuranceConfirmed = "no";
  }

  // =====================================================
  // ADDRESS
  // =====================================================

  copyPresentAddress(): void {
    this.bookingForm.patchValue({
      permanentCountry: this.selectedCountryId,
      permanentAddress: this.bookingForm.get("address")?.value,
      permanentCity: this.bookingForm.get("city")?.value,
      permanentState: this.bookingForm.get("state")?.value,
      permanentPinCode: this.bookingForm.get("pinCode")?.value,
    });

    this.permanentCities = [...this.cities];
  }

  // =====================================================
  // SAVED INFO
  // =====================================================

  closeSavedInfoModal(): void {
    this.savedInfoModal = false;
  }

  useSavedInfo(): void {
    if (!this.savedInfoPatient) {
      return;
    }

    this.bookingForm.patchValue({
      firstName: this.savedInfoPatient.firstName ?? "",
      lastName: this.savedInfoPatient.lastName ?? "",
      gender: this.savedInfoPatient.gender ?? "",
      dateOfBirth: this.savedInfoPatient.dateOfBirth ?? "",
      age: this.savedInfoPatient.age ?? "",
      phone: this.savedInfoPatient.phone ?? "",
      email: this.savedInfoPatient.email ?? "",
      address: this.savedInfoPatient.address ?? "",
      city: this.savedInfoPatient.city ?? "",
      state: this.savedInfoPatient.state ?? "",
      pinCode: this.savedInfoPatient.pinCode ?? "",
    });

    this.savedInfoModal = false;
  }

  useNewInfo(): void {
    this.savedInfoModal = false;
  }

  // =====================================================
  // CLEAR
  // =====================================================

  clearPatientDetails(): void {
    this.selectedPatient = null;

    this.bookingForm.patchValue({
      patientId: null,
      profileId: null,
      relationTypeId: null,
      firstName: "",
      lastName: "",
      gender: "",
      dateOfBirth: "",
      age: "",
      ageType: "years",
      phone: "",
      email: "",
    });
  }

  clearForm(): void {
    this.submittedForms.clear();
    this.bookingErrorMessage = "";
    this.bookingForm.reset(
      {
        patientType: "existing",
        ageType: "years",
        sameAsPresentAddress: false,
      },
      { emitEvent: false }
    );

    this.patientType = "existing";
    this.selectedPatient = null;
    this.highlightedPatient = null;

    this.insuranceChoice = null;
    this.insuranceConfirmed = null;
    this.patientFormError = "";
    this.setPermanentAddressLocked(false);
    this.accountHolder = null;

    this.linkedAccountMessage = "";
    this.bookingErrorMessage = "";
    this.bookingSuccess = false;
    this.bookingFailed = false;

    this.insuranceForm.reset();
    this.paymentForm.reset();

    this.closeSelectPatientModal();
    this.closeInsuranceModal();
    this.closePaymentModal();

    this.clearPatientSearch();
  }

  isInvalid(controlName: string): boolean {
    const control = this.bookingForm.get(controlName);

    return !!(control && control.invalid && (control.touched || control.dirty));
  }

  private readonly patientDetailFields = [
    "firstName",
    "lastName",
    "gender",
    "dateOfBirth",
    "age",
    "ageType",
  ];

  // ---- validator (class property, so it exists before createForms runs) ----
  private notFutureDate = (control: AbstractControl): ValidationErrors | null => {
    const value = control.value as string;
    return value && value > this.todayIso ? { futureDate: true } : null;
  };

  // ---- payment validators (class properties, so they exist before createForms runs) ----

  // 13–19 digits that pass the Luhn checksum; spaces are allowed for readability
  // Card networks by their leading digits, with the lengths each network issues.
  // Checked in order, so the more specific prefixes come first.
  private readonly cardTypes: {
    name: string;
    prefix: RegExp;
    lengths: number[];
    groups: number[];
  }[] = [
    { name: "American Express", prefix: /^3[47]/, lengths: [15], groups: [4, 6, 5] },
    { name: "Diners Club", prefix: /^3(?:0[0-5]|[689])/, lengths: [14], groups: [4, 6, 4] },
    {
      name: "JCB",
      prefix: /^35(?:2[89]|[3-8])/,
      lengths: [16, 17, 18, 19],
      groups: [4, 4, 4, 4, 3],
    },
    { name: "Visa", prefix: /^4/, lengths: [13, 16, 19], groups: [4, 4, 4, 4, 3] },
    {
      name: "Mastercard",
      prefix: /^(?:5[1-5]|222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/,
      lengths: [16],
      groups: [4, 4, 4, 4],
    },
    { name: "RuPay", prefix: /^(?:508|60|65|81|82)/, lengths: [16], groups: [4, 4, 4, 4] },
    { name: "UnionPay", prefix: /^62/, lengths: [16, 17, 18, 19], groups: [4, 4, 4, 4, 3] },
    {
      name: "Maestro",
      prefix: /^(?:5[06-8]|6[37])/,
      lengths: [13, 14, 15, 16, 17, 18, 19],
      groups: [4, 4, 4, 4, 3],
    },
  ];

  private cardTypeOf(digits: string) {
    return this.cardTypes.find((type) => type.prefix.test(digits)) ?? null;
  }

  private cardNumberValidator = (control: AbstractControl): ValidationErrors | null => {
    const digits = this.digitsOnly(control.value);
    if (!digits) return null; // "required" reports the empty case

    const type = this.cardTypeOf(digits);
    if (!type) return { cardType: true };
    if (!type.lengths.includes(digits.length))
      return { cardLength: { type: type.name, lengths: type.lengths } };
    return this.passesLuhn(digits) ? null : { cardChecksum: true };
  };

  // MM/YY with a real month, and not earlier than the current month
  private expiryValidator = (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? "").trim();
    if (!value) return null;

    const match = value.match(/^(0[1-9]|1[0-2])\/(\d{2})$/);
    if (!match) return { expiryFormat: true };

    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    const now = new Date();
    const expired =
      year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1);
    return expired ? { expiryPast: true } : null;
  };

  private digitsOnly(value: unknown): string {
    return String(value ?? "").replace(/\D/g, "");
  }

  private passesLuhn(digits: string): boolean {
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
      let digit = Number(digits[digits.length - 1 - i]);
      if (i % 2 === 1) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
    }
    return sum % 10 === 0;
  }

  // Keeps only digits and groups them in fours: "4111 1111 1111 1111"
  onCardNumberInput(event: Event): void {
    const typed = this.digitsOnly((event.target as HTMLInputElement).value);
    const type = this.cardTypeOf(typed);
    // Stop at the longest length the card's network issues, and group digits the way the card prints them
    const digits = typed.slice(0, type ? Math.max(...type.lengths) : 19);
    const parts: string[] = [];
    let index = 0;
    for (const size of type?.groups ?? [4, 4, 4, 4, 3]) {
      if (index >= digits.length) break;
      parts.push(digits.slice(index, index + size));
      index += size;
    }
    this.paymentForm.get("cardNumber")?.setValue(parts.join(" "));
  }

  // Drops anything that isn't a letter or a single space while typing (name fields)
  onLettersOnlyInput(event: Event, form: FormGroup, name: string): void {
    const value = (event.target as HTMLInputElement).value;
    const lettersOnly = value
      .replace(/[^A-Za-z ]/g, "")
      .replace(/ {2,}/g, " ")
      .replace(/^ /, "");
    if (lettersOnly !== value) form.get(name)?.setValue(lettersOnly);
  }

  // Keeps only digits and inserts the slash: "0828" -> "08/28"
  onExpiryInput(event: Event): void {
    const digits = this.digitsOnly((event.target as HTMLInputElement).value).slice(0, 4);
    const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    this.paymentForm.get("expiry")?.setValue(formatted);
  }

  /**
   * Message for the first failing validator on a control, once the user has touched it.
   * Disabled (locked) controls have no errors, so they never show one.
   */
  fieldError(
    form: FormGroup,
    name: string,
    label: string,
    messages: { required?: string; pattern?: string } = {}
  ): string {
    const control = form.get(name);
    if (!this.submittedForms.has(form) || !control?.errors) return "";

    const e = control.errors;
    if (e["required"]) return messages.required ?? `${label} is required.`;
    if (e["pattern"]) return messages.pattern ?? `Please enter a valid ${label.toLowerCase()}.`;
    if (e["email"]) return "Please enter a valid email address.";
    if (e["min"]) return `${label} cannot be negative.`;
    if (e["futureDate"]) return `${label} cannot be in the future.`;
    return "";
  }

  paymentFieldError(name: "cardNumber" | "expiry"): string {
    const control = this.paymentForm.get(name);
    if (!this.submittedForms.has(this.paymentForm) || !control?.errors) return "";

    const e = control.errors;
    if (e["required"])
      return name === "cardNumber" ? "Card number is required." : "Expiry date is required.";
    if (e["cardType"]) return "Card type not recognised. Please check the card number.";
    if (e["cardLength"]) {
      const { type, lengths } = e["cardLength"] as { type: string; lengths: number[] };
      // A continuous run reads as "13 to 19"; separate lengths as "13, 16 or 19"
      const continuous = lengths.every((length, i) => i === 0 || length === lengths[i - 1] + 1);
      const allowed =
        continuous && lengths.length > 2
          ? `${lengths[0]} to ${lengths[lengths.length - 1]}`
          : `${lengths.slice(0, -1).join(", ")}${lengths.length > 1 ? " or " : ""}${lengths[lengths.length - 1]}`;
      return `${type} card numbers must be ${allowed} digits.`;
    }
    if (e["cardChecksum"]) return "Please enter a valid card number.";
    if (e["expiryFormat"]) return "Enter the expiry date as MM/YY.";
    if (e["expiryPast"]) return "This card has expired.";
    return "";
  }

  get todayIso(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  isLocked(controlName: string): boolean {
    return !!this.bookingForm.get(controlName)?.disabled;
  }

  private calculateAge(dob: string): { age: number; ageType: "years" | "months" } | null {
    const [y, m, d] = dob.split("-").map(Number);
    if (!y || !m || !d) return null;

    const today = new Date();
    if (new Date(y, m - 1, d) > today) return null;

    let months = (today.getFullYear() - y) * 12 + (today.getMonth() - (m - 1));
    if (today.getDate() < d) months--;
    months = Math.max(months, 0);

    // under 12 months shows in months, like the Year(s)/Month(s) toggle expects
    return months < 12
      ? { age: months, ageType: "months" }
      : { age: Math.floor(months / 12), ageType: "years" };
  }

  private updateAgeFromDob(dob: string | null): void {
    const result = dob ? this.calculateAge(dob) : null;

    this.bookingForm.patchValue(result ?? { age: "" }, { emitEvent: false });
  }

  // Patient details are only ever filled from the selected profile, never typed.
  private lockPatientFields(): void {
    this.patientDetailFields.forEach((name) =>
      this.bookingForm.get(name)?.disable({ emitEvent: false })
    );
  }

  private readonly permanentAddressFields = [
    "permanentAddress",
    "permanentState",
    "permanentCity",
    "permanentPinCode",
  ];

  private setPermanentAddressLocked(locked: boolean): void {
    this.permanentAddressFields.forEach((name) => {
      const control = this.bookingForm.get(name);
      if (locked) control?.disable({ emitEvent: false });
      else control?.enable({ emitEvent: false });
    });
  }

  private toIsoDate(value: unknown): string {
    if (!value) return "";
    const s = String(value).trim();

    // ISO: 2005-01-20 or 2005-01-20T00:00:00
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);

    // API format: MM/dd/yyyy [HH:mm:ss]
    const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) {
      const [, mm, dd, yyyy] = m;
      return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
    }

    return "";
  }
  // =====================================================
  // DESTROY
  // =====================================================

  ngOnDestroy(): void {
    this.stopOtpTimer();

    this.destroy$.next();
    this.destroy$.complete();
  }
}
