import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoomReservationComponent } from './room-reservation.component';

const room = (roomId: number, roomNumber: string, roomTypeId: number, roomTypeName: string, dailyRate: number) => ({
    roomId, roomNumber, roomTypeId, roomTypeName, dailyRate, wardId: 1, wardName: 'General Medicine', floor: 1
});

const bed = (bedId: number, roomId: number, bedLabel: string, extra: Record<string, unknown> = {}) => ({
    bedId, roomId, bedLabel, status: 'Available', maintenanceStatus: 0, cleaningStatus: 0,
    isActive: true, reservedForAdmissionId: null, ...extra
});

// Shape of RoomManagement/GetHospitalRoomAvailableBeds (HospitalRoomAvailableBedsModel)
const AVAILABLE_ROOMS_RESPONSE = {
    rooms: [room(30, 'GW-01', 1, 'General Ward', 2000), room(3, 'GM-103', 2, 'Semi-Private', 3000)],
    beds: [
        bed(39, 30, 'BED-007'), bed(40, 30, 'BED-008'), bed(41, 30, 'BED-009'),
        bed(13, 3, 'BED-001'),
        { ...bed(14, 3, 'BED-002'), reservedForAdmissionId: undefined, ReservedForAdmissionId: 812 }
    ],
    amenities: []
};

describe('RoomReservationComponent', () => {
    let component: RoomReservationComponent;
    let fixture: ComponentFixture<RoomReservationComponent>;
    let httpMock: HttpTestingController;

    beforeEach(async () => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('user', JSON.stringify({ activeHospitalId: 1, refId: 7, userId: 'user-7' }));
        window.scrollTo = jest.fn();

        await TestBed.configureTestingModule({
            imports: [RoomReservationComponent],
            providers: [provideHttpClient(), provideHttpClientTesting()],
        }).compileComponents();

        fixture = TestBed.createComponent(RoomReservationComponent);
        component = fixture.componentInstance;
        httpMock = TestBed.inject(HttpTestingController);
        fixture.detectChanges();

        httpMock
            .expectOne(r => r.url.endsWith('RoomManagement/GetHospitalRoomAvailableBeds'))
            .flush(AVAILABLE_ROOMS_RESPONSE);

        await fixture.whenStable();
    });

    afterEach(() => {
        httpMock.verify();
        localStorage.clear();
        sessionStorage.clear();
    });

    it('should create on step 1 with rooms and beds from the API and the logged-in actor', () => {
        expect(component).toBeTruthy();
        expect(component.currentStep).toBe(1);
        expect(component.availableRooms.some((r) => r.roomNumber === 'GW-01')).toBe(true);
        expect(component.availableBeds.some((b) => b.bedId === 39)).toBe(true);
        expect(component.actorContext).toEqual({ hospitalId: 1, associateId: 7, userId: 'user-7' });
        expect(component.roomUnits.map((u) => u.unitName)).toEqual(['General Medicine']);
    });

    it('should not offer a bed reserved via PascalCase ReservedForAdmissionId', () => {
        component.roomReservationForm.patchValue({ roomType: 'Semi-Private' });
        component.onRoomTypeChange();
        expect(component.filteredBedsForSelectedRoom.map((b) => b.bedId)).toEqual([13]);
    });

    it('should not fall back to a room of another type', () => {
        component.roomReservationForm.patchValue({ roomType: 'Suite' });
        component.onRoomTypeChange();
        expect(component.filteredRoomsForSelection).toEqual([]);
        expect(component.roomReservationForm.get('roomId')?.value).toBeNull();
        expect(component.roomReservationForm.get('bedId')?.value).toBeNull();
    });

    it('should enforce sourceType 1..4 required positive sourceId and disable sourceId for sourceType 5 Manual', () => {
        component.roomReservationForm.patchValue({ sourceType: 3 });
        component.onSourceTypeChange();

        const sourceIdControl = component.roomReservationForm.get('sourceId');
        expect(sourceIdControl?.enabled).toBe(true);
        expect(sourceIdControl?.valid).toBe(false);

        sourceIdControl?.setValue('3');
        expect(sourceIdControl?.valid).toBe(true);

        component.roomReservationForm.patchValue({ sourceType: 5 });
        component.onSourceTypeChange();

        expect(sourceIdControl?.disabled).toBe(true);
        expect(sourceIdControl?.value).toBe('');
        expect(component.selectedSourceOption.initialStatus).toBe(0);
    });

    it('should block advancing past step 1 without a selected patient, sourceId, and admissionDate', () => {
        component.nextStep();
        expect(component.currentStep).toBe(1);
        expect(component.validationMessage).toContain('patient');

        component.selectPatient(component.patients[0]);
        component.roomReservationForm.patchValue({
            sourceType: 4,
            sourceId: '10',
            admissionDate: '2026-12-16',
        });
        component.onSourceTypeChange();

        component.nextStep();
        expect(component.currentStep).toBe(2);
    });

    it('should update room tariff and bed options when switching room types and persist drafts', () => {
        component.selectPatient(component.patients[0]);
        component.roomReservationForm.patchValue({
            sourceType: 4,
            sourceId: '10',
            admissionDate: '2026-12-16',
        });
        component.nextStep();
        expect(component.currentStep).toBe(2);

        component.roomReservationForm.patchValue({ roomType: 'Semi-Private' });
        component.onRoomTypeChange();

        expect(component.selectedRoom?.roomNumber).toBe('GM-103');
        expect(component.effectiveRoomTariff).toBe(3000.0);
        expect(component.selectedBed?.bedId).toBe(13);

        component.saveDraft();
        expect(component.showDraftModal).toBe(true);
        expect(localStorage.getItem(component.draftStorageKey)).toBeTruthy();
    });

    it('should require all consents on step 5 and record tariff stay segment on confirmation', () => {
        component.selectPatient(component.patients[0]);
        component.roomReservationForm.patchValue({
            sourceType: 5,
            admissionDate: '2026-12-16',
            expectedDischarge: '2026-12-19',
            roomType: 'General Ward',
            roomId: 30,
            bedId: 39,
        });
        component.onSourceTypeChange();

        component.goToStep(5);
        component.nextStep();
        expect(component.showSubmitModal).toBe(false);
        expect(component.validationMessage).toContain('consent');

        component.roomReservationForm.patchValue({
            consentAccurate: true,
            consentArrangements: true,
            consentAuthorize: true,
        });

        component.nextStep();

        const req = httpMock.expectOne((r) => r.method === 'POST');
        req.flush({
            isSuccess: true,
            reservationId: 101,
            reservationCode: 'RSV-TEST01',
            responseMessage: 'Room reservation confirmed.',
        });
        fixture.detectChanges();

        expect(component.showSubmitModal).toBe(true);
        expect(component.submittedRoomBedSummary).toContain('GW-01');
        expect(component.submittedRoomBedSummary).toContain('BED-007');
        expect(component.submittedTariffSummary).toBe('₹2000.00 / day');
    });

    const fillToConfirm = () => {
        component.selectPatient(component.patients[0]);
        component.roomReservationForm.patchValue({
            sourceType: 5,
            admissionDate: '2026-12-16',
            roomType: 'General Ward',
            roomId: 30,
            bedId: 39,
            consentAccurate: true,
            consentArrangements: true,
            consentAuthorize: true,
        });
        component.onSourceTypeChange();
        component.goToStep(5);
        component.nextStep();
    };

    it('should show an error and keep the draft when the reservation POST fails', () => {
        fillToConfirm();
        httpMock
            .expectOne((r) => r.method === 'POST')
            .flush({ responseMessage: 'Bed already reserved' }, { status: 409, statusText: 'Conflict' });

        expect(component.showSubmitModal).toBe(false);
        expect(component.isSubmitting).toBe(false);
        expect(component.validationMessage).toBe('Bed already reserved');
        expect(localStorage.getItem(component.draftStorageKey)).toBeTruthy();
        expect(localStorage.getItem(component.submittedStorageKey)).toBeNull();
    });

    it('should not confirm when the API returns isSuccess false', () => {
        fillToConfirm();
        httpMock
            .expectOne((r) => r.method === 'POST')
            .flush({ isSuccess: false, responseMessage: 'Bed not available' });

        expect(component.showSubmitModal).toBe(false);
        expect(component.validationMessage).toBe('Bed not available');
        expect(localStorage.getItem(component.submittedStorageKey)).toBeNull();
    });
});
