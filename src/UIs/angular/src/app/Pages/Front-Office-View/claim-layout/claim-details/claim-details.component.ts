
import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ClaimsFacade } from '../store/claims.facade';

@Component({
  selector: 'app-claim-details',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './claim-details.component.html',
  styleUrl: './claim-details.component.css'
})
export class ClaimDetailsComponent implements OnInit {

  private route = inject(ActivatedRoute);
  private claimsFacade = inject(ClaimsFacade);

  private claimId = signal('');

  private claimSignal = computed(
    () => this.claimsFacade.claims()?.find(claim => claim.id === this.claimId()) ?? null
  );

  get claim() {
    return this.claimSignal();
  }

  get loading(): boolean {
    return !!this.claimId() && !this.claimsFacade.claims() && !this.claimsFacade.error();
  }

  get errorMessage(): string {
    if (!this.claimId()) {
      return 'No claim was specified.';
    }
    if (this.claimsFacade.error()) {
      return this.claimsFacade.error()!;
    }
    return this.loading || this.claim ? '' : 'Claim not found.';
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      this.claimId.set(params.get('id') || '');
    });

    // Coming from the list, the claims are already in the store.
    if (!this.claimsFacade.claims()) {
      this.loadClaim();
    }
  }

  loadClaim(): void {
    this.claimsFacade.loadClaims();
  }

  /** Approved minus paid; never below zero when a payer has overpaid. */
  get outstandingAmount(): number | null {
    return this.claim
      ? Math.max(0, this.claim.approvedAmount - this.claim.paidAmount)
      : null;
  }

  get workflowRows(): { label: string; value: string }[] {
    return this.claim
      ? [
          { label: 'Status', value: this.claim.status },
          { label: 'Recorded status', value: this.claim.recordedStatus }
        ]
      : [];
  }

  formatDate(value: any): string {

    if (!value) return '—';

    const date = new Date(value);

    if (isNaN(date.getTime())) return '—';

    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(date);
  }

  formatMoney(value: any): string {

    if (value === null || value === undefined || value === '') {
      return '—';
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) return '—';

    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount);
  }

  statusClass(status: string): string {
    switch (status?.trim().toLowerCase()) {
      case 'approved':
        return 'cl-badge cl-badge--approved';

      case 'pending':
        return 'cl-badge cl-badge--pending';

      case 'denied':
        return 'cl-badge cl-badge--denied';

      case 'needs action':
      case 'requires attention':
        return 'cl-badge cl-badge--action';

      default:
        return 'cl-badge cl-badge--other';
    }
  }

  displayValue(value: any): string {
    return value !== null && value !== undefined && value !== ''
      ? String(value)
      : '—';
  }
}
