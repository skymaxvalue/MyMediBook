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
  createAppointment,
  createAppointmentSuccess,
  createAppointmentFailure,
} from "src/app/Store/Appointments/appointment.actions";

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

  // OTP state
  appointmentOtpModal = false;
  appointmentOtp = "";
  appointmentOtpError = "";
  appointmentOtpTimeRemaining = 60;
  private appointmentOtpTimer?: ReturnType<typeof setInterval>;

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
    this.InitialApiCall();
    this.loadPatients();
    this.setupFormSubscriptions();
    this.setupPatientSearchSubscriptions();
    this.setupAppointmentResultSubscription();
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
      holderName: ["", Validators.required],
      address: ["", Validators.required],
    });

    this.paymentForm = this.fb.group({
      paymentType: ["", Validators.required],
      cardHolder: ["", Validators.required],
      cardNumber: ["", [Validators.required, Validators.pattern(/^[0-9]{12,19}$/)]],
      expiry: ["", Validators.required],
      cvv: ["", [Validators.required, Validators.pattern(/^[0-9]{3,4}$/)]],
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

    this.masterFacade.statusKeyList$.pipe(takeUntil(this.destroy$)).subscribe((res: any) => {
      console.log("Appointment Status:", res);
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
    this.unlockPatientFields(); // in case a previous profile locked them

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

    if (this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      return;
    }

    const otpMethod = this.bookingForm.get("otp")?.value;
    const email = this.bookingForm.get("email")?.value;

    if (otpMethod === "email") {
      this.bookAppointment();
      return;
    }

    if (otpMethod === "mobile") {
      this.bookingErrorMessage =
        "Mobile OTP verification is not available yet. Please select Email Address or None.";
      return;
    }

    if (!email) {
      this.bookingErrorMessage = "Please enter a valid email address.";
      return;
    }

    this.otpPasswordsFacade.resetRegister();

    this.appointmentFacade.createAppointment(this.bookingForm.value);

    this.otpPasswordsFacade.register$
      .pipe(
        filter((state: any) => !state.requesting && (state.otpSent || !!state.error)),
        take(1),
        takeUntil(this.destroy$)
      )
      .subscribe((state: any) => {
        if (state.error) {
          this.bookingErrorMessage = state.error;
          return;
        }

        if (state.otpSent) {
          this.router.navigate(["/front-office/otp-verification-for-appointment"], {
            state: {
              appointmentData: this.bookingForm.value,
              doctor: this.doctor,
              selectedDate: this.selectedDate,
              selectedSlot: this.selectedSlot,
              isBookAppointment: true,
              otpMethod: "email",
            },
          });
        }
      });

    this.otpPasswordsFacade.requestRegisterOtp(email);
  }

  bookAppointment(): void {
    this.bookingErrorMessage = "";
    this.bookingSuccess = false;
    this.bookingFailed = false;

    const payload = {
      profileId: this.bookingForm.get("profileId")?.value ?? 0,
      associateId: this.doctor?.associateId ?? 0,
      slotId: this.selectedSlot?.slotId ?? 0,

      firstName: this.bookingForm.get("firstName")?.value,
      lastName: this.bookingForm.get("lastName")?.value,

      age: Number(this.bookingForm.get("age")?.value ?? 0),
      ageTypeId: Number(this.bookingForm.get("ageTypeId")?.value ?? 0),

      dateOfBirth: this.bookingForm.get("dateOfBirth")?.value,

      email: this.bookingForm.get("email")?.value,
      gender: this.bookingForm.get("gender")?.value,
      phone: this.bookingForm.get("phone")?.value,

      relationTypeId: Number(this.bookingForm.get("relationTypeId")?.value ?? 0),

      visitPurposeId: Number(this.bookingForm.get("visitPurpose")?.value ?? 0),

      visitTypeId: Number(this.bookingForm.get("visitType")?.value ?? 0),

      otpMethod: this.bookingForm.get("otp")?.value,

      insuranceData: {
        provider: this.insuranceForm.get("provider")?.value ?? "",
        policy: this.insuranceForm.get("policy")?.value ?? "",
        groupId: this.insuranceForm.get("groupId")?.value ?? "",
        holderName: this.insuranceForm.get("holderName")?.value ?? "",
        address: this.insuranceForm.get("address")?.value ?? "",
      },

      paymentData: {
        paymentType: this.paymentForm.get("paymentType")?.value ?? "",
        cardHolder: this.paymentForm.get("cardHolder")?.value ?? "",
        cardNumber: this.paymentForm.get("cardNumber")?.value ?? "",
        expiry: this.paymentForm.get("expiry")?.value ?? "",
      },

      insurance: this.bookingForm.get("insurance")?.value === "yes",

      createdBy: this.user?.refId?.toString() ?? "current-user",
      associateRole: "Doctor",
    };

    console.log("BOOK APPOINTMENT PAYLOAD:", payload);

    this.appointmentFacade.createAppointment(payload);
  }

  private setupAppointmentResultSubscription(): void {
    this.actions$
      .pipe(ofType(createAppointmentSuccess, createAppointmentFailure), takeUntil(this.destroy$))
      .subscribe((action: any) => {
        if (action.type === createAppointmentSuccess.type) {
          this.bookingSuccess = true;
          this.bookingFailed = false;
          this.bookingErrorMessage = "";
        } else {
          this.bookingSuccess = false;
          this.bookingFailed = true;
          this.bookingErrorMessage =
            action.error || "Appointment booking failed. Please try again.";
        }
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
      });

    this.bookingForm
      .get("insurance")
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((value) => {
        this.insuranceChoice = value;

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
  }

  confirmInsurance(): void {
    if (this.insuranceForm.invalid) {
      this.insuranceForm.markAllAsTouched();
      return;
    }

    this.insuranceModal = false;
  }

  // =====================================================
  // PAYMENT
  // =====================================================

  openPaymentModal(): void {
    this.paymentModal = true;
  }

  closePaymentModal(): void {
    this.paymentModal = false;
  }

  confirmPayment(): void {
    if (this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      return;
    }

    this.paymentModal = false;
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
    this.unlockPatientFields();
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

  private lockPatientFields(): void {
    const isFilled = (v: unknown) => v !== "" && v !== null && v !== undefined;
    const hasAge = isFilled(this.bookingForm.get("age")?.value);

    this.patientDetailFields.forEach((name) => {
      const control = this.bookingForm.get(name);
      if (!control) return;

      const shouldLock = name === "ageType" ? hasAge : isFilled(control.value);
      if (shouldLock) control.disable({ emitEvent: false });
    });
  }

  private unlockPatientFields(): void {
    this.patientDetailFields.forEach((name) =>
      this.bookingForm.get(name)?.enable({ emitEvent: false })
    );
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

    if (this.appointmentOtpTimer) {
      clearInterval(this.appointmentOtpTimer);
      this.appointmentOtpTimer = undefined;
    }

    this.destroy$.next();
    this.destroy$.complete();
  }
}
