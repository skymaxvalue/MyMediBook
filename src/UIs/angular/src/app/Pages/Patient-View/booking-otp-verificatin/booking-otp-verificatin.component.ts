import { OtpPasswordsFacade } from "./../../../Store/Otp-passwords/otp-passwords.facade";
import {
  Component,
  ElementRef,
  QueryList,
  ViewChildren,
  AfterViewInit,
  OnDestroy,
  Output,
  EventEmitter,
  Input,
  ChangeDetectorRef,
  ChangeDetectionStrategy,
} from "@angular/core";
import { Store } from "@ngrx/store";
import { ToastService } from "src/app/shared/Components/Toaster/toast.service";
import { AppState } from "src/app/Store/app.state";
import { Actions, ofType } from "@ngrx/effects";
import { Subject } from "rxjs";
import { filter, take, takeUntil } from "rxjs/operators";
import {
  requestOtpFailure,
  requestOtpSuccess,
  verifyOtpFailure,
  verifyOtpSuccess,
} from "src/app/Store/Otp-passwords/otp-passwords.actions";
import { OtpPurpose } from "src/app/core/Models/common/otp.model";
@Component({
  selector: "app-booking-otp-verificatin",
  imports: [],
  templateUrl: "./booking-otp-verificatin.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ["./booking-otp-verificatin.component.css"],
})
export class BookingOTPVerificatinComponent implements OnDestroy {
  @Output() backToForm = new EventEmitter<void>();
  @Output() VerifyOTP = new EventEmitter<void>();
  @Input() otpDevice!: any;
  @Input() doctor: any;
  @Input() selectedDate: any;
  @Input() selectedSlot: any;
  @Input() bookingPatient: any;
  @ViewChildren("otpInput")
  otpInputs!: QueryList<ElementRef>;

  otp: string[] = ["", "", "", ""];

  time: number = 59;

  interval: any;

  verifying = false;
  resending = false;
  private destroy$ = new Subject<void>();

  constructor(
    private cdr: ChangeDetectorRef,
    private toast: ToastService,
    private store: Store<AppState>,
    private otpPasswordsFacade: OtpPasswordsFacade,
    private actions$: Actions
  ) {}

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.otpInputs.first.nativeElement.focus();
    }, 300);

    this.startTimer();
  }

  onInput(event: any, index: number) {
    let value = event.target.value.replace(/[^0-9]/g, "");

    this.otp[index] = value;

    if (value && index < this.otp.length - 1) {
      this.otpInputs.toArray()[index + 1].nativeElement.focus();
    }
  }

  onKeyDown(event: KeyboardEvent, index: number) {
    if (event.key === "Backspace" && !this.otp[index] && index > 0) {
      this.otpInputs.toArray()[index - 1].nativeElement.focus();
    }
  }

  get formattedTime(): string {
    const min = Math.floor(this.time / 60);

    let sec: string | number = this.time % 60;

    if (+sec < 10) {
      sec = "0" + sec;
    }

    return `0${min}:${sec}s`;
  }

  startTimer() {
    clearInterval(this.interval);

    this.interval = setInterval(() => {
      if (this.time > 0) {
        this.time--;
        this.cdr.detectChanges();
      } else {
        clearInterval(this.interval);
        this.toast.error("Error", "OTP Expired");
      }
    }, 1000);
  }

  /** Resend: asks the API for a new code (the old one stops working). Success/error toasts come from the HTTP interceptor. */
  resetTimer() {
    if (this.resending) return;
    this.resending = true;

    this.actions$
      .pipe(
        ofType(requestOtpSuccess, requestOtpFailure),
        filter((action) => action.purpose === OtpPurpose.Appointment),
        take(1),
        takeUntil(this.destroy$)
      )
      .subscribe((action) => {
        this.resending = false;
        if (action.type === requestOtpSuccess.type) {
          this.otp = ["", "", "", ""];
          this.time = 59;
          this.startTimer();
        }
        this.cdr.detectChanges();
      });

    this.otpPasswordsFacade.requestOtp(this.bookingPatient?.email, OtpPurpose.Appointment);
  }

  verifyOtp() {
    const finalOtp = this.otp.join("");

    if (finalOtp.length !== 4) {
      this.toast.error("Error", "Please enter complete OTP");

      return;
    }

    // const appointment = JSON.parse(
    //   localStorage.getItem('tempAppointment') || '{}'
    // );

    // const list = JSON.parse(
    //   localStorage.getItem('appointments') || '[]'
    // );

    // list.push(appointment);

    // localStorage.setItem(
    //   'appointments',
    //   JSON.stringify(list)
    // );

    // localStorage.removeItem('tempAppointment');

    // alert('Appointment Booked Successfully');
    if (this.verifying) return;
    this.verifying = true;

    // Same purpose as the request on the booking form (Auth/VerifyOtp, purpose Appointment)
    this.actions$
      .pipe(
        ofType(verifyOtpSuccess, verifyOtpFailure),
        filter((action) => action.purpose === OtpPurpose.Appointment),
        take(1),
        takeUntil(this.destroy$)
      )
      .subscribe((action) => {
        this.verifying = false;
        if (action.type === verifyOtpSuccess.type) {
          clearInterval(this.interval);
          this.VerifyOTP.emit(this.bookingPatient);
        }
        // On failure the HTTP interceptor already shows the reason
        this.cdr.detectChanges();
      });

    this.otpPasswordsFacade.verifyOtp(this.bookingPatient.email, finalOtp, OtpPurpose.Appointment);
  }

  cancelOtp() {
    localStorage.removeItem("tempAppointment");

    this.backToForm.emit();

    // OR route
    // this.router.navigate(['/failed']);
  }

  maskMobile(value: string) {
    if (this.otpDevice.otpDevice === "email") {
      if (!value) return "";

      const [name, domain] = value.split("@");

      const maskedName =
        name.charAt(0) + "*".repeat(name.length - 3) + name.charAt(name.length - 1);

      return maskedName + "@" + domain;
    }
    if (this.otpDevice.otpDevice === "mobile") {
      if (!value) return "";

      return value.slice(0, -4).replace(/./g, "*") + value.slice(-4);
    }
  }
  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    clearInterval(this.interval);
  }
}
