import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import {
    AuthenticatedActorContext,
    ReservationHistoryRecord,
    ReservationHistoryStatusFilter,
    ReservationSourceType
} from '../../../core/Models/room-reservation/room-reservation.model';
import { RoomReservationService } from '../../../core/Services/room-reservation/room-reservation.service';

@Component({
    selector: 'app-room-reservation-history',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterModule],
    templateUrl: './room-reservation-history.component.html',
    styleUrls: ['./room-reservation-history.component.css']
})
export class RoomReservationHistoryComponent implements OnInit {
    actorContext: AuthenticatedActorContext = {
        hospitalId: null,
        associateId: null,
        userId: null
    };

    records: ReservationHistoryRecord[] = [];
    isLoading = false;
    isLocalFallback = false;
    noticeMessage = '';
    errorMessage = '';

    // Filters
    statusFilter: ReservationHistoryStatusFilter = 'all';
    sourceFilter: 'all' | ReservationSourceType = 'all';
    searchQuery = '';
    lookupReservationId = '';

    // Expandable row details
    expandedRequestId: string | null = null;

    // Cancel modal state
    recordToCancel: ReservationHistoryRecord | null = null;
    cancelReason = '';
    cancelValidationError = '';
    isCancelling = false;

    constructor(private readonly reservationService: RoomReservationService) { }

    ngOnInit(): void {
        this.actorContext = this.reservationService.resolveAuthenticatedActor();
        this.loadHistory();
    }

    onLookupInputChange(): void {
        const trimmed = this.lookupReservationId.trim();
        if (!trimmed) {
            this.errorMessage = '';
            this.loadHistory(null);
            return;
        }

        if (!/^\d+$/.test(trimmed)) {
            // Alphanumeric requestId / reservationCode: filter locally without triggering 404 toast
            this.errorMessage = '';
            this.searchQuery = trimmed;
        }
    }

    onLookupSubmit(): void {
        const trimmed = this.lookupReservationId.trim();
        if (!trimmed) {
            this.loadHistory(null);
            return;
        }

        if (/^\d+$/.test(trimmed)) {
            this.loadHistory(this.parsePositiveInt(trimmed));
        } else {
            this.errorMessage = '';
            this.searchQuery = trimmed;
        }
    }

    loadHistory(overrideReservationId?: number | null): void {
        this.isLoading = true;
        this.errorMessage = '';
        this.noticeMessage = '';

        const rawLookup = this.lookupReservationId.trim();
        const isNumericLookup = /^\d+$/.test(rawLookup);
        const parsedLookup =
            overrideReservationId !== undefined
                ? overrideReservationId
                : isNumericLookup
                    ? this.parsePositiveInt(rawLookup)
                    : null;

        this.reservationService
            .getReservationHistory(this.actorContext.hospitalId, parsedLookup)
            .subscribe({
                next: ({ records, isLocalFallback }) => {
                    this.records = Array.isArray(records) ? records : [];
                    this.isLocalFallback = isLocalFallback;
                    if (isLocalFallback && this.records.length > 0) {
                        this.noticeMessage =
                            'Showing locally stored reservations (roomReservationSubmitted_v1) while backend history sync is pending.';
                    }
                    this.isLoading = false;
                },
                error: () => {
                    this.errorMessage = 'Unable to load reservation history right now.';
                    this.isLoading = false;
                }
            });
    }

    clearLookup(): void {
        this.lookupReservationId = '';
        this.errorMessage = '';
        this.loadHistory(null);
    }

    get filteredRecords(): ReservationHistoryRecord[] {
        const q = this.searchQuery.trim().toLowerCase();

        return this.records.filter(rec => {
            if (!this.matchesStatusFilter(rec)) {
                return false;
            }
            if (this.sourceFilter !== 'all' && rec.sourceType !== this.sourceFilter) {
                return false;
            }
            if (!q) {
                return true;
            }

            const patientName = `${rec.patient?.firstName ?? ''} ${rec.patient?.lastName ?? ''}`.toLowerCase();
            const mrn = String(rec.patient?.mrn ?? '').toLowerCase();
            const reqId = String(rec.requestId ?? '').toLowerCase();
            const resId = String(rec.reservationId ?? '').toLowerCase();
            const roomNum = String(rec.room?.roomNumber ?? '').toLowerCase();
            const bedLabel = String(rec.room?.bedLabel ?? '').toLowerCase();
            const ward = String(rec.room?.ward ?? '').toLowerCase();

            return (
                patientName.includes(q) ||
                mrn.includes(q) ||
                reqId.includes(q) ||
                resId.includes(q) ||
                roomNum.includes(q) ||
                bedLabel.includes(q) ||
                ward.includes(q)
            );
        });
    }

    get counts(): { total: number; active: number; planning: number; cancelled: number } {
        let active = 0;
        let planning = 0;
        let cancelled = 0;

        for (const rec of this.records) {
            if (this.isCancelled(rec)) {
                cancelled += 1;
            } else if (rec.status === 0) {
                planning += 1;
            } else {
                active += 1;
            }
        }

        return {
            total: this.records.length,
            active,
            planning,
            cancelled
        };
    }

    toggleDetails(requestId: string): void {
        this.expandedRequestId = this.expandedRequestId === requestId ? null : requestId;
    }

    canCancel(rec: ReservationHistoryRecord): boolean {
        return !this.isCancelled(rec) && rec.status !== 3 && rec.status !== 4;
    }

    isCancelled(rec: ReservationHistoryRecord): boolean {
        return (
            rec.status === 2 ||
            rec.status === 4 ||
            String(rec.statusLabel || '').trim().toLowerCase() === 'cancelled'
        );
    }

    openCancelModal(rec: ReservationHistoryRecord): void {
        this.recordToCancel = rec;
        this.cancelReason = '';
        this.cancelValidationError = '';
    }

    closeCancelModal(): void {
        if (this.isCancelling) {
            return;
        }
        this.recordToCancel = null;
        this.cancelReason = '';
        this.cancelValidationError = '';
    }

    confirmCancelReservation(): void {
        if (!this.recordToCancel) {
            return;
        }

        const trimmedReason = this.cancelReason.trim();
        if (!trimmedReason) {
            this.cancelValidationError = 'Please enter a cancellation reason before confirming.';
            return;
        }

        this.isCancelling = true;
        this.cancelValidationError = '';

        const target = this.recordToCancel;
        const cancelledAtUtc = new Date().toISOString();

        this.reservationService
            .cancelRoomReservation({
                reservationId: Number(target.reservationId ?? 0),
                requestId: target.requestId,
                hospitalId: target.hospitalId ?? this.actorContext.hospitalId,
                reason: trimmedReason,
                cancelledByUserId: this.actorContext.userId,
                cancelledAtUtc
            })
            .subscribe({
                next: res => {
                    this.records = this.records.map(rec => {
                        const sameRecord =
                            rec.requestId === target.requestId ||
                            (Boolean(target.reservationId) &&
                                Number(rec.reservationId) === Number(target.reservationId));
                        if (!sameRecord) {
                            return rec;
                        }
                        return {
                            ...rec,
                            status: res.status,
                            statusLabel: res.statusLabel || 'Cancelled',
                            cancelledAtUtc: res.cancelledAtUtc || cancelledAtUtc,
                            cancelReason: trimmedReason,
                            cancelledByUserId: this.actorContext.userId
                        };
                    });

                    this.noticeMessage =
                        res.responseMessage ||
                        `Reservation ${target.requestId} cancelled. Bed hold released.`;
                    this.isCancelling = false;
                    this.recordToCancel = null;
                    this.cancelReason = '';
                },
                error: () => {
                    this.cancelValidationError = 'Could not cancel this reservation. Please try again.';
                    this.isCancelling = false;
                }
            });
    }

    getStatusBadgeClass(rec: ReservationHistoryRecord): string {
        if (this.isCancelled(rec)) {
            return 'badge--cancelled';
        }
        if (rec.status === 0) {
            return 'badge--planning';
        }
        return 'badge--active';
    }

    getDisplayStatusLabel(rec: ReservationHistoryRecord): string {
        if (this.isCancelled(rec)) {
            return 'Cancelled';
        }
        if (rec.status === 0) {
            return rec.statusLabel || 'Manual Planning (0)';
        }
        return rec.statusLabel || 'Reserved (1)';
    }

    getDailyRate(rec: ReservationHistoryRecord): number {
        const segmentRate = Number(rec.tariffStaySegment?.roomTypeRate ?? 0);
        if (segmentRate > 0) {
            return segmentRate;
        }
        return Number(rec.room?.roomRate ?? 0);
    }

    trackByRequestId(_index: number, rec: ReservationHistoryRecord): string {
        return rec.requestId;
    }

    private matchesStatusFilter(rec: ReservationHistoryRecord): boolean {
        switch (this.statusFilter) {
            case 'active':
                return !this.isCancelled(rec) && rec.status !== 0;
            case 'planning':
                return !this.isCancelled(rec) && rec.status === 0;
            case 'cancelled':
                return this.isCancelled(rec);
            case 'all':
            default:
                return true;
        }
    }

    private parsePositiveInt(raw: string): number | null {
        const num = Number(String(raw || '').trim());
        return Number.isFinite(num) && num > 0 ? Math.floor(num) : null;
    }
}