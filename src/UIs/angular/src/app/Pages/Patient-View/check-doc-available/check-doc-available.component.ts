import { CommonFacade } from "./../../../Store/Common/common.facade";
import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  ChangeDetectionStrategy,
  DestroyRef,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { BookAppoimentFormComponent } from "../book-appoiment-form/book-appoiment-form.component";
import { BookingOTPVerificatinComponent } from "../booking-otp-verificatin/booking-otp-verificatin.component";
import { BookingSuccessfullComponent } from "../booking-successfull/booking-successfull.component";
import { BookingFailedComponent } from "../booking-failed/booking-failed.component";
import { Store } from "@ngrx/store";
import { getTimeSloteByDoctorID } from "src/app/Store/Doctor/doctor.action";
import {
  selectCreateAppointmentRes,
  selectRescheduledAppointment,
} from "src/app/Store/Appointments/appointment.selectors";
import { ToastService } from "src/app/shared/Components/Toaster/toast.service";
import {
  createAppointment,
  getMyAppointments,
  rescheduleMyAppointment,
} from "src/app/Store/Appointments/appointment.actions";
import { BookingPatientInformationComponent } from "../../Front-Office-View/booking-patient-information/booking-patient-information.component";
import { DoctorFacade } from "../../../Store/Doctor/doctor.facade";
import { filter, skip, take } from "rxjs/operators";
import { Subscription, timeout } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { IDoctorTimeSlotModel } from "../../../core/Models/doctor/doctor-time-slots.model";
import { AppointmentFacade } from "../../../Store/Appointments/appointment.facade";

type BadgeClass = "green" | "red" | "beige";

interface ScheduleItem {
  date: Date;
  formattedDate: string;
  badgeClass: BadgeClass;
  text: string;
  isHighlighted: boolean;
}

/** How long to wait for an API result that never changes the store. */
const SLOTS_TIMEOUT_MS = 15_000;
const BOOKING_TIMEOUT_MS = 20_000;

/** A day shows "limited" when this share of its open slots (or 2 slots, whichever is more) is left. */
const LIMITED_RATIO = 0.25;

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

@Component({
  selector: "app-check-doc-available",
  imports: [
    CommonModule,
    FormsModule,
    BookAppoimentFormComponent,
    BookingOTPVerificatinComponent,
    BookingSuccessfullComponent,
    BookingFailedComponent,
    BookingPatientInformationComponent,
  ],
  templateUrl: "./check-doc-available.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./check-doc-available.component.css",
})
export class CheckDocAvailableComponent implements OnInit {
  @Input() doctor: any = {};
  @Input() updatesheduledpatient: any = null;
  @Output() backToSpecialities = new EventEmitter<void>();

  currentStartDate: Date = new Date();
  minDate: string = ""; // later of today and the doctor's fromDate
  maxDate: string = ""; // the doctor's toDate
  selectedDate: string = "";
  highlightDate = "";
  schedule: ScheduleItem[] = [];
  scheduleMessage = "";

  showBookingCunfermationOtp = false;
  showBookingSuccess = false;
  showBookingFaild = false;
  showAddbookingAppoinmentForm: boolean = false;
  isFrontOfficePageBookForm: boolean = false;
  isFrontOfficePage: boolean = false;
  isSubmitting = false;

  showSlotsModal = false;
  slotsLoading = false;
  selectedDateGlobal = "";
  selectedSlot: IDoctorTimeSlotModel | null = null;
  slots: IDoctorTimeSlotModel[] = [];
  bookingPatient: any = {};
  otpDevice: { otpDevice: string; value: string } = { otpDevice: "email", value: "" };

  /** Slots seen per day (yyyy-MM-dd). Lets the badges turn red / "Fully Booked" after a day is opened. */
  private slotCache = new Map<string, IDoctorTimeSlotModel[]>();
  private slotsSub?: Subscription;
  private bookingSub?: Subscription;

  constructor(
    private router: Router,
    private store: Store,
    private toast: ToastService,
    private doctorFacade: DoctorFacade,
    private destroyRef: DestroyRef,
    private commonFacade: CommonFacade,
    private appointmentFacade: AppointmentFacade
  ) {}

  ngOnInit(): void {
    // Router state wins; fall back to @Input values instead of overwriting them with undefined.
    const state: any = this.router.getCurrentNavigation()?.extras.state ?? history.state ?? {};
    this.doctor = state["doctor"] ?? this.doctor;
    this.updatesheduledpatient = state["appointment"] ?? this.updatesheduledpatient;
    // The state flag is lost on reload; the front-office route also counts
    const url = this.router.getCurrentNavigation()?.finalUrl?.toString() ?? this.router.url;
    this.isFrontOfficePage = !!state["isFrontOfficePage"] || url.startsWith("/front-office");

    if (!this.doctor?.associateId) {
      console.error("Doctor data not found");
      this.scheduleMessage = "Doctor details are missing. Please go back and select a doctor.";
      return;
    }

    const todayKey = this.formatInputDate(new Date());
    const fromKey = this.toInputDate(this.doctor.fromDate);
    this.maxDate = this.toInputDate(this.doctor.toDate);
    this.minDate = fromKey > todayKey ? fromKey : todayKey;

    // Doctors without a published schedule (e.g. interns) have null times/dates.
    if (
      !this.doctor.fromTime ||
      !this.doctor.toTime ||
      !this.maxDate ||
      !this.doctor.availableWeekDays?.length
    ) {
      this.scheduleMessage = "This doctor has no published schedule yet.";
      return;
    }
    if (this.maxDate < this.minDate) {
      this.scheduleMessage = "This doctor is no longer accepting appointments.";
      return;
    }

    if (this.updatesheduledpatient?.appointmentDate) {
      this.highlightDate = this.formatInputDate(
        new Date(this.updatesheduledpatient.appointmentDate)
      );
    }

    // Start the strip on the first day the doctor actually works.
    const first = this.firstWorkingDay(this.minDate);
    if (!first) {
      this.scheduleMessage = "No working days are available for this doctor.";
      return;
    }
    this.selectedDate = first;
    this.currentStartDate = this.parseInputDate(first);
    this.generateSchedule(this.currentStartDate);
  }

  // ------------------------------------------------------------------
  // Schedule rules (doctor list API: availableWeekDays, fromDate, toDate, fromTime, toTime)
  // ------------------------------------------------------------------

  private isWorkingDay(date: Date): boolean {
    const name = WEEKDAYS[date.getDay()].toLowerCase();
    return (this.doctor.availableWeekDays ?? []).some((d: string) => d?.toLowerCase() === name);
  }

  private firstWorkingDay(fromKey: string): string | null {
    let d = this.parseInputDate(fromKey);
    for (let i = 0; i < 400; i++) {
      const key = this.formatInputDate(d);
      if (key > this.maxDate) return null;
      if (this.isWorkingDay(d)) return key;
      d = this.addDays(d, 1);
    }
    return null;
  }

  generateSchedule(startDate: Date): void {
    const items: ScheduleItem[] = [];

    for (let i = 0; i < 7; i++) {
      const date = this.addDays(startDate, i);
      const key = this.formatInputDate(date);
      const { badgeClass, text } = this.getDayStatus(date, key);

      items.push({
        date,
        formattedDate: this.formatDate(date),
        badgeClass,
        text,
        isHighlighted: !!this.highlightDate && key === this.highlightDate,
      });
    }

    this.schedule = items;
  }

  private getDayStatus(date: Date, key: string): { badgeClass: BadgeClass; text: string } {
    const hours = `${this.formatTime(this.doctor.fromTime)} - ${this.formatTime(this.doctor.toTime)}`;

    // Outside the doctor's date range, or not one of their working weekdays.
    if (key < this.minDate || key > this.maxDate || !this.isWorkingDay(date)) {
      return { badgeClass: "beige", text: "Dr. Unavailable" };
    }

    // Slots not seen yet for this day: it's a working day, so assume open.
    const rows = this.slotCache.get(key);
    if (!rows) return { badgeClass: "green", text: hours };

    if (!rows.length) return { badgeClass: "beige", text: "No Slots" };

    const open = rows.filter((s) => s.isAvailable);
    if (!open.length) return { badgeClass: "beige", text: "Dr. Unavailable" };

    const free = open.filter((s) => !this.isSlotDisabled(s)).length;
    if (!free) return { badgeClass: "beige", text: "Fully Booked" };
    if (free <= Math.max(2, Math.ceil(open.length * LIMITED_RATIO))) {
      return { badgeClass: "red", text: hours };
    }
    return { badgeClass: "green", text: hours };
  }

  // ------------------------------------------------------------------
  // Week navigation
  // ------------------------------------------------------------------

  onDateChange(): void {
    if (!this.selectedDate) return;
    let day = this.selectedDate;
    if (day < this.minDate) day = this.minDate;
    if (this.maxDate && day > this.maxDate) day = this.maxDate;
    this.selectedDate = day;
    this.currentStartDate = this.parseInputDate(day);
    this.generateSchedule(this.currentStartDate);
  }

  canGoPrev(): boolean {
    return !this.scheduleMessage && this.formatInputDate(this.currentStartDate) > this.minDate;
  }

  canGoNext(): boolean {
    if (this.scheduleMessage) return false;
    return this.formatInputDate(this.addDays(this.currentStartDate, 7)) <= this.maxDate;
  }

  prevWeek(): void {
    if (!this.canGoPrev()) return;
    let prev = this.addDays(this.currentStartDate, -7);
    if (this.formatInputDate(prev) < this.minDate) prev = this.parseInputDate(this.minDate);
    this.goToWeek(prev);
  }

  nextWeek(): void {
    if (!this.canGoNext()) return;
    this.goToWeek(this.addDays(this.currentStartDate, 7));
  }

  private goToWeek(start: Date): void {
    this.currentStartDate = start;
    this.selectedDate = this.formatInputDate(start);
    this.generateSchedule(start);
  }

  // ------------------------------------------------------------------
  // Slots popup
  // ------------------------------------------------------------------

  openSlotsPopup(item: ScheduleItem): void {
    if (item.badgeClass === "beige") {
      return;
    }

    this.selectedDateGlobal = item.formattedDate;
    this.selectedSlot = null;
    this.slots = [];
    this.showSlotsModal = true;

    // Selected date
    const fromDate = new Date(item.date);
    fromDate.setHours(0, 0, 0, 0);

    // Fetch 7 days of slots
    const toDate = new Date(fromDate);
    toDate.setDate(toDate.getDate() + 6);
    toDate.setHours(23, 59, 59, 999);

    const payload = {
      associateId: this.doctor.associateId,
      fromDate: fromDate.toISOString(),
      toDate: toDate.toISOString(),
    };

    // Date selected by the user
    const selectedDateKey = this.formatInputDate(item.date);

    this.doctorFacade.selectDoctorTimeSlotList$
      .pipe(
        filter(
          (response): response is IDoctorTimeSlotModel[] =>
            Array.isArray(response) && response.length > 0
        ),
        take(1),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((response) => {
        console.log("Complete 7-day response:", response);

        // Display only slots belonging to the selected date
        this.slots = response.filter((slot) => this.getDateKey(slot.slotDate) === selectedDateKey);

        console.log("Selected date:", selectedDateKey);
        console.log("Filtered slots:", this.slots);

        if (this.slots.length === 0) {
          this.toast.info("Information", "No appointment slots available for this date.");
        }
      });

    this.store.dispatch(getTimeSloteByDoctorID({ payload }));
  }

  /** Booked, doctor-unavailable, or (for today) already in the past. */
  isSlotDisabled(slot: IDoctorTimeSlotModel): boolean {
    if (slot.isBooked || !slot.isAvailable) return true;

    const now = new Date();
    if (this.slotDayOf(slot) !== this.formatInputDate(now)) return false;
    return this.toMinutes(slot.startTime) <= now.getHours() * 60 + now.getMinutes();
  }

  selectSlot(slot: IDoctorTimeSlotModel): void {
    if (this.isSlotDisabled(slot)) return;
    this.selectedSlot = slot;
  }

  closeSlotsModal(): void {
    this.slotsSub?.unsubscribe();
    this.slotsLoading = false;
    this.showSlotsModal = false;
    this.selectedSlot = null;
  }

  // ------------------------------------------------------------------
  // Booking flow
  // ------------------------------------------------------------------

  goToBooking(): void {
    if (!this.selectedSlot) {
      this.toast.error("Error", "Please select a time slot");
      return;
    }
    this.appointmentFacade.setSelectedSlotId(this.selectedSlot.slotId);
    this.commonFacade.redirectToBookingInfoPage();
  }

  /**
   * Bound to the form's `backToAvailability` output.
   * With details -> continue to OTP. Without details (a plain "Back") -> return to the slots.
   */
  backToAvailability(otpDeviceDetails: any): void {
    this.showAddbookingAppoinmentForm = false;
    if (!otpDeviceDetails?.bookingPatient) return;

    this.otpDevice = otpDeviceDetails;
    this.bookingPatient = otpDeviceDetails.bookingPatient;
    this.showBookingCunfermationOtp = true;
  }

  backToForm(): void {
    this.showBookingCunfermationOtp = false;
    this.showAddbookingAppoinmentForm = false;
    this.showSlotsModal = false;
    this.showBookingSuccess = false;
    this.showBookingFaild = true;
  }

  /**
   * The selector replays its current value on subscribe, so we skip it, and we subscribe BEFORE
   * dispatching. Failure is detected by timeout: if your effects expose a failure action or an
   * error selector, switch to that for instant feedback.
   */
  onVerifyOTP(patientDetail: any): void {
    this.bookingPatient = patientDetail;
    this.showBookingCunfermationOtp = false;
    this.showAddbookingAppoinmentForm = false;
    this.showBookingSuccess = false;
    this.showBookingFaild = false;
    this.isSubmitting = true;

    const payload = {
      ...patientDetail,
      relatonTypeId: patientDetail.relationTypeId, // (sic) field name expected by the API
    };

    this.bookingSub?.unsubscribe();
    this.bookingSub = this.store
      .select(selectCreateAppointmentRes)
      .pipe(
        skip(1),
        filter((res: any) => !!res),
        take(1),
        timeout(BOOKING_TIMEOUT_MS),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => this.finishBooking(true),
        error: () => this.finishBooking(false),
      });

    this.appointmentFacade.createAppointment(payload);
  }

  private finishBooking(success: boolean): void {
    this.isSubmitting = false;
    this.showSlotsModal = false;
    this.showBookingSuccess = success;
    this.showBookingFaild = !success;
    if (success) this.slotCache.clear(); // slot availability has changed
  }

  rescheduleAppointment(): void {
    if (!this.selectedSlot) {
      this.toast.error("Error", "Please select a time slot for rescheduling the appointment");
      return;
    }
    if (this.isSubmitting) return;

    const appt = this.updatesheduledpatient;
    this.isSubmitting = true;

    this.bookingSub?.unsubscribe();
    this.bookingSub = this.store
      .select(selectRescheduledAppointment)
      .pipe(
        skip(1),
        filter((res: any) => !!res),
        take(1),
        timeout(BOOKING_TIMEOUT_MS),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.isSubmitting = false;
          this.showSlotsModal = false;
          this.bookingPatient = appt;
          this.showBookingSuccess = true;
          this.slotCache.clear();
          this.store.dispatch(getMyAppointments({ patientId: appt.patientId }));
        },
        error: () => {
          this.isSubmitting = false; // back to the popup so they can try again
          this.toast.error("Error", "Could not reschedule the appointment. Please try again.");
        },
      });

    this.store.dispatch(
      rescheduleMyAppointment({
        patientId: appt.patientId,
        appointmentId: appt.appointmentId,
        associateId: this.doctor.associateId,
        slotId: this.selectedSlot.slotId,
        visitPurpose: appt.visitPurpose,
        visitType: appt.visitType,
      })
    );
  }

  goBack(): void {
    if (this.isFrontOfficePage) {
      this.router.navigate(["/front-office/book-appointment"]);
    } else {
      this.router.navigate(["/patient/dashboard/specialities"]);
    }
  }

  // ------------------------------------------------------------------
  // Date / time helpers (all local-time, no UTC shifts)
  // ------------------------------------------------------------------

  private formatApiDate(date: Date, endOfDay = false): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    const time = endOfDay ? "23:59:59" : "00:00:00";

    return `${year}-${month}-${day}T${time}`;
  }

  private addDays(date: Date, days: number): Date {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
  }

  /** "yyyy-MM-dd" -> local Date (new Date("yyyy-MM-dd") would parse as UTC). */
  private parseInputDate(value: string): Date {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  /** Doctor-list dates ("31/12/2026", dd/MM/yyyy) or ISO -> "yyyy-MM-dd". Empty if null/invalid. */
  toInputDate(value: string | null | undefined): string {
    if (!value) return "";
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
    const [day, month, year] = value.split("/").map(Number);
    if (!day || !month || !year) return "";
    return this.formatInputDate(new Date(year, month - 1, day));
  }

  /** Slot dates ("12/01/2026 00:00:00", MM/dd/yyyy) or ISO -> "yyyy-MM-dd". */
  private slotDayOf(slot: IDoctorTimeSlotModel): string {
    const raw: string = (slot as any)?.slotDate;
    if (!raw) return "";
    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(raw);
    return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : "";
  }

  formatInputDate(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  formatDate(date: Date): string {
    const day = date.toLocaleDateString("en-GB", { weekday: "long" });
    const formattedDate = date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    return `${day.toUpperCase()} - ${formattedDate.toUpperCase()}`;
  }

  /** "09:00 AM" or "13:30" -> minutes since midnight (NaN if unparseable). */
  private toMinutes(time: string): number {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((time ?? "").trim());
    if (!m) return NaN;
    let h = Number(m[1]);
    const ap = m[3]?.toUpperCase();
    if (ap === "PM" && h < 12) h += 12;
    if (ap === "AM" && h === 12) h = 0;
    return h * 60 + Number(m[2]);
  }

  /** Normalises "09:00 AM" / "9:00am" / "13:30" to "09:00 AM" (never doubles the AM/PM). */
  formatTime(time: string): string {
    const mins = this.toMinutes(time);
    if (Number.isNaN(mins)) return time ?? "";
    const h24 = Math.floor(mins / 60);
    const h12 = h24 % 12 || 12;
    return `${String(h12).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")} ${h24 >= 12 ? "PM" : "AM"}`;
  }
  getDateKey(value: string | Date): string {
    if (value instanceof Date) {
      return this.formatInputDate(value);
    }

    const dateValue = String(value).trim();

    // Format: MM/DD/YYYY
    const usDate = dateValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);

    if (usDate) {
      const month = usDate[1].padStart(2, "0");
      const day = usDate[2].padStart(2, "0");
      const year = usDate[3];

      return `${year}-${month}-${day}`;
    }

    // Format: YYYY-MM-DD
    const isoDate = dateValue.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (isoDate) {
      return `${isoDate[1]}-${isoDate[2]}-${isoDate[3]}`;
    }

    return "";
  }
}
