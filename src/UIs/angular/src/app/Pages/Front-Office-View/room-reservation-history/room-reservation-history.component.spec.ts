import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { ReservationHistoryRecord } from '../../../core/Models/room-reservation/room-reservation.model';
import { RoomReservationService } from '../../../core/Services/room-reservation/room-reservation.service';
import { RoomReservationHistoryComponent } from './room-reservation-history.component';

describe('RoomReservationHistoryComponent', () => {
    let component: RoomReservationHistoryComponent;
    let fixture: ComponentFixture<RoomReservationHistoryComponent>;
    let serviceMock: jest.Mocked<
        Pick<
            RoomReservationService,
            'resolveAuthenticatedActor' | 'getReservationHistory' | 'cancelRoomReservation'
        >
    >;

    const sampleRecords: ReservationHistoryRecord[] = [
        {
            requestId: 'REQ-1',
            reservationId: 101,
            hospitalId: 1,
            associateId: 10,
            createdByUserId: 'u-1',
            patient: {
                id: 'p-1',
                patientId: 501,
                mrn: 'MRN-100',
                firstName: 'Anita',
                lastName: 'Rao',
                dob: '1990-01-01',
                gender: 'Female',
                phone: '9999999999',
                insurance: 'None',
                memberId: ''
            },
            sourceType: 5,
            sourceLabel: 'Manual Planning',
            sourceId: null,
            status: 0,
            statusLabel: 'Manual Planning',
            room: {
                roomUnitId: 2,
                unitCode: 'GM',
                roomId: 12,
                roomNumber: 'GM-102',
                bedId: 22,
                bedLabel: 'BED-002',
                ward: 'General Medicine',
                floor: 'Floor 1',
                roomTypeId: 1,
                roomType: 'General Ward',
                roomRate: 2000,
                amenities: []
            },
            tariffStaySegment: {
                roomId: 12,
                roomNumber: 'GM-102',
                bedId: 22,
                bedLabel: 'BED-002',
                roomTypeId: 1,
                roomTypeName: 'General Ward',
                roomTypeRate: 2000,
                fromDateUtc: '2026-12-22',
                toDateUtc: null
            },
            admissionDate: '2026-12-22',
            expectedDischarge: '2026-12-25',
            meals: {
                dietaryPreferences: [],
                foodAllergies: '',
                breakfast: { main: '', side: '', beverage: '' },
                lunch: { main: '', side: '', beverage: '' },
                dinner: { main: '', side: '', beverage: '' },
                notes: ''
            },
            services: {
                clinical: [],
                hospitality: [],
                priority: 'Normal',
                careNotes: ''
            },
            submittedAtUtc: '2026-12-22T09:00:00Z',
            isLocalFallback: true
        },
        {
            requestId: 'REQ-2',
            reservationId: 102,
            hospitalId: 1,
            associateId: 10,
            createdByUserId: 'u-1',
            patient: {
                id: 'p-2',
                patientId: 502,
                mrn: 'MRN-200',
                firstName: 'Karthik',
                lastName: 'Nair',
                dob: '1985-05-05',
                gender: 'Male',
                phone: '8888888888',
                insurance: 'CGHS',
                memberId: 'M-2'
            },
            sourceType: 1,
            sourceLabel: 'Appointment',
            sourceId: 77,
            status: 1,
            statusLabel: 'Reserved',
            room: {
                roomUnitId: 2,
                unitCode: 'GM',
                roomId: 13,
                roomNumber: 'GM-103',
                bedId: 23,
                bedLabel: 'BED-001',
                ward: 'General Medicine',
                floor: 'Floor 1',
                roomTypeId: 1,
                roomType: 'General Ward',
                roomRate: 2000,
                amenities: []
            },
            tariffStaySegment: {
                roomId: 13,
                roomNumber: 'GM-103',
                bedId: 23,
                bedLabel: 'BED-001',
                roomTypeId: 1,
                roomTypeName: 'General Ward',
                roomTypeRate: 2000,
                fromDateUtc: '2026-12-22',
                toDateUtc: null
            },
            admissionDate: '2026-12-22',
            expectedDischarge: '2026-12-26',
            meals: {
                dietaryPreferences: [],
                foodAllergies: '',
                breakfast: { main: '', side: '', beverage: '' },
                lunch: { main: '', side: '', beverage: '' },
                dinner: { main: '', side: '', beverage: '' },
                notes: ''
            },
            services: {
                clinical: [],
                hospitality: [],
                priority: 'Normal',
                careNotes: ''
            },
            submittedAtUtc: '2026-12-22T10:00:00Z',
            isLocalFallback: true
        }
    ];

    beforeEach(async () => {
        serviceMock = {
            resolveAuthenticatedActor: jest.fn().mockReturnValue({
                hospitalId: 1,
                associateId: 10,
                userId: 'u-1'
            }),
            getReservationHistory: jest.fn().mockReturnValue(
                of({ records: sampleRecords, isLocalFallback: true })
            ),
            cancelRoomReservation: jest.fn().mockReturnValue(
                of({
                    isSuccess: true,
                    reservationId: 102,
                    status: 2 as const,
                    statusLabel: 'Cancelled',
                    cancelledAtUtc: '2026-12-22T11:00:00Z',
                    responseMessage: 'Room reservation cancelled.',
                    isLocalFallback: true
                })
            )
        };

        await TestBed.configureTestingModule({
            imports: [RoomReservationHistoryComponent, RouterTestingModule],
            providers: [{ provide: RoomReservationService, useValue: serviceMock }]
        }).compileComponents();

        fixture = TestBed.createComponent(RoomReservationHistoryComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('loads and displays reservation counts by status', () => {
        expect(component.counts).toEqual({
            total: 2,
            active: 1,
            planning: 1,
            cancelled: 0
        });
    });

    it('filters records by search query and status', () => {
        component.searchQuery = 'MRN-200';
        expect(component.filteredRecords.length).toBe(1);
        expect(component.filteredRecords[0].requestId).toBe('REQ-2');

        component.searchQuery = '';
        component.statusFilter = 'planning';
        expect(component.filteredRecords.length).toBe(1);
        expect(component.filteredRecords[0].requestId).toBe('REQ-1');
    });

    it('requires a reason before confirming cancellation', () => {
        component.openCancelModal(sampleRecords[1]);
        component.cancelReason = '   ';
        component.confirmCancelReservation();

        expect(component.cancelValidationError).toContain('reason');
        expect(serviceMock.cancelRoomReservation).not.toHaveBeenCalled();
    });

    it('cancels a reservation and updates status to Cancelled', () => {
        component.openCancelModal(sampleRecords[1]);
        component.cancelReason = 'Patient discharged early';
        component.confirmCancelReservation();

        expect(serviceMock.cancelRoomReservation).toHaveBeenCalledWith(
            expect.objectContaining({
                reservationId: 102,
                requestId: 'REQ-2',
                reason: 'Patient discharged early'
            })
        );
        const updated = component.records.find(r => r.requestId === 'REQ-2');
        expect(updated?.status).toBe(2);
        expect(updated?.statusLabel).toBe('Cancelled');
        expect(component.counts.cancelled).toBe(1);
    });
});