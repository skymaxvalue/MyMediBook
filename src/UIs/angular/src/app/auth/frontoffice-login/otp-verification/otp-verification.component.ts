import { AuthFacade } from "./../../../Store/Auth/auth.facade";
import { OtpPasswordsFacade } from "./../../../Store/Otp-passwords/otp-passwords.facade";

import {
  Component,
  OnDestroy,
  OnInit,
  ViewChildren,
  QueryList,
  ElementRef,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
} from "@angular/core";

import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Router, ActivatedRoute } from "@angular/router";
import { Store } from "@ngrx/store";

import { firstValueFrom } from "rxjs";
import { filter, skip, take } from "rxjs/operators";

import { AppState } from "src/app/Store/app.state";

import { selectRegisteredPatientByReceptionist } from "src/app/Store/Auth/auth.selectors";
import { Actions, ofType } from "@ngrx/effects";
import { AppointmentFacade } from "src/app/Store/Appointments/appointment.facade";
import {
  ClearSlotId,
  createAppointmentByReceptionistFailure,
  createAppointmentByReceptionistSuccess,
} from "src/app/Store/Appointments/appointment.actions";
import {
  requestOtpFailure,
  requestOtpSuccess,
  verifyOtpFailure,
  verifyOtpSuccess,
} from "src/app/Store/Otp-passwords/otp-passwords.actions";
import { OtpPurpose } from "src/app/core/Models/common/otp.model";
import { ReceptionistAppointmentRequestModel } from "src/app/core/Models/appointment/appointment.model";

type OTPFlow = "login" | "registration" | "appointment" | "booking" | "reset-password" | "";

@Component({
  selector: "app-otp-verification",
  imports: [CommonModule, FormsModule],
  templateUrl: "./otp-verification.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./otp-verification.component.css",
})
export class OtpVerificationComponent implements OnInit, OnDestroy {
  flow: OTPFlow = "";

  registrationData: any = null;
  appointmentData: any = null;

  emailId = "";

  isLoading = false;
  errorMessage = "";

  time = 300;
  timerText = "05:00";
  isExpired = false;

  private countdown: ReturnType<typeof setInterval> | null = null;

  currentUrl = "";

  @ViewChildren("otpInput")
  otpInputs!: QueryList<ElementRef<HTMLInputElement>>;

  otp: string[] = ["", "", "", ""];
  otpArray = [1, 2, 3, 4];

  pendingUser: any = null;

  resetPasswordToken: any;

  isLoginFlow = false;
  isBookAppointmentFlow = false;

  // Receptionist booking: the OTP was sent to the account holder; verify it, then create the appointment
  bookingRequest: ReceptionistAppointmentRequestModel | null = null;
  otpSentMessage = "";

  constructor(
    private router: Router,
    private store: Store<AppState>,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
    private otpPasswordsFacade: OtpPasswordsFacade,
    private authFacade: AuthFacade,
    private actions$: Actions,
    private appointmentFacade: AppointmentFacade
  ) {
    this.currentUrl = this.router.url;
    console.log("Current URL:", this.currentUrl);
  }

  // ==========================================
  // INITIALIZATION
  // ==========================================

  ngOnInit(): void {
    console.log("history.state:", history.state);

    const state = history.state;

    // RECEPTIONIST BOOKING FLOW (from the booking page, after the OTP was sent)
    if (state.flow === "receptionist-booking") {
      this.flow = "booking";
      this.bookingRequest = state.bookingRequest ?? null;
      this.otpSentMessage = state.otpMessage ?? "";

      if (!this.bookingRequest?.profileId) {
        this.router.navigate(["/front-office/patient-booking-info"]);
        return;
      }

      this.startTimer();
      return;
    }

    // LOGIN FLOW
    if (state.flow === "login" || state.isLoginFollow) {
      this.flow = "login";
      this.isLoginFlow = true;

      this.emailId = state.emailId || "";

      console.log("Login OTP Flow:", this.emailId);
    }

    // PATIENT REGISTRATION FLOW
    else if (state.isRegisterPatient) {
      this.flow = "registration";

      this.registrationData = state.registrationData;

      this.emailId = this.registrationData?.contactInformation?.email || "";

      console.log("Patient Registration OTP Flow");
      console.log("Email:", this.emailId);
      console.log("Registration Data:", this.registrationData);
    }

    // APPOINTMENT FLOW
    else if (state.isBookAppointment || state.flow === "appointment") {
      this.flow = "appointment";
      this.isBookAppointmentFlow = true;

      this.appointmentData = state.appointmentData || null;

      // Existing appointment flow sends registrationData
      this.registrationData = state.registrationData || null;

      this.emailId =
        this.registrationData?.contactInformation?.email || this.appointmentData?.email || "";
      if (!this.registrationData) {
        this.router.navigate(["/front-office/patient-registration"]);
        return;
      }
      if (state.skipOtp) {
        this.registerPatient();
        return;
      }

      console.log("Appointment OTP Flow:", this.emailId);
    }

    // RESET PASSWORD FLOW
    else {
      this.flow = "reset-password";
      this.emailId = state.emailId || "";

      console.log("Reset Password OTP Flow:", this.emailId);
    }

    if (!this.emailId) {
      console.warn("Email ID is missing in OTP navigation state.");
    }

    this.startTimer();
  }

  // ==========================================
  // OTP INPUT HANDLING
  // ==========================================

  moveNext(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;

    if (input.value.length === 1 && index < this.otpInputs.length - 1) {
      this.otpInputs.toArray()[index + 1].nativeElement.focus();
    }
  }

  movePrevious(event: KeyboardEvent, index: number): void {
    const input = event.target as HTMLInputElement;

    if (event.key === "Backspace" && input.value === "" && index > 0) {
      this.otpInputs.toArray()[index - 1].nativeElement.focus();
    }
  }

  onOtpInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;

    const value = input.value.replace(/\D/g, "");

    this.otp[index] = value.slice(0, 1);

    input.value = this.otp[index];

    if (this.otp[index] && index < this.otp.length - 1) {
      setTimeout(() => {
        this.otpInputs.toArray()[index + 1]?.nativeElement.focus();
      });
    }
  }

  onKeyDown(event: KeyboardEvent, index: number): void {
    if (event.key === "Backspace" && !this.otp[index] && index > 0) {
      event.preventDefault();

      setTimeout(() => {
        this.otpInputs.toArray()[index - 1]?.nativeElement.focus();
      });
    }
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();

    const pastedData = event.clipboardData?.getData("text").replace(/\D/g, "") || "";

    if (!pastedData) {
      return;
    }

    this.otp = ["", "", "", ""];

    pastedData
      .slice(0, 4)
      .split("")
      .forEach((digit, index) => {
        this.otp[index] = digit;
      });

    setTimeout(() => {
      const lastIndex = Math.min(pastedData.length, 4) - 1;

      if (lastIndex >= 0) {
        this.otpInputs.toArray()[lastIndex]?.nativeElement.focus();
      }
    });
  }

  // ==========================================
  // TIMER
  // ==========================================

  startTimer(): void {
    this.clearTimer();

    this.time = 300;
    this.isExpired = false;

    this.updateTimerText();

    this.countdown = setInterval(() => {
      this.time--;

      this.updateTimerText();

      if (this.time <= 0) {
        this.clearTimer();

        this.isExpired = true;
        this.timerText = "Expired";
      }

      this.cdr.detectChanges();
    }, 1000);
  }

  updateTimerText(): void {
    const minutes = Math.floor(this.time / 60);
    const seconds = this.time % 60;

    this.timerText = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  clearTimer(): void {
    if (this.countdown) {
      clearInterval(this.countdown);
      this.countdown = null;
    }
  }

  private get usesRegisterOtp(): boolean {
    return this.flow === "registration" || this.flow === "appointment";
  }

  resendOtp(): void {
    if (this.flow === "booking") {
      this.resendBookingOtp();
      return;
    }

    if (!this.isExpired || !this.emailId) return;

    this.errorMessage = "";
    this.otp = ["", "", "", ""];

    if (this.usesRegisterOtp) {
      this.otpPasswordsFacade.requestRegisterOtp(this.emailId);
    } else {
      this.otpPasswordsFacade.requestLoginOtp(this.emailId);
    }
    this.startTimer();
  }

  private async verifyWithBackend(code: string): Promise<void> {
    const register = this.usesRegisterOtp;
    const f = this.otpPasswordsFacade;
    const stream$ = register ? f.register$ : f.login$;

    register ? f.resetRegister() : f.resetLogin();

    const result = firstValueFrom(
      stream$.pipe(
        filter((s) => s.verified || !!s.error),
        take(1)
      )
    );

    register ? f.verifyRegisterOtp(this.emailId, code) : f.verifyLoginOtp(this.emailId, code);

    const s = await result;
    if (s.error) throw new Error(s.error);
  }

  async verifyOtp(): Promise<void> {
    this.errorMessage = "";
    const enteredOtp = this.otp.join("");

    if (this.isExpired) {
      this.errorMessage = "OTP has expired. Please resend OTP.";
      return;
    }
    if (this.flow === "booking") {
      if (enteredOtp.length !== 4) {
        this.errorMessage = "Please enter the complete OTP.";
        return;
      }
      await this.verifyAndBook(enteredOtp);
      return;
    }
    if (!this.emailId) {
      this.errorMessage = "Email ID is missing. Please try again.";
      return;
    }
    if (enteredOtp.length !== 4) {
      this.errorMessage = "Please enter the complete OTP.";
      return;
    }
    if (this.isLoading) return;

    this.isLoading = true;
    try {
      await this.verifyWithBackend(enteredOtp);

      if (this.flow === "login") {
        this.clearTimer();
        await this.router.navigate(["/front-office/dashboard"]);
        window.history.replaceState(null, "", window.location.pathname);
      } else if (
        (this.flow === "registration" || this.flow === "appointment") &&
        this.registrationData
      ) {
        await this.registerPatient();
      } else {
        this.clearTimer();
        await this.router.navigate(["/front-office/reset-password"]);
      }
    } catch (error: any) {
      this.errorMessage = error?.message || "Invalid OTP or verification failed. Please try again.";
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
  // ==========================================
  // RECEPTIONIST BOOKING
  // ==========================================

  /** Auth/VerifyOtp (purpose Appointment, referenceId = profile id), then CreateAppointmentByReceptionist. */
  private async verifyAndBook(code: string): Promise<void> {
    if (this.isLoading || !this.bookingRequest) return;

    this.isLoading = true;
    this.errorMessage = "";
    try {
      const profileId = this.bookingRequest.profileId;

      const verified = firstValueFrom(
        this.actions$.pipe(
          ofType(verifyOtpSuccess, verifyOtpFailure),
          filter((action) => action.purpose === OtpPurpose.Appointment),
          take(1)
        )
      );
      this.otpPasswordsFacade.verifyOtp("", code, OtpPurpose.Appointment, profileId);
      const verifyResult = await verified;
      if (verifyResult.type === verifyOtpFailure.type) {
        throw new Error((verifyResult as ReturnType<typeof verifyOtpFailure>).error);
      }

      // Verified: now book (the API uses up this verification)
      const booked = firstValueFrom(
        this.actions$.pipe(
          ofType(createAppointmentByReceptionistSuccess, createAppointmentByReceptionistFailure),
          take(1)
        )
      );
      this.appointmentFacade.createAppointmentByReceptionist(this.bookingRequest);
      const bookResult = await booked;
      if (bookResult.type === createAppointmentByReceptionistFailure.type) {
        throw new Error((bookResult as ReturnType<typeof createAppointmentByReceptionistFailure>).error);
      }

      this.clearTimer();
      this.store.dispatch(ClearSlotId());
      await this.router.navigate(["/front-office/appointment-success"], {
        state: {
          successData: {
            h1: "Appointment Booked Successfully!",
            span: "The appointment has been verified with the OTP and scheduled for the patient.",
            p: "A confirmation email will be sent to the patient shortly.",
            buttonText: "Go to Dashboard",
            route: "/front-office/dashboard",
          },
        },
      });
    } catch (error: any) {
      this.errorMessage = error?.message || "Verification failed. Please try again.";
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  private resendBookingOtp(): void {
    if (!this.bookingRequest || this.isLoading) return;

    this.errorMessage = "";
    this.otp = ["", "", "", ""];

    firstValueFrom(
      this.actions$.pipe(
        ofType(requestOtpSuccess, requestOtpFailure),
        filter((action) => action.purpose === OtpPurpose.Appointment),
        take(1)
      )
    ).then((action) => {
      if (action.type === requestOtpSuccess.type) {
        this.otpSentMessage =
          (action as ReturnType<typeof requestOtpSuccess>).response?.responseMessage || this.otpSentMessage;
        this.startTimer();
      } else {
        this.errorMessage = (action as ReturnType<typeof requestOtpFailure>).error;
      }
      this.cdr.detectChanges();
    });

    this.otpPasswordsFacade.requestOtp("", OtpPurpose.Appointment, this.bookingRequest.profileId);
  }

  // ==========================================
  // REGISTER PATIENT API
  // ==========================================

  private async registerPatient(): Promise<void> {
    const formData = this.registrationData;

    const presentAddress = formData.contactInformation.presentAddress;

    const permanentAddress = formData.contactInformation.permanentAddress;

    const hasInsurance = formData.personalDetails.insuranceChoice === "yes";

    const paymentDetails = formData.paymentDetails || {};

    const payload: any = {
      firstName: formData.personalDetails.firstName,

      middleName: "",

      lastName: formData.personalDetails.lastName,

      dateOfBirth: formData.personalDetails.dateOfBirth,

      phoneCountryCode: formData.contactInformation.phoneCode,

      phoneNumber: formData.contactInformation.phone,

      email: formData.contactInformation.email,

      gender: formData.personalDetails.gender,

      // PRESENT ADDRESS

      addressLine1: presentAddress.address,

      cityId: Number(presentAddress.cityId),

      zipCode: presentAddress.pinCode,

      stateId: Number(presentAddress.stateId),

      countryId: Number(presentAddress.countryId),

      // BILLING / PERMANENT ADDRESS

      addressLine2: permanentAddress.address,
      billingAddress: permanentAddress.address,

      billingCityId: Number(permanentAddress.cityId),

      billingZipCode: permanentAddress.pinCode,

      billingStateId: Number(permanentAddress.stateId),

      billingCountryId: Number(permanentAddress.countryId),

      // INSURANCE

      insurance: hasInsurance ? 1 : 0,

      insuranceData: hasInsurance
        ? {
            provider: formData.insuranceDetails.provider,

            policy: formData.insuranceDetails.policy,

            groupId: formData.insuranceDetails.groupId,

            holderName: formData.insuranceDetails.holderName,

            address: formData.insuranceDetails.insuranceAddress,
          }
        : null,

      // PAYMENT
      // Insurance = Yes: Payment is not required.
      // Insurance = No: Use the payment details entered in the payment modal.

      paymentData: !hasInsurance
        ? {
            paymentType: paymentDetails.paymentType || null,

            cardHolder: paymentDetails.cardHolder || null,

            cardNumber: paymentDetails.cardNumber || null,

            expiry: paymentDetails.expiry || null,
          }
        : null,

      isActive: true,

      createdBy: "Front Office",

      createdDate: new Date().toISOString(),

      updatedBy: "Front Office",

      updatedDate: new Date().toISOString(),
    };

    console.log("Patient Registration API Payload:", payload);

    // Subscribe before dispatch to receive the new registration response.
    const registrationPromise = firstValueFrom(
      this.store.select(selectRegisteredPatientByReceptionist).pipe(
        skip(1),
        filter((res: any) => !!res),
        take(1)
      )
    );

    this.authFacade.registerPatientAccountByReceptionist(payload);

    const registrationResponse: any = await registrationPromise;

    console.log("Patient Registration Response:", registrationResponse);

    this.clearTimer();

    await this.router.navigate(["/front-office/appointment-success"], {
      state: {
        successData: {
          h1: "Patient Registered Successfully!",

          span: "The patient has been registered successfully.",

          p: "You can now view their details and manage their appointments.",

          buttonText: "Go to Dashboard",

          route: "/front-office/dashboard",
        },
      },
    });
  }

  // ==========================================
  // CANCEL
  // ==========================================

  cancel(): void {
    this.clearTimer();

    if (this.flow === "login") {
      this.router.navigate(["/front-office/login"]);
      return;
    }

    if (this.flow === "registration") {
      this.router.navigate(["/front-office/patient-registration"], {
        state: {
          registrationData: this.registrationData,
          restoreRegistration: true,
        },
      });
      return;
    }

    if (this.flow === "appointment") {
      this.router.navigate(["/front-office/booking-patient-information"]);
      return;
    }

    if (this.flow === "booking") {
      this.router.navigate(["/front-office/patient-booking-info"]);
      return;
    }

    this.router.navigate(["/front-office/login"]);
  }

  // ==========================================
  // DESTROY
  // ==========================================

  ngOnDestroy(): void {
    this.clearTimer();
  }
}
