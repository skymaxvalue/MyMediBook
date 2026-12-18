
import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewEncapsulation,
  OnInit
} from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { Subject, takeUntil } from 'rxjs';
import { ISavePaymentRequest } from 'src/app/core/Models/payment/payment.model';
import { PatientProfileResult } from 'src/app/core/Models/common/search-patient.model';
import { PatientSearchRequest } from 'src/app/core/Models/common/search-patient-profiles.model';
import { SharedPatientSearchComponent } from 'src/app/shared/Components/shared-patient-search/shared-patient-search.component';
import { CommonFacade } from 'src/app/Store/Common/common.facade';
import { LoadStatus } from 'src/app/utils/enum/load-status.enum';

import * as PaymentActions from 'src/app/Store/Payment/payment.actions';
import * as PaymentSelectors from 'src/app/Store/Payment/payment.selectors';

interface Patient {
  /** Account that owns the profile (PatientProfile.PatientId); payment records are keyed on it. */
  id: string;
  profileId: string;
  mrn: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  dob: string;
  gender: string;
  phone: string;
  insurance?: string;
  memberId?: string;
  address?: string;
}

/** One row of Payment/GetPaymentRecordsByPatientId (an appointment and what is still owed on it). */
interface PaymentRecordResponse {
  paymentRecordId: number;
  patientName: string;
  dob: string | null;
  address: string | null;
  phoneNumber: string | null;
  mrn: string | null;
  doctorId: number | null;
  doctorName: string | null;
  feeType: string | null;
  fee: number;
  amountPaid: number;
  balanceDue: number;
  status: string;
}

type PaymentStatus = 'Paid' | 'PartiallyPaid' | 'Unpaid';

interface PaymentRecord {
  id: string;
  patientId: string;
  /** The person the appointment was booked for (can be any profile on the account). */
  patientName: string;
  dob: string;
  phone: string;
  address: string;
  /** That person's own MRN. */
  mrn: string;
  doctor: string;
  feeType: string;
  description: string;
  /** Full fee for the visit. */
  amount: number;
  amountPaid: number;
  /** What is still owed; this is what gets paid. */
  balanceDue: number;
  status: PaymentStatus;
}

type PayMethod = 'upi' | 'card' | 'cash';

/** What the front desk records for a UPI or card payment (never the card number itself). */
interface PaymentDetails {
  utr?: string;
  payerUpiId?: string;
  cardType?: string;
  last4?: string;
  approvalCode?: string;
}

interface PaymentResult {
  ok: boolean;
  /** Receipt number from the database. */
  ref?: string;
  reason?: string;
  method: string;
  amountPaid?: number;
  balanceDue?: number;
}

@Component({
  selector: 'app-payment',
  standalone: true,
  imports: [AsyncPipe, SharedPatientSearchComponent],
  templateUrl: './payment.component.html',
  styleUrl: './payment.component.css',
  encapsulation: ViewEncapsulation.None
})
export class PaymentComponent implements AfterViewInit, OnDestroy, OnInit {

  // Shared patient search (Patient/SearchPatientProfiles, one row per profile)
  readonly patientProfiles$ = this.commonFacade.searchedpatientsProfiles$;
  readonly isSearching$ = this.commonFacade.patientSearchLoadingStatus$;
  readonly LoadStatus = LoadStatus;

  readonly loading$ = this.store.select(PaymentSelectors.selectPaymentLoading);
  readonly error$ = this.store.select(PaymentSelectors.selectPaymentError);
  readonly paymentList$ = this.store.select(PaymentSelectors.selectPaymentList);
  readonly savePaymentResult$ = this.store.select(PaymentSelectors.selectSavePaymentResult);
  readonly savePaymentError$ = this.store.select(PaymentSelectors.selectSavePaymentError);
  private destroy$ = new Subject<void>();
  private readonly STEP_LABELS = [
    'Select Patient',
    'Payment',
    'Invoice Summary',
    'Confirmation'
  ];

  private readonly SUBTITLES = [
    'Search and select a patient to process payment.',
    'Complete the payment details to generate the invoice.',
    'Review the invoice before confirming the payment.',
    'Payment outcome'
  ];

  private state = {
    step: 1,
    patient: null as Patient | null,
    record: null as PaymentRecord | null,
    method: 'upi' as PayMethod,
    details: null as PaymentDetails | null,
    cashConfirmed: false,
    processing: false,
    result: null as PaymentResult | null
  };

  private modalReturnFocus: HTMLElement | null = null;
  private listeners: Array<() => void> = [];
  private modalKeyHandler?: (event: KeyboardEvent) => void;
  paymentRecords: PaymentRecord[] = [];
  private recordsLoading = false;
  private recordsError = false;

  constructor(
    private readonly elementRef: ElementRef<HTMLElement>,
    private readonly router: Router,
    private readonly store: Store,
    private readonly commonFacade: CommonFacade
  ) { }

  ngOnInit(): void {
    // Start with no results left over from another page's search.
    this.commonFacade.clearPatientSearch();

    this.paymentList$
      .pipe(takeUntil(this.destroy$))
      .subscribe((paymentList: PaymentRecordResponse[]) => {
        this.paymentRecords = (paymentList || []).map(row => this.toPaymentRecord(row));

        if (this.state.patient) {
          this.renderRecords();
        }
      });

    this.loading$
      .pipe(takeUntil(this.destroy$))
      .subscribe(loading => {
        this.recordsLoading = !!loading;

        if (this.state.patient) {
          this.renderRecords();
        }
      });

    this.error$
      .pipe(takeUntil(this.destroy$))
      .subscribe(error => {
        this.recordsError = !!error;

        if (this.state.patient) {
          this.renderRecords();
        }
      });

    this.savePaymentResult$
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        if (!result || !this.state.processing) return;

        this.finishPayment({
          ok: true,
          ref: result.receiptNo,
          amountPaid: result.amountPaid,
          balanceDue: result.balanceDue
        });

        // Reload the records so the list shows what the database now holds.
        if (this.state.patient) {
          this.store.dispatch(
            PaymentActions.getPaymentListByPatientId({ patientId: this.state.patient.id })
          );
        }
      });

    this.savePaymentError$
      .pipe(takeUntil(this.destroy$))
      .subscribe(error => {
        if (!error || !this.state.processing) return;

        this.finishPayment({ ok: false, reason: error });
      });
  }

  ngAfterViewInit(): void {
    this.initializePayment();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.store.dispatch(PaymentActions.clearSavePaymentResult());
    this.clearSensitive();

    this.listeners.forEach(remove => remove());
    this.listeners = [];

    if (this.modalKeyHandler) {
      document.removeEventListener('keydown', this.modalKeyHandler);
    }
  }

  private get root(): HTMLElement {
    return this.elementRef.nativeElement;
  }

  private $(id: string): HTMLElement {
    const element = this.root.querySelector<HTMLElement>('#' + id);

    if (!element) {
      throw new Error(`Payment element not found: #${id}`);
    }

    return element;
  }

  private optional(id: string): HTMLElement | null {
    return this.root.querySelector<HTMLElement>('#' + id);
  }

  private input(id: string): HTMLInputElement {
    return this.$(id) as HTMLInputElement;
  }

  private select(id: string): HTMLSelectElement {
    return this.$(id) as HTMLSelectElement;
  }

  private listen(
    target: EventTarget,
    eventName: string,
    handler: EventListener
  ): void {
    target.addEventListener(eventName, handler);

    this.listeners.push(() => {
      target.removeEventListener(eventName, handler);
    });
  }

  private initializePayment(): void {
    this.initializeRecords();
    this.initializeMethodInputs();
    this.initializeNavigation();

    this.renderRecords();
    this.updateStepper();
  }

  // -------------------------------------------------------
  // COMMON HELPERS
  // -------------------------------------------------------

  private escape(value: unknown): string {
    return String(value ?? '').replace(/[&<>"']/g, char => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      };

      return entities[char];
    });
  }

  private money(amount: number): string {
    return 'Rs ' + Number(amount).toLocaleString('en-IN');
  }

  private formatDob(iso: string): string {
    if (!iso) return '—';

    const parts = String(iso).split('-');

    return parts.length === 3
      ? `${parts[2]}/${parts[1]}/${parts[0]}`
      : iso;
  }

  private fullName(patient: Patient): string {
    return `${patient.firstName} ${patient.lastName}  `;
  }

  private digitsOf(value: string): string {
    return String(value || '').replace(/\D/g, '');
  }

  private announce(message: string): void {
    const live = this.optional('payLive');

    if (!live) return;

    live.textContent = '';

    window.setTimeout(() => {
      if (live.isConnected) {
        live.textContent = message;
      }
    }, 30);
  }

  // -------------------------------------------------------
  // PAYMENT RECORD DATA
  // -------------------------------------------------------

  private toPaymentRecord(row: PaymentRecordResponse): PaymentRecord {
    const feeType = row.feeType?.trim() || '';
    const status: PaymentStatus =
      row.status === 'Paid' || row.status === 'PartiallyPaid' ? row.status : 'Unpaid';

    return {
      id: String(row.paymentRecordId),
      patientId: this.state.patient?.id || '',
      patientName: row.patientName?.trim() || '—',
      dob: (row.dob || '').substring(0, 10),
      phone: row.phoneNumber || '',
      address: row.address || '',
      mrn: row.mrn?.trim() || '',
      doctor: row.doctorName || '—',
      feeType,
      description: feeType ? `${feeType} visit` : 'Visit',
      amount: Number(row.fee) || 0,
      amountPaid: Number(row.amountPaid) || 0,
      balanceDue: Number(row.balanceDue) || 0,
      status
    };
  }

  /** A record can be paid while something is still owed on it. */
  /** "<Fee type> Fee", or just "Fee" when the appointment has no visit type. */
  private feeLabel(record: PaymentRecord): string {
    return record.feeType ? `${record.feeType} Fee` : 'Fee';
  }

  private isPayable(record: PaymentRecord): boolean {
    return record.status !== 'Paid' && record.balanceDue > 0;
  }

  private statusLabel(status: PaymentStatus): string {
    return status === 'PartiallyPaid' ? 'Partially Paid' : status;
  }

  private findRecord(id: string): PaymentRecord | null {
    return this.paymentRecords.find(record => record.id === id) || null;
  }

  private setError(id: string, message: string): void {
    const input = this.optional(id) as HTMLInputElement | null;
    const error = this.optional(id + 'Error');

    if (input) {
      if (message) {
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.removeAttribute('aria-invalid');
      }
    }

    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
  }

  private clearErrors(): void {
    [
      'upiUtr',
      'upiPayer',
      'posCardType',
      'posLast4',
      'posApproval',
      'cashConfirm'
    ].forEach(id => this.setError(id, ''));
  }

  /** Empties the UPI / card reference fields. */
  private clearSensitive(): void {
    ['upiUtr', 'upiPayer', 'posLast4', 'posApproval', 'posCardType'].forEach(id => {
      const element = this.optional(id) as HTMLInputElement | HTMLSelectElement | null;

      if (element) {
        element.value = '';
      }
    });
  }

  // -------------------------------------------------------
  // PATIENT SEARCH (shared component)
  // -------------------------------------------------------

  searchPatientRequest(payload: PatientSearchRequest): void {
    this.commonFacade.searchPatientProfiles({
      name: payload.name ?? null,
      dob: payload.dob ?? null,
      mobileNo: payload.mobileNo || null,
    });
  }

  clearPatientSearch(): void {
    this.commonFacade.clearPatientSearch();
    this.clearPatient();
  }

  onSwitchPatientProfile(): void {
    this.clearPatient();
  }

  onProfileSelected(profile: PatientProfileResult): void {
    if (!profile) return;

    const patient: Patient = {
      id: String(profile.patientId),
      profileId: String(profile.profileId),
      mrn: profile.patientRefNo || '',
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      dob: this.toDateInputFormat(profile.dateOfBirth || ''),
      gender: profile.gender || '',
      phone: profile.phoneNumber || '',
      address: ''
    };

    if (!this.state.patient || this.state.patient.profileId !== patient.profileId) {
      this.resetTransaction();
    }

    this.state.patient = patient;

    // Payment records are keyed on the account (PatientId), not the profile.
    this.store.dispatch(
      PaymentActions.getPaymentListByPatientId({ patientId: patient.id })
    );

    this.renderRecords();
  }

  /** Profile search returns "MM/dd/yyyy HH:mm:ss"; keep dates as "yyyy-MM-dd". */
  private toDateInputFormat(value: string): string {
    if (!value) return '';

    const match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);

    if (match) {
      const [, month, day, year] = match;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
      return value.substring(0, 10);
    }

    return '';
  }

  // -------------------------------------------------------
  // PATIENT SELECTION
  // -------------------------------------------------------

  private resetTransaction(): void {
    this.state.record = null;
    this.state.details = null;
    this.state.cashConfirmed = false;
    this.state.result = null;

    this.input('cashConfirm').checked = false;

    this.clearErrors();
    this.clearSensitive();
  }

  private clearPatient(): void {
    this.state.patient = null;
    this.paymentRecords = [];

    this.resetTransaction();
    this.renderRecords();
  }

  private patientRecords(): PaymentRecord[] {
    if (!this.state.patient) return [];

    return this.paymentRecords;
  }

  // -------------------------------------------------------
  // PAYMENT RECORDS
  // -------------------------------------------------------

  private renderRecords(): void {
    const body = this.$('payRecordsBody');
    const hint = this.$('payRecordsHint');

    const records = this.patientRecords();

    if (
      this.state.record &&
      !records.some(record =>
        record.id === this.state.record!.id &&
        this.isPayable(record)
      )
    ) {
      this.state.record = null;
    }

    if (!this.state.patient) {
      hint.textContent =
        'Select a patient to view and process payment.';

      body.innerHTML = `
        <tr>
          <td colspan="8" class="pay-table-empty">
            <strong>No patient selected.</strong><br>
            Search for a patient above and choose Select Patient to see their payment records.
          </td>
        </tr>
      `;
    } else if (this.recordsLoading) {
      hint.textContent = 'Loading payment records…';

      body.innerHTML = `
        <tr>
          <td colspan="8" class="pay-table-empty">
            <span class="spinner-border spinner-border-sm text-primary me-2" aria-hidden="true"></span>Loading payment records…
          </td>
        </tr>
      `;
    } else if (this.recordsError) {
      hint.textContent = 'Payment records could not be loaded.';

      body.innerHTML = `
        <tr>
          <td colspan="8" class="pay-table-empty">
            <strong>Payment records could not be loaded.</strong><br>
            Select the patient again to retry.
          </td>
        </tr>
      `;
    } else if (!records.length) {
      hint.textContent =
        `No payment records for ${this.fullName(this.state.patient)}.`;

      body.innerHTML = `
        <tr>
          <td colspan="8" class="pay-table-empty">
            <strong>No payment records found.</strong><br>
            There is nothing to pay for this patient yet.
          </td>
        </tr>
      `;
    } else {
      hint.textContent =
        'Select an unpaid record to process payment.';

      body.innerHTML = records.map(record => {
        const unpaid = this.isPayable(record);

        const selected =
          this.state.record?.id === record.id;

        const classes =
          (selected ? 'is-selected ' : '') +
          (unpaid ? 'is-clickable' : 'is-disabled');

        return `
          <tr class="${classes}" data-id="${this.escape(record.id)}">
            <td class="pay-col-radio">
              <input
                type="radio"
                name="payRecord"
                value="${this.escape(record.id)}"
                ${selected ? 'checked' : ''}
                ${unpaid ? '' : 'disabled'}
                aria-label="Select payment record ${this.escape(record.id)} for ${this.escape(record.patientName)}, ${this.escape(this.money(record.balanceDue))} due, ${this.escape(this.statusLabel(record.status))}">
            </td>

            <td>${this.escape(record.patientName)}</td>
            <td>${this.escape(this.formatDob(record.dob))}</td>
            <td>${this.escape(record.address || '—')}</td>
            <td>${this.escape(record.phone || '—')}</td>
            <td>${this.escape(record.doctor)}</td>
            <td>${this.escape(this.money(record.amount))}</td>

            <td>
              <span class="pay-pill pay-pill--${unpaid ? 'unpaid' : 'paid'}">
                ${this.escape(this.statusLabel(record.status))}
              </span>
            </td>
          </tr>
        `;
      }).join('');
    }

    this.$('payContinue1').toggleAttribute(
      'disabled',
      !(this.state.patient && this.state.record)
    );
  }

  private initializeRecords(): void {
    const body = this.$('payRecordsBody');

    this.listen(
      body,
      'change',
      ((event: Event) => {
        const target = event.target as HTMLInputElement;

        if (target.name === 'payRecord') {
          this.selectRecord(target.value);
        }
      }) as EventListener
    );

    this.listen(
      body,
      'click',
      ((event: Event) => {
        const target = event.target as HTMLElement;

        if (target.tagName === 'INPUT') return;

        const row = target.closest<HTMLTableRowElement>(
          'tr.is-clickable'
        );

        if (row?.dataset['id']) {
          this.selectRecord(row.dataset['id']);
        }
      }) as EventListener
    );
  }

  private selectRecord(id: string): void {
    const record = this.findRecord(id);

    if (!record || !this.isPayable(record)) return;

    this.state.record = record;
    this.state.details = null;
    this.state.cashConfirmed = false;

    this.input('cashConfirm').checked = false;

    const error = this.$('payRecordError');

    error.hidden = true;
    error.textContent = '';

    this.renderRecords();

    const radio = this.root.querySelector<HTMLInputElement>(
      `#payRecordsBody input[value="${CSS.escape(record.id)}"]`
    );

    radio?.focus();
  }

  private continueFromStep1(): void {
    if (!this.state.patient || !this.state.record) return;

    const fresh = this.findRecord(this.state.record.id);

    if (!fresh || !this.isPayable(fresh)) {
      const error = this.$('payRecordError');

      error.textContent =
        'This record is already marked Paid and cannot be processed again.';

      error.hidden = false;

      this.state.record = null;
      this.renderRecords();

      return;
    }

    this.state.record = fresh;

    this.enterStep2();
  }

  // -------------------------------------------------------
  // PAYMENT DETAILS: VALIDATION
  // -------------------------------------------------------

  private validateUtr(): boolean {
    const value = this.digitsOf(this.input('upiUtr').value);

    let message = '';

    if (!value) {
      message = 'Enter the UPI transaction ID (UTR).';
    } else if (value.length !== 12) {
      message = 'The UTR has 12 digits. Check the payment confirmation on the patient\'s phone.';
    }

    this.setError('upiUtr', message);

    return !message;
  }

  private validatePayer(): boolean {
    const value = this.input('upiPayer').value.trim();

    const message =
      value && !/^[A-Za-z0-9._-]{2,}@[A-Za-z][A-Za-z0-9.-]+$/.test(value)
        ? 'Enter a valid UPI ID, for example name@bank.'
        : '';

    this.setError('upiPayer', message);

    return !message;
  }

  private validateCardType(): boolean {
    const message = this.select('posCardType').value
      ? ''
      : 'Select the card type.';

    this.setError('posCardType', message);

    return !message;
  }

  private validateLast4(): boolean {
    const value = this.digitsOf(this.input('posLast4').value);

    const message = value.length === 4
      ? ''
      : 'Enter the last 4 digits of the card from the charge slip.';

    this.setError('posLast4', message);

    return !message;
  }

  private validateApproval(): boolean {
    const value = this.input('posApproval').value.trim();

    const message = /^[A-Za-z0-9]{6}$/.test(value)
      ? ''
      : 'Enter the 6-character approval code from the charge slip.';

    this.setError('posApproval', message);

    return !message;
  }

  private validateCash(): boolean {
    const confirmed = this.input('cashConfirm').checked;

    this.setError(
      'cashConfirm',
      confirmed
        ? ''
        : 'Confirm that the cash has been received before continuing.'
    );

    return confirmed;
  }

  // -------------------------------------------------------
  // PAYMENT DETAILS: INPUT EVENTS
  // -------------------------------------------------------

  private initializeMethodInputs(): void {
    const utr = this.input('upiUtr');
    const payer = this.input('upiPayer');
    const last4 = this.input('posLast4');
    const approval = this.input('posApproval');
    const cardType = this.select('posCardType');

    // Keep each field to the characters it can hold; re-check a field once it has shown an error.
    const fields: Array<[HTMLInputElement, (value: string) => string, () => boolean]> = [
      [utr, value => this.digitsOf(value).slice(0, 12), () => this.validateUtr()],
      [payer, value => value.trim(), () => this.validatePayer()],
      [last4, value => this.digitsOf(value).slice(0, 4), () => this.validateLast4()],
      [approval, value => value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6), () => this.validateApproval()]
    ];

    fields.forEach(([element, clean, validate]) => {
      this.listen(element, 'input', (() => {
        element.value = clean(element.value);

        if (element.getAttribute('aria-invalid')) {
          validate();
        }
      }) as EventListener);

      this.listen(element, 'blur', (() => {
        if (element.value) {
          validate();
        }
      }) as EventListener);

      this.listen(element, 'keydown', ((event: KeyboardEvent) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          this.continueFromStep2();
        }
      }) as EventListener);
    });

    this.listen(cardType, 'change', (() => this.validateCardType()) as EventListener);

    this.root.querySelectorAll<HTMLInputElement>(
      'input[name="payMethod"]'
    ).forEach(radio => {
      this.listen(
        radio,
        'change',
        (() => {
          if (!radio.checked) return;

          this.state.method = radio.value as PayMethod;

          this.clearErrors();
          this.applyMethodUI();
        }) as EventListener
      );
    });

    this.listen(
      this.input('cashConfirm'),
      'change',
      (() => {
        if (this.input('cashConfirm').checked) {
          this.setError('cashConfirm', '');
        }
      }) as EventListener
    );
  }

  // -------------------------------------------------------
  // PAYMENT METHOD UI
  // -------------------------------------------------------

  private methodLabel(): string {
    const details = this.state.details;

    if (this.state.method === 'cash') {
      return 'Cash (front desk)';
    }

    if (this.state.method === 'upi') {
      return details?.utr ? `UPI — UTR ${details.utr}` : 'UPI';
    }

    return details?.last4
      ? `Card (POS) — ${details.cardType} card ending ${details.last4}, approval ${details.approvalCode}`
      : 'Card (POS terminal)';
  }

  private renderStep2Summary(): void {
    const record = this.state.record!;

    this.$('sumName').textContent = record.patientName;
    this.$('sumDob').textContent = this.formatDob(record.dob);
    this.$('sumPhone').textContent = record.phone || '—';
    this.$('sumAddress').textContent = record.address || 'Not on file';
    this.$('sumDoctor').textContent = record.doctor;
    this.$('sumFeeType').textContent = record.feeType || '—';
    this.$('sumFee').textContent = this.money(record.amount);

    const feeLabel = this.root.querySelector(
      '.pay-summary__fee dt'
    );

    if (feeLabel) {
      feeLabel.textContent = this.feeLabel(record);
    }

    this.$('cashAmount').textContent = this.money(record.balanceDue);
    this.$('upiAmount').textContent = this.money(record.balanceDue);
    this.$('posAmount').textContent = this.money(record.balanceDue);

    this.$('cashConfirmText').textContent =
      `I confirm the front desk has received ${this.money(record.balanceDue)} in cash from ${record.patientName}.`;
  }

  private applyMethodUI(): void {
    const method = this.state.method;

    this.$('payUpiSection').hidden = method !== 'upi';
    this.$('payCardSection').hidden = method !== 'card';
    this.$('payCashSection').hidden = method !== 'cash';

    this.$('payMethodUpiLabel').classList.toggle('is-selected', method === 'upi');
    this.$('payMethodCardLabel').classList.toggle('is-selected', method === 'card');
    this.$('payMethodCashLabel').classList.toggle('is-selected', method === 'cash');
  }

  private enterStep2(): void {
    this.state.details = null;

    this.renderStep2Summary();

    this.clearErrors();
    this.applyMethodUI();

    this.goTo(2);
  }

  private continueFromStep2(): void {
    this.clearErrors();

    let firstInvalid = '';

    const check = (valid: boolean, id: string): void => {
      if (!valid && !firstInvalid) {
        firstInvalid = id;
      }
    };

    if (this.state.method === 'upi') {
      check(this.validateUtr(), 'upiUtr');
      check(this.validatePayer(), 'upiPayer');

      if (firstInvalid) {
        this.input(firstInvalid).focus();
        return;
      }

      this.state.details = {
        utr: this.digitsOf(this.input('upiUtr').value),
        payerUpiId: this.input('upiPayer').value.trim() || undefined
      };
    } else if (this.state.method === 'card') {
      check(this.validateCardType(), 'posCardType');
      check(this.validateLast4(), 'posLast4');
      check(this.validateApproval(), 'posApproval');

      if (firstInvalid) {
        this.$(firstInvalid).focus();
        return;
      }

      this.state.details = {
        cardType: this.select('posCardType').value,
        last4: this.digitsOf(this.input('posLast4').value),
        approvalCode: this.input('posApproval').value.trim().toUpperCase()
      };
    } else {
      if (!this.validateCash()) {
        this.input('cashConfirm').focus();
        return;
      }

      this.state.cashConfirmed = true;
      this.state.details = null;
    }

    this.renderInvoice();
    this.goTo(3);
  }

  // -------------------------------------------------------
  // INVOICE
  // -------------------------------------------------------

  private row(label: string, value: string): string {
    return `
      <div class="pay-row">
        <dt>${this.escape(label)}</dt>
        <dd>${this.escape(value)}</dd>
      </div>
    `;
  }

  private renderInvoice(): void {
    const record = this.state.record!;

    this.$('invoiceRows').innerHTML =
      this.row('Invoice Reference', 'Assigned after successful payment') +
      this.row('Patient Name', record.patientName) +
      this.row('MRN', record.mrn || '—') +
      this.row('Consulting Doctor', record.doctor) +
      this.row('Visit / Service', record.description) +
      this.row('Fee Type', record.feeType || '—') +
      this.row('Original Fee', this.money(record.amount)) +
      (record.amountPaid > 0 ? this.row('Already Paid', this.money(record.amountPaid)) : '') +
      this.row('Amount Due', this.money(record.balanceDue)) +
      this.row('Payment Method', this.methodLabel());

    this.$('invoiceTotal').textContent =
      this.money(record.balanceDue);

    this.$('invoiceNote').textContent =
      this.state.method === 'cash'
        ? 'The cash hand-over was confirmed on the previous step. The record is marked Paid only after you choose Confirm Payment.'
        : this.state.method === 'upi'
          ? 'Check that the UPI payment for the amount due has been received before confirming. The record is marked Paid only after you choose Confirm Payment.'
          : 'Check that the POS terminal approved the charge for the amount due before confirming. The record is marked Paid only after you choose Confirm Payment.';

    const error = this.$('invoiceError');

    error.hidden = true;
    error.textContent = '';

    this.setProcessing(false);
  }

  // -------------------------------------------------------
  // STEPPER AND NAVIGATION
  // -------------------------------------------------------

  private updateStepper(): void {
    const items = this.root.querySelectorAll<HTMLElement>(
      '#payStepper .pay-step'
    );

    const outcome = this.state.result
      ? (this.state.result.ok ? 'ok' : 'fail')
      : '';

    items.forEach(item => {
      const number = parseInt(item.dataset['step'] || '0', 10);

      const button = item.querySelector<HTMLButtonElement>('button');

      if (!button) return;

      let status = 'upcoming';

      item.className = 'pay-step';

      button.removeAttribute('aria-current');

      if (outcome === 'ok') {
        item.classList.add('is-complete');
        status = 'completed';

        if (number === 4) {
          button.setAttribute('aria-current', 'step');
        }
      } else if (outcome === 'fail') {
        if (number < 4) {
          item.classList.add('is-complete');
          status = 'completed';
        } else {
          item.classList.add('is-failed');
          status = 'failed';

          button.setAttribute('aria-current', 'step');
        }
      } else if (number < this.state.step) {
        item.classList.add('is-complete');
        status = 'completed';
      } else if (number === this.state.step) {
        item.classList.add('is-current');
        status = 'current';

        button.setAttribute('aria-current', 'step');
      }

      button.disabled = !(
        number < this.state.step &&
        !outcome &&
        !this.state.processing
      );

      button.setAttribute(
        'aria-label',
        `Step ${number}: ${this.STEP_LABELS[number - 1]}, ${status}`
      );
    });

    this.$('payStepBadge').textContent =
      `Step ${this.state.step} of 4`;
  }

  private goTo(step: number): void {
    this.state.step = step;

    this.root.querySelectorAll<HTMLElement>(
      '.pay-panel'
    ).forEach(panel => {
      panel.hidden =
        parseInt(panel.dataset['panel'] || '0', 10) !== step;
    });

    this.$('paySubtitle').textContent =
      this.state.result && !this.state.result.ok
        ? "We couldn't complete your payment."
        : this.state.result
          ? 'Your payment has been processed successfully.'
          : this.SUBTITLES[step - 1];

    this.updateStepper();

    if (step === 1) {
      this.renderRecords();
    }

    const panel = this.root.querySelector<HTMLElement>(
      `.pay-panel[data-panel="${step}"]`
    );

    panel?.focus();

    this.announce(
      `Step ${step} of 4: ${this.STEP_LABELS[step - 1]}`
    );
  }

  // -------------------------------------------------------
  // PAYMENT PROCESSING
  // -------------------------------------------------------

  private setProcessing(on: boolean): void {
    this.state.processing = on;

    this.$('payConfirm').toggleAttribute('disabled', on);
    this.$('payBack3').toggleAttribute('disabled', on);

    this.$('payConfirmLabel').textContent = on
      ? 'Processing payment…'
      : 'Confirm Payment';

    this.$('payPanel3Title').setAttribute(
      'aria-busy',
      on ? 'true' : 'false'
    );

    const panel = this.root.querySelector<HTMLElement>(
      '.pay-panel[data-panel="3"]'
    );

    panel?.setAttribute(
      'aria-busy',
      on ? 'true' : 'false'
    );

    this.updateStepper();
  }

  private confirmPayment(): void {
    if (this.state.processing || this.state.result) {
      return;
    }

    const error = this.$('invoiceError');

    error.hidden = true;

    const record = this.findRecord(this.state.record!.id);

    if (!record || !this.isPayable(record)) {
      error.textContent =
        'This record is already marked Paid, so it cannot be charged again.';

      error.hidden = false;
      return;
    }

    this.setProcessing(true);
    this.announce('Processing payment');

    this.store.dispatch(
      PaymentActions.savePayment({ payload: this.buildSavePayload(record) })
    );
  }

  /** The SavePayment body: the balance due, paid by the chosen method. */
  private buildSavePayload(record: PaymentRecord): ISavePaymentRequest {
    const details = this.state.details;
    const method = this.state.method;

    return {
      paymentRecordId: Number(record.id),
      amountPaid: record.balanceDue,
      paymentMethod: method === 'upi' ? 'UPI' : method === 'card' ? 'Card' : 'Cash',
      referenceNo:
        method === 'upi' ? details?.utr ?? null
          : method === 'card' ? details?.approvalCode ?? null
            : null,
      cardType: method === 'card' ? (details?.cardType as 'Debit' | 'Credit') ?? null : null,
      cardLast4: method === 'card' ? details?.last4 ?? null : null,
      payerUpiId: method === 'upi' ? details?.payerUpiId ?? null : null
    };
  }

  private finishPayment(outcome: Omit<PaymentResult, 'method'>): void {
    this.state.result = {
      ...outcome,
      method: this.methodLabel()
    };

    this.state.details = null;
    this.clearSensitive();

    this.state.processing = false;

    this.$('payConfirm').toggleAttribute('disabled', false);
    this.$('payBack3').toggleAttribute('disabled', false);

    this.$('payConfirmLabel').textContent = 'Confirm Payment';

    this.root.querySelector<HTMLElement>(
      '.pay-panel[data-panel="3"]'
    )?.setAttribute('aria-busy', 'false');

    this.store.dispatch(PaymentActions.clearSavePaymentResult());

    this.showOutcome();
  }

  // -------------------------------------------------------
  // SUCCESS / FAILURE
  // -------------------------------------------------------

  private showOutcome(): void {
    const result = this.state.result!;
    const record = this.state.record!;

    this.$('payResultSuccess').hidden = !result.ok;
    this.$('payResultFailed').hidden = result.ok;

    if (result.ok) {
      this.$('successRows').innerHTML =
        this.row('Receipt Number', result.ref || '') +
        this.row('Patient Name', record.patientName) +
        this.row('Doctor Name', record.doctor) +
        this.row(this.feeLabel(record), this.money(record.amount)) +
        this.row('Amount Paid', this.money(result.amountPaid ?? record.balanceDue)) +
        (result.balanceDue ? this.row('Balance Due', this.money(result.balanceDue)) : '') +
        this.row('Payment Method', result.method);

      this.$('successProto').textContent =
        'The payment is saved. Give the patient this receipt number.';
    } else {
      this.$('failReason').textContent =
        result.reason || 'Payment failed.';

      this.$('failRows').innerHTML =
        this.row('Patient Name', record.patientName) +
        this.row('Doctor Name', record.doctor) +
        this.row(this.feeLabel(record), this.money(record.amount)) +
        this.row('Payment Method', result.method);
    }

    this.goTo(4);

    this.announce(
      result.ok
        ? `Payment successful. Receipt ${result.ref}`
        : `Payment failed. ${result.reason}`
    );
  }

  // -------------------------------------------------------
  // CANCEL MODAL
  // -------------------------------------------------------

  private hasWork(): boolean {
    return !!this.state.patient;
  }

  private openModal(): void {
    this.modalReturnFocus =
      document.activeElement as HTMLElement;

    this.$('payCancelModal').hidden = false;

    this.$('payCancelKeep').focus();

    this.modalKeyHandler = (event: KeyboardEvent) => {
      this.modalKeydown(event);
    };

    document.addEventListener(
      'keydown',
      this.modalKeyHandler
    );
  }

  private closeModal(): void {
    this.$('payCancelModal').hidden = true;

    if (this.modalKeyHandler) {
      document.removeEventListener(
        'keydown',
        this.modalKeyHandler
      );

      this.modalKeyHandler = undefined;
    }

    if (this.modalReturnFocus?.isConnected) {
      this.modalReturnFocus.focus();
    }

    this.modalReturnFocus = null;
  }

  private modalKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeModal();
      return;
    }

    if (event.key !== 'Tab') return;

    const items = [
      this.$('payCancelKeep'),
      this.$('payCancelLeave')
    ];

    const index = items.indexOf(
      document.activeElement as HTMLElement
    );

    if (event.shiftKey && index <= 0) {
      event.preventDefault();
      items[items.length - 1].focus();
    } else if (
      !event.shiftKey &&
      index === items.length - 1
    ) {
      event.preventDefault();
      items[0].focus();
    }
  }

  private requestCancel(): void {
    if (this.hasWork()) {
      this.openModal();
    } else {
      this.goHome();
    }
  }

  // -------------------------------------------------------
  // FINAL NAVIGATION ACTIONS
  // -------------------------------------------------------

  private goHome(): void {
    this.clearSensitive();

    this.router.navigateByUrl('/front-office/dashboard');
  }

  private closeAfterSuccess(): void {
    this.state.record = null;
    this.state.result = null;
    this.state.details = null;
    this.clearSensitive();
    this.state.cashConfirmed = false;

    this.input('cashConfirm').checked = false;

    this.goTo(1);
  }

  private closeAfterFailure(): void {
    this.state.result = null;
    this.state.details = null;

    this.goTo(1);
  }

  private retryPayment(): void {
    this.state.result = null;
    this.state.cashConfirmed = false;

    this.input('cashConfirm').checked = false;

    this.enterStep2();
  }

  // -------------------------------------------------------
  // ALL BUTTON AND STEPPER EVENTS
  // -------------------------------------------------------

  private initializeNavigation(): void {
    this.listen(
      this.$('payCancel1'),
      'click',
      (() => this.requestCancel()) as EventListener
    );

    this.listen(
      this.$('payCancel2'),
      'click',
      (() => this.requestCancel()) as EventListener
    );

    this.listen(
      this.$('payContinue1'),
      'click',
      (() => this.continueFromStep1()) as EventListener
    );

    this.listen(
      this.$('payBack2'),
      'click',
      (() => this.goTo(1)) as EventListener
    );

    this.listen(
      this.$('payContinue2'),
      'click',
      (() => this.continueFromStep2()) as EventListener
    );

    this.listen(
      this.$('payBack3'),
      'click',
      (() => {
        if (!this.state.processing) {
          this.enterStep2();
        }
      }) as EventListener
    );

    this.listen(
      this.$('payConfirm'),
      'click',
      (() => this.confirmPayment()) as EventListener
    );

    this.listen(
      this.$('successHome'),
      'click',
      (() => this.goHome()) as EventListener
    );

    this.listen(
      this.$('failHome'),
      'click',
      (() => this.goHome()) as EventListener
    );

    this.listen(
      this.$('successClose'),
      'click',
      (() => this.closeAfterSuccess()) as EventListener
    );

    this.listen(
      this.$('failClose'),
      'click',
      (() => this.closeAfterFailure()) as EventListener
    );

    this.listen(
      this.$('failRetry'),
      'click',
      (() => this.retryPayment()) as EventListener
    );

    this.listen(
      this.$('payCancelKeep'),
      'click',
      (() => this.closeModal()) as EventListener
    );

    this.listen(
      this.$('payCancelLeave'),
      'click',
      (() => {
        this.closeModal();
        this.goHome();
      }) as EventListener
    );

    this.listen(
      this.$('payCancelModal'),
      'click',
      ((event: Event) => {
        if (event.target === this.$('payCancelModal')) {
          this.closeModal();
        }
      }) as EventListener
    );

    this.listen(
      this.$('payStepper'),
      'click',
      ((event: Event) => {
        const target = event.target as HTMLElement;

        const button = target.closest<HTMLButtonElement>(
          '[data-goto]'
        );

        if (!button || button.disabled) return;

        const step = parseInt(
          button.dataset['goto'] || '0',
          10
        );

        if (
          step >= this.state.step ||
          this.state.result ||
          this.state.processing
        ) {
          return;
        }

        if (step === 2) {
          this.enterStep2();
        } else {
          this.goTo(step);
        }
      }) as EventListener
    );
  }
}
