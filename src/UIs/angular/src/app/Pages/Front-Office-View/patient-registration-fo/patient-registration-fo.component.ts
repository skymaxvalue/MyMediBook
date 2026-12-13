import { OtpPasswordsFacade } from "./../../../Store/Otp-passwords/otp-passwords.facade";
import { CommonFacade } from "./../../../Store/Common/common.facade";
import { CommonModule } from "@angular/common";
import {
  Component,
  OnInit,
  AfterViewInit,
  ChangeDetectionStrategy,
  inject,
  DestroyRef,
  ChangeDetectorRef,
  ElementRef,
  ViewChild,
} from "@angular/core";
import intlTelInput, { Iti } from "intl-tel-input";
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router, RouterModule } from "@angular/router";
import { Store } from "@ngrx/store";
import { Actions, ofType } from "@ngrx/effects";
import { AppState } from "src/app/Store/app.state";
import * as AuthActions from "src/app/Store/Auth/auth.actions";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { take } from "rxjs/operators";
import {
  IPatientAccountSearchRequestModel,
  IPatientAccountSearchResponseModel,
} from "../../../core/Models/common/search-patient.model";
import { LoadStatus } from "../../../utils/enum/load-status.enum";
import { MasterFacade } from "../../../Store/Master/master.facade";
import { IRelationTypeModel } from "../../../core/Models/master/relation-type.model";
import { IRegisterPatientProfileRequest } from "../../../core/Models/patient/register-patient-receptionist.model";
import { AuthFacade } from "../../../Store/Auth/auth.facade";

/** The person who manages the patient's account & billing when it is not the patient. */
interface ResponsibleParty {
  patientAccountId: number;
  fullName: string;
  dateOfBirth: string;
  mobile: string;
}

@Component({
  selector: "app-patient-registration-fo",
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: "./patient-registration-fo.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./patient-registration-fo.component.css",
})
export class PatientRegistrationFOComponent implements OnInit, AfterViewInit {
  @ViewChild("phoneInput") phoneInputRef?: ElementRef<HTMLInputElement>;
  private phoneIti: Iti | null = null;

  registrationForm!: FormGroup;
  countries: any[] = [];
  states: any[] = [];
  cities: any[] = [];
  maxDateOfBirth: string = "";
  permanentStates: any[] = [];
  permanentCities: any[] = [];
  addressType: "present" | "permanent" = "present";

  showInsuranceModal = false;

  showPaymentModal = false;
  paymentError: string = "";
  paymentData: any = null;
  insuranceData: any;
  insuranceError: string = "";
  paymentType = ["Credit Card", "Debit Card"];

  // ----- Account & Billing / responsible party -----
  responsibleForm!: FormGroup;
  showAccountHolderModal = false;
  foundParty: ResponsibleParty | null = null;
  confirmedParty: ResponsibleParty | null = null;
  accountModalError = "";
  readonly LoadStatus = LoadStatus;
  searchResults: IPatientAccountSearchResponseModel[] = [];
  searchStatus: LoadStatus = LoadStatus.NotLoaded;
  searchAttempted = false;
  responsibleError = "";
  relationships: IRelationTypeModel[] = [];

  private destroyRef = inject(DestroyRef);
  private actions$ = inject(Actions);

  /** True while the create-patient-account request is in flight. */
  isSubmitting = false;
  submitError = "";

  constructor(
    private fb: FormBuilder,
    private store: Store<AppState>,
    private router: Router,
    private otpPasswordsFacade: OtpPasswordsFacade,
    private commonFacade: CommonFacade,
    private cdr: ChangeDetectorRef,
    private masterFacade: MasterFacade,
    private authFacade: AuthFacade
  ) {}

  // =========================
  // GETTERS / TEMPLATE HELPERS
  // =========================

  get accountHolder(): string {
    return this.registrationForm?.get("accountBilling.accountHolder")?.value ?? "";
  }

  /** True once we know who manages billing (patient, or a confirmed responsible party). */
  get accountResolved(): boolean {
    return (
      this.accountHolder === "self" || (this.accountHolder === "other" && !!this.confirmedParty)
    );
  }

  /** Touched + invalid check used by the template to show error text. */
  isInvalid(path: string): boolean {
    const control = this.registrationForm.get(path);
    return !!control && control.touched && control.invalid;
  }

  ngOnInit(): void {
    this.setMaxDateOfBirth();
    this.createForm();

    this.initialAPICalls();
    this.watchPatientSearch();
    this.restoreRegistrationData();
    this.masterFacade.loadRelationTypeList();
    this.masterFacade.getRelationsList$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((data) => {
        this.relationships = data;
        this.cdr.markForCheck();
      });
    this.store
      .select((state) => state.auth.getStates)
      .subscribe((response: any) => {
        if (!response) {
          return;
        }

        if (this.addressType === "present") {
          this.states = response;

          const presentAddress = this.registrationForm.get(
            "contactInformation.presentAddress"
          ) as FormGroup;

          presentAddress.get("stateId")?.enable();
        } else {
          this.permanentStates = response;

          const permanentAddress = this.registrationForm.get(
            "contactInformation.permanentAddress"
          ) as FormGroup;

          permanentAddress.get("stateId")?.enable();
        }
      });

    this.store
      .select((state) => state.auth.getCities)
      .subscribe((response: any) => {
        if (!response) {
          return;
        }

        if (this.addressType === "present") {
          this.cities = response;

          const presentAddress = this.registrationForm.get(
            "contactInformation.presentAddress"
          ) as FormGroup;

          presentAddress.get("cityId")?.enable();
        } else {
          this.permanentCities = response.data;

          const permanentAddress = this.registrationForm.get(
            "contactInformation.permanentAddress"
          ) as FormGroup;

          permanentAddress.get("cityId")?.enable();
        }
      });
    this.registrationForm
      .get("verification.otpMethod")
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((m) => {
        const email = this.registrationForm.get("contactInformation.email");
        email?.setValidators(
          m === "email" ? [Validators.required, Validators.email] : [Validators.email]
        );
        email?.updateValueAndValidity();
      });
  }

  createForm(): void {
    this.registrationForm = this.fb.group({
      // =========================
      // PERSONAL DETAILS
      // =========================

      personalDetails: this.fb.group({
        firstName: ["", Validators.required],

        lastName: ["", Validators.required],

        gender: ["", Validators.required],

        dateOfBirth: ["", Validators.required],

        age: [{ value: "", disabled: true }, Validators.required],

        ageUnit: [{ value: "Years", disabled: true }],
      }),

      // =========================
      // ACCOUNT & BILLING
      // =========================

      accountBilling: this.fb.group({
        // "self" = the patient, "other" = another person (responsible party)
        accountHolder: ["", Validators.required],

        relationship: [""],

        responsibleParty: [null],

        // Disabled until the account holder is resolved, so it doesn't block validity before then
        insuranceChoice: [{ value: "", disabled: true }, Validators.required],
      }),

      // =========================
      // CONTACT INFORMATION
      // =========================

      contactInformation: this.fb.group({
        phoneCode: ["", Validators.required],

        phone: ["", [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],

        email: ["", Validators.email],

        // PRESENT ADDRESS
        presentAddress: this.fb.group({
          address: ["", Validators.required],

          countryId: ["", Validators.required],

          stateId: [{ value: "", disabled: true }, Validators.required],

          cityId: [{ value: "", disabled: true }, Validators.required],

          pinCode: ["", [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
        }),

        // PERMANENT ADDRESS
        permanentAddress: this.fb.group({
          sameAsPresentAddress: [false],

          address: ["", Validators.required],

          countryId: ["", Validators.required],

          stateId: [{ value: "", disabled: true }, Validators.required],

          cityId: [{ value: "", disabled: true }, Validators.required],

          pinCode: ["", [Validators.required, Validators.pattern(/^[0-9]{6}$/)]],
        }),
      }),

      // =========================
      // VERIFICATION
      // =========================

      verification: this.fb.group({
        otpMethod: ["", Validators.required],
      }),

      // =========================
      // INSURANCE DETAILS
      // =========================

      insuranceDetails: this.fb.group({
        provider: ["", Validators.required],

        policy: ["", Validators.required],

        groupId: [""],

        holderName: ["", Validators.required],

        insuranceAddress: ["", Validators.required],
      }),

      // =========================
      // PAYMENT DETAILS
      // =========================

      paymentDetails: this.fb.group({
        paymentType: [""],

        cardHolder: [""],

        cardNumber: ["", [Validators.pattern(/^(\d{4} ){3}\d{4}$/)]],

        expiry: ["", [Validators.pattern(/^(0[1-9]|1[0-2]) \/ \d{2}$/)]],
      }),
    });

    // Responsible-party modal (kept outside registrationForm so it isn't submitted)
    this.responsibleForm = this.fb.group({
      patientAccountId: [0],
      fullName: [""],
      dob: [""],
      mobile: [""],
      relationshipTypeId: [""],
    });
  }

  initialAPICalls(): void {
    console.log("Dispatching getCountries action");
    this.store.dispatch(AuthActions.getCountries());

    this.store
      .select((state) => state.auth.getCountries)
      .subscribe((response: any) => {
        if (!response) {
          return;
        }

        this.countries = response;
        this.syncPhoneCode();
      });
  }

  // =========================
  // MOBILE NUMBER (intl-tel-input flag picker)
  // =========================

  ngAfterViewInit(): void {
    const input = this.phoneInputRef?.nativeElement;
    if (!input) return;

    this.phoneIti = intlTelInput(input, {
      initialCountry: "in",
      separateDialCode: true,
      countryOrder: ["in", "us", "gb"],
      nationalMode: true,
      autoPlaceholder: "off",
    });

    const onCountryChange = () => this.syncPhoneCode();
    input.addEventListener("countrychange", onCountryChange);
    this.syncPhoneCode();

    this.destroyRef.onDestroy(() => {
      input.removeEventListener("countrychange", onCountryChange);
      this.phoneIti?.destroy();
      this.phoneIti = null;
    });
  }

  /**
   * Keeps the phoneCode form control in step with the flag picker. Uses the
   * API's phone code for the selected country when the country list has it,
   * so the saved value matches what the backend already stores.
   */
  private syncPhoneCode(): void {
    const selected = this.phoneIti?.getSelectedCountryData();
    if (!selected || !("iso2" in selected) || !selected.iso2) return;

    const fromApi = this.countries.find(
      (c) => String(c.countryCode ?? "").toLowerCase() === selected.iso2
    );
    const phoneCode = fromApi?.phoneCode ?? `+${selected.dialCode}`;
    this.registrationForm?.get("contactInformation.phoneCode")?.setValue(phoneCode);
  }

  // =========================
  // ACCOUNT HOLDER / RESPONSIBLE PARTY
  // =========================

  onAccountHolderChange(): void {
    // Any change of account holder invalidates earlier insurance / payment answers
    this.resetInsurancePaymentFlow();
    this.clearResponsibleParty();

    if (this.accountHolder === "self") {
      this.setInsuranceEnabled(true);
    } else if (this.accountHolder === "other") {
      this.setInsuranceEnabled(false);
      this.openAccountHolderModal();
    }
  }

  openAccountHolderModal(): void {
    this.accountModalError = "";
    this.foundParty = null; // confirmedParty is kept until replaced
    this.commonFacade.clear(); // don't show results left over from another page

    this.responsibleForm.reset({
      fullName: "",
      dob: "",
      mobile: "",
      relationshipTypeId: this.registrationForm.get("accountBilling.relationship")?.value ?? "",
    });
    this.searchAttempted = false;
    this.searchResults = [];
    this.responsibleError = "";

    this.showAccountHolderModal = true;
  }

  closeAccountHolderModal(): void {
    // Cancelled before a party was confirmed -> un-select "Another Person"
    if (!this.confirmedParty) {
      this.registrationForm.get("accountBilling.accountHolder")?.setValue("");
      this.registrationForm.get("accountBilling.accountHolder")?.markAsUntouched();
    }

    this.foundParty = null;
    this.commonFacade.clear();
    this.showAccountHolderModal = false;
    this.accountModalError = "";
  }

  // ----- responsible party search (results come from the shared patient search store) -----

  private watchPatientSearch(): void {
    this.commonFacade.searchPatientAccount$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((results) => {
        this.searchResults = results ?? [];
        this.autoSelectSingleResult();
        this.cdr.markForCheck();
      });

    this.commonFacade.patientSearchLoadingStatus$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((status: LoadStatus) => {
        this.searchStatus = status;
        this.autoSelectSingleResult();
        this.cdr.markForCheck();
      });
  }

  /** One match -> pre-select it (design shows it as "Responsible Party Found"). */
  private autoSelectSingleResult(): void {
    if (
      this.showAccountHolderModal &&
      this.searchAttempted &&
      this.searchStatus === LoadStatus.Loaded &&
      this.searchResults.length === 1 &&
      !this.foundParty
    ) {
      this.selectResponsibleParty(this.searchResults[0]);
    }
  }

  searchResponsibleParty(): void {
    const { fullName, dob, mobile } = this.responsibleForm.getRawValue();

    const hasMobile = /^[0-9]{10}$/.test((mobile ?? "").trim());
    const hasNameAndDob = !!(fullName ?? "").trim() && !!dob;

    this.foundParty = null;
    this.responsibleError = "";
    this.accountModalError = "";

    if (!hasMobile && !hasNameAndDob) {
      this.responsibleError =
        "Enter a 10 digit mobile number, or the patient's full name and date of birth.";
      return;
    }

    this.searchAttempted = true;

    // Mobile number takes precedence when both are filled
    const request: IPatientAccountSearchRequestModel = {
      name: hasMobile ? null : fullName.trim(),
      dob: hasMobile ? null : dob,
      mobileNo: hasMobile ? mobile.trim() : null,
    };

    this.commonFacade.searchPatientAccount(request);
  }

  resetResponsibleSearch(): void {
    this.responsibleForm.patchValue({ fullName: "", dob: "", mobile: "" });
    this.foundParty = null;
    this.searchAttempted = false;
    this.responsibleError = "";
    this.commonFacade.clear();
  }

  selectResponsibleParty(patient: IPatientAccountSearchResponseModel): void {
    this.foundParty = {
      patientAccountId: patient.patientId,
      fullName: `${patient.firstName ?? ""} ${patient.lastName ?? ""}`.trim(),
      dateOfBirth: patient.dateOfBirth ?? "",
      mobile: patient.phoneNumber ?? "",
    };
    this.accountModalError = "";
  }

  confirmResponsibleParty(): void {
    const party = this.foundParty ?? this.confirmedParty;
    const relationship = this.responsibleForm.get("relationshipTypeId")?.value;

    if (!party) {
      this.accountModalError = "Search and select a responsible party first.";
      return;
    }

    if (!relationship) {
      this.accountModalError = "Please select the relationship with the patient.";
      return;
    }

    this.confirmedParty = party;

    this.registrationForm.get("accountBilling")?.patchValue({
      relationship,
      responsibleParty: party,
    });

    this.setInsuranceEnabled(true);

    this.commonFacade.clear();
    this.foundParty = null;
    this.accountModalError = "";
    this.showAccountHolderModal = false;
  }

  private clearResponsibleParty(): void {
    this.confirmedParty = null;
    this.foundParty = null;
    this.accountModalError = "";

    this.registrationForm.get("accountBilling")?.patchValue({
      relationship: "",
      responsibleParty: null,
    });

    this.responsibleForm.reset({ fullName: "", dob: "", mobile: "", relationship: "" });
    this.searchAttempted = false;
    this.responsibleError = "";
  }

  private setInsuranceEnabled(enabled: boolean): void {
    const control = this.registrationForm.get("accountBilling.insuranceChoice");

    if (enabled) {
      control?.enable();
    } else {
      control?.setValue("");
      control?.markAsUntouched();
      control?.disable();
    }
  }

  private resetInsurancePaymentFlow(): void {
    this.showInsuranceModal = false;
    this.showPaymentModal = false;

    this.registrationForm.get("accountBilling.insuranceChoice")?.setValue("");
    this.registrationForm.get("insuranceDetails")?.reset();
    this.registrationForm.get("paymentDetails")?.reset();
    this.updatePaymentValidators(false);

    this.insuranceData = null;
    this.paymentData = null;
    this.insuranceError = "";
    this.paymentError = "";
  }

  /** Rebuild Account & Billing UI state after the form is patched from saved data. */
  private restoreAccountBilling(): void {
    const billing = this.registrationForm.get("accountBilling")?.getRawValue();

    if (!billing?.accountHolder) {
      return;
    }

    if (billing.accountHolder === "other") {
      if (!billing.responsibleParty) {
        return;
      }
      this.confirmedParty = billing.responsibleParty;
    }

    this.setInsuranceEnabled(true);
  }

  // =========================
  // ADDRESS (COUNTRY / STATE / CITY)
  // =========================

  onCountryChange(event: Event): void {
    const countryId = Number((event.target as HTMLSelectElement).value);

    const presentAddress = this.registrationForm.get(
      "contactInformation.presentAddress"
    ) as FormGroup;

    this.addressType = "present";

    // Reset State & City
    presentAddress.patchValue({
      stateId: "",
      cityId: "",
    });

    // Clear dropdown arrays
    this.states = [];
    this.cities = [];

    // Disable dependent dropdowns
    presentAddress.get("stateId")?.disable();
    presentAddress.get("cityId")?.disable();

    if (!countryId) {
      return;
    }

    // Get States API
    this.store.dispatch(
      AuthActions.getStates({
        countryId,
      })
    );
  }

  onPermanentCountryChange(event: Event): void {
    const countryId = Number((event.target as HTMLSelectElement).value);

    const permanentAddress = this.registrationForm.get(
      "contactInformation.permanentAddress"
    ) as FormGroup;

    permanentAddress.patchValue({
      stateId: "",
      cityId: "",
    });

    this.permanentStates = [];
    this.permanentCities = [];

    permanentAddress.get("stateId")?.disable();
    permanentAddress.get("cityId")?.disable();

    if (!countryId) {
      return;
    }

    this.addressType = "permanent";

    this.store.dispatch(
      AuthActions.getStates({
        countryId,
      })
    );
  }

  restoreRegistrationData(): void {
    const state = history.state;

    if (!state?.restoreRegistration || !state?.registrationData) {
      return;
    }

    const savedData = state.registrationData;

    this.registrationForm.patchValue(savedData);

    // Present Address
    const presentAddress = this.registrationForm.get(
      "contactInformation.presentAddress"
    ) as FormGroup;

    // Permanent Address
    const permanentAddress = this.registrationForm.get(
      "contactInformation.permanentAddress"
    ) as FormGroup;

    if (presentAddress.get("stateId")?.value) {
      presentAddress.get("stateId")?.enable();
    }

    if (presentAddress.get("cityId")?.value) {
      presentAddress.get("cityId")?.enable();
    }

    if (permanentAddress.get("stateId")?.value) {
      permanentAddress.get("stateId")?.enable();
    }

    if (permanentAddress.get("cityId")?.value) {
      permanentAddress.get("cityId")?.enable();
    }

    this.updateAgeFromDob();
    this.restoreAccountBilling();

    this.addressType = "present";
    history.replaceState({ ...state, restoreRegistration: false, registrationData: null }, "");
  }

  onStateChange(event: Event): void {
    const stateId = Number((event.target as HTMLSelectElement).value);

    const presentAddress = this.registrationForm.get(
      "contactInformation.presentAddress"
    ) as FormGroup;

    presentAddress.patchValue({
      cityId: "",
    });

    this.cities = [];

    presentAddress.get("cityId")?.disable();

    if (!stateId) {
      return;
    }

    this.addressType = "present";

    this.store.dispatch(
      AuthActions.getCities({
        stateId,
      })
    );
  }

  onPermanentStateChange(event: Event): void {
    const stateId = Number((event.target as HTMLSelectElement).value);

    const permanentAddress = this.registrationForm.get(
      "contactInformation.permanentAddress"
    ) as FormGroup;

    permanentAddress.patchValue({
      cityId: "",
    });

    this.permanentCities = [];

    permanentAddress.get("cityId")?.disable();

    if (!stateId) {
      return;
    }

    this.addressType = "permanent";

    this.store.dispatch(
      AuthActions.getCities({
        stateId,
      })
    );
  }

  logInvalidControls(formGroup: FormGroup, parentKey = ""): void {
    Object.keys(formGroup.controls).forEach((key) => {
      const control = formGroup.get(key);
      const controlName = parentKey ? `${parentKey}.${key}` : key;

      if (control instanceof FormGroup) {
        this.logInvalidControls(control, controlName);
      } else if (control?.invalid) {
        console.log("Invalid Field:", controlName);
        console.log("Errors:", control.errors);
        console.log("Value:", control.value);
      }
    });
  }

  updateAgeFromDob(): void {
    const dobValue = this.registrationForm.get("personalDetails.dateOfBirth")?.value;

    const ageControl = this.registrationForm.get("personalDetails.age");

    const ageUnitControl = this.registrationForm.get("personalDetails.ageUnit");

    if (!dobValue) {
      ageControl?.setValue("");
      ageUnitControl?.setValue("Years");
      return;
    }

    const dob = new Date(`${dobValue}T00:00:00`);
    const today = new Date();

    if (Number.isNaN(dob.getTime()) || dob > today) {
      ageControl?.setValue("");
      ageUnitControl?.setValue("Years");
      return;
    }

    let years = today.getFullYear() - dob.getFullYear();

    let months = today.getMonth() - dob.getMonth();

    const days = today.getDate() - dob.getDate();

    if (days < 0) {
      months--;
    }

    if (months < 0) {
      years--;
      months += 12;
    }

    // Less than one year
    if (years <= 0) {
      const totalMonths = Math.max(0, months);

      ageControl?.setValue(totalMonths);

      ageUnitControl?.setValue(totalMonths === 1 ? "Month" : "Months");

      return;
    }

    // One year or more
    ageControl?.setValue(years);

    ageUnitControl?.setValue(years === 1 ? "Year" : "Years");
  }

  // =========================
  // INSURANCE / PAYMENT
  // =========================

  onInsuranceChange(): void {
    const insuranceChoice = this.registrationForm.get("accountBilling.insuranceChoice")?.value;

    const insuranceGroup = this.registrationForm.get("insuranceDetails") as FormGroup;

    const requiredFields = ["provider", "policy", "holderName", "insuranceAddress"];

    this.showInsuranceModal = false;
    this.showPaymentModal = false;

    if (insuranceChoice === "yes") {
      this.updatePaymentValidators(false);

      requiredFields.forEach((field) => {
        insuranceGroup.get(field)?.setValidators([Validators.required]);
        insuranceGroup.get(field)?.updateValueAndValidity();
      });

      this.insuranceError = "";
      this.showInsuranceModal = true;
    } else if (insuranceChoice === "no") {
      requiredFields.forEach((field) => {
        insuranceGroup.get(field)?.clearValidators();
        insuranceGroup.get(field)?.updateValueAndValidity();
      });

      insuranceGroup.reset();

      this.insuranceError = "";

      this.updatePaymentValidators(true);

      this.showPaymentModal = true;
    }
  }

  updatePaymentValidators(isRequired: boolean): void {
    const paymentGroup = this.registrationForm.get("paymentDetails") as FormGroup;

    Object.keys(paymentGroup.controls).forEach((field) => {
      const control = paymentGroup.get(field);

      if (isRequired) {
        if (field === "cardNumber") {
          control?.setValidators([Validators.required, Validators.pattern(/^(\d{4} ){3}\d{4}$/)]);
        } else if (field === "expiry") {
          control?.setValidators([
            Validators.required,
            Validators.pattern(/^(0[1-9]|1[0-2]) \/ \d{2}$/),
          ]);
        } else {
          control?.setValidators([Validators.required]);
        }
      } else {
        control?.clearValidators();
        control?.setErrors(null);
      }

      control?.updateValueAndValidity();
    });
  }

  confirmInsurance(): void {
    const insuranceGroup = this.registrationForm.get("insuranceDetails") as FormGroup;

    if (insuranceGroup.invalid) {
      insuranceGroup.markAllAsTouched();
      this.insuranceError = "Please fill all required insurance details.";
      return;
    }

    this.insuranceError = "";
    this.showInsuranceModal = false;
  }

  closeInsuranceModal(): void {
    this.showInsuranceModal = false;

    this.registrationForm.get("accountBilling.insuranceChoice")?.setValue("");

    this.registrationForm.get("insuranceDetails")?.reset();

    this.insuranceData = null;

    this.insuranceError = "";
  }

  closePaymentModal(): void {
    this.showPaymentModal = false;

    this.registrationForm.get("accountBilling.insuranceChoice")?.setValue("");

    this.registrationForm.get("paymentDetails")?.reset();

    this.paymentData = null;

    this.paymentError = "";
  }

  // =========================
  // DOB LIMIT
  // =========================

  setMaxDateOfBirth(): void {
    // Today in local time (YYYY-MM-DD). The old "must be 18+" limit is removed so
    // minors can be registered with a responsible party handling billing.
    this.maxDateOfBirth = new Date().toLocaleDateString("en-CA");
  }

  confirmPayment(): void {
    const paymentGroup = this.registrationForm.get("paymentDetails") as FormGroup;

    if (paymentGroup.invalid) {
      paymentGroup.markAllAsTouched();
      this.paymentError = "Please fill all required payment details.";
      return;
    }

    this.paymentError = "";
    this.showPaymentModal = false;
  }

  // =========================
  // FORM SUBMIT
  // =========================

  submitRegistration(): void {
    if (this.isSubmitting) return;

    if (this.registrationForm.invalid) {
      this.logInvalidControls(this.registrationForm);
      this.registrationForm.markAllAsTouched();
      return;
    }

    const formData = this.registrationForm.getRawValue();

    const personal = formData.personalDetails;
    const billing = formData.accountBilling;
    const contact = formData.contactInformation;
    const insurance = billing.insuranceChoice === "yes";

    const payload: IRegisterPatientProfileRequest = {
      responsiblePatientId: Number(
        billing.patientAccountId ?? billing.responsibleParty?.patientAccountId
      ),
      relationTypeId: Number(billing.relationTypeId ?? billing.relationship),
      firstName: personal.firstName?.trim(),
      lastName: personal.lastName?.trim(),
      dateOfBirth: personal.dateOfBirth,
      gender: personal.gender || null,
      phoneCountryCode: contact.phoneCode,
      phoneNumber: contact.phone || null,
      email: contact.email?.trim() || null,
      addressLine1: contact.presentAddress.address,
      addressLine2: null,
      cityId: contact.presentAddress.cityId,
      zipCode: contact.presentAddress.pinCode,
      stateId: contact.presentAddress.stateId,
      countryId: contact.presentAddress.countryId,
      billingAddress: contact.permanentAddress.address,
      billingCityId: contact.permanentAddress.cityId,
      billingZipCode: contact.permanentAddress.pinCode,
      billingStateId: contact.permanentAddress.stateId,
      billingCountryId: contact.permanentAddress.countryId,
      insurance: insurance ? 1 : 0,
      insuranceData: {
        provider: insurance ? formData.insuranceDetails.provider : null,
        policy: insurance ? formData.insuranceDetails.policy : null,
        groupId: insurance ? formData.insuranceDetails.groupId || null : null,
        holderName: insurance ? formData.insuranceDetails.holderName : null,
        address: insurance ? formData.insuranceDetails.insuranceAddress : null,
      },
      paymentData: {
        paymentType: insurance ? null : formData.paymentDetails.paymentType,
        cardHolder: insurance ? null : formData.paymentDetails.cardHolder,
        cardNumber: insurance ? null : formData.paymentDetails.cardNumber,
      },
    };

    const method = formData.verification.otpMethod;
    const email = formData.contactInformation.email?.trim();
    // (removed console.log(getRawValue()): it prints the card number)

    if (method === "mobile") {
      // TODO: replace with a toast
      console.warn("Mobile OTP is not supported yet. Choose Email or None.");
      return;
    }

    if (method === "email" && !email) {
      this.registrationForm.get("contactInformation.email")?.markAsTouched();
      return;
    }

    this.createPatientAccount(payload);
  }

  /**
   * Calls the create-patient-account API (the global loader shows while it runs)
   * and goes to the dashboard once it succeeds; on failure the error is shown
   * above the form buttons and the form stays filled in.
   */
  private createPatientAccount(payload: IRegisterPatientProfileRequest): void {
    this.isSubmitting = true;
    this.submitError = "";

    this.actions$
      .pipe(
        ofType(
          AuthActions.registerPatientAccountByReceptionistSuccess,
          AuthActions.registerPatientAccountByReceptionistFailure
        ),
        take(1),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((action) => {
        this.isSubmitting = false;

        if (action.type === AuthActions.registerPatientAccountByReceptionistSuccess.type) {
          this.router.navigate(["/front-office/dashboard"]);
        } else {
          const error: any = (action as any).error;
          this.submitError =
            error?.error?.responseMessage ??
            error?.error?.statusMessage ??
            "Could not register the patient. Please try again.";
        }
        this.cdr.markForCheck();
      });

    this.authFacade.registerPatientAccountByReceptionist(payload);
    this.otpPasswordsFacade.resetRegister();
  }

  // =========================
  // CLEAR FORM
  // =========================

  clearForm(): void {
    this.registrationForm.reset();
    this.syncPhoneCode();

    this.states = [];
    this.cities = [];
    this.permanentStates = [];
    this.permanentCities = [];

    this.registrationForm.get("contactInformation.presentAddress.stateId")?.disable();

    this.registrationForm.get("contactInformation.presentAddress.cityId")?.disable();

    this.registrationForm.get("contactInformation.permanentAddress.stateId")?.disable();

    this.registrationForm.get("contactInformation.permanentAddress.cityId")?.disable();

    this.registrationForm.get("personalDetails.ageUnit")?.setValue("Years");

    this.registrationForm.get("personalDetails.age")?.setValue("");

    // Account & Billing back to its initial state
    this.clearResponsibleParty();
    this.setInsuranceEnabled(false);
    this.showAccountHolderModal = false;

    this.insuranceData = null;
    this.paymentData = null;

    this.insuranceError = "";
    this.paymentError = "";

    this.showInsuranceModal = false;
    this.showPaymentModal = false;

    this.addressType = "present";
  }

  onSameAsPresentAddressChange(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;

    const presentAddress = this.registrationForm.get(
      "contactInformation.presentAddress"
    ) as FormGroup;

    const permanentAddress = this.registrationForm.get(
      "contactInformation.permanentAddress"
    ) as FormGroup;

    if (checked) {
      const presentValue = presentAddress.getRawValue();

      permanentAddress.patchValue({
        address: presentValue.address,
        countryId: presentValue.countryId,
        stateId: presentValue.stateId,
        cityId: presentValue.cityId,
        pinCode: presentValue.pinCode,
      });

      // Enable controls if required
      permanentAddress.get("stateId")?.enable();
      permanentAddress.get("cityId")?.enable();

      // Copy dropdown lists also
      this.permanentStates = [...this.states];
      this.permanentCities = [...this.cities];
    } else {
      permanentAddress.patchValue({
        address: "",
        countryId: "",
        stateId: "",
        cityId: "",
        pinCode: "",
      });

      this.permanentStates = [];
      this.permanentCities = [];

      permanentAddress.get("stateId")?.disable();
      permanentAddress.get("cityId")?.disable();
    }
  }

  // =========================
  // INPUT HELPERS
  // =========================

  allowOnlyNumbers(event: KeyboardEvent): void {
    const allowedKeys = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"];

    if (allowedKeys.includes(event.key)) {
      return;
    }

    if (!/^[0-9]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  formatCardNumber(event: Event): void {
    const input = event.target as HTMLInputElement;

    let value = input.value.replace(/\D/g, "").slice(0, 16);

    value = value.replace(/(.{4})/g, "$1 ").trim();

    this.registrationForm.get("paymentDetails.cardNumber")?.setValue(value, { emitEvent: false });
  }

  formatExpiry(event: Event): void {
    const input = event.target as HTMLInputElement;

    let value = input.value.replace(/\D/g, "").slice(0, 4);

    if (value.length >= 3) {
      value = value.substring(0, 2) + " / " + value.substring(2);
    }

    this.registrationForm.get("paymentDetails.expiry")?.setValue(value, { emitEvent: false });
  }
}
