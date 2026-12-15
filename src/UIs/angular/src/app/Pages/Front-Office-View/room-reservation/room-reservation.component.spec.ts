import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoomReservationComponent } from './room-reservation.component';

describe('RoomReservationComponent', () => {
    let component: RoomReservationComponent;
    let fixture: ComponentFixture<RoomReservationComponent>;
    let httpMock: HttpTestingController;

    beforeEach(async () => {
        localStorage.clear();
        sessionStorage.clear();
        window.scrollTo = jest.fn();

        await TestBed.configureTestingModule({
            imports: [RoomReservationComponent],
            providers: [provideHttpClient(), provideHttpClientTesting()],
        }).compileComponents();

        fixture = TestBed.createComponent(RoomReservationComponent);
        component = fixture.componentInstance;
        httpMock = TestBed.inject(HttpTestingController);
        fixture.detectChanges();
        await fixture.whenStable();
    });

    afterEach(() => {
        httpMock.verify();
        localStorage.clear();
        sessionStorage.clear();
    });

    it('should create and initialize on step 1 with verified baseline room and bed options', () => {
        expect(component).toBeTruthy();
        expect(component.currentStep).toBe(1);
        expect(component.availableRooms.some((r) => r.roomNumber === 'DEMO-GW-01')).toBe(true);
        expect(component.availableBeds.some((b) => b.bedId === 39)).toBe(true);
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
        expect(component.submittedRoomBedSummary).toContain('DEMO-GW-01');
        expect(component.submittedRoomBedSummary).toContain('BED-007');
        expect(component.submittedTariffSummary).toBe('₹2000.00 / day');
    });
});