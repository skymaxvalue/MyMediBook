import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RoomReservationComponent } from './room-reservation.component';

describe('RoomReservationComponent', () => {
    let component: RoomReservationComponent;
    let fixture: ComponentFixture<RoomReservationComponent>;

    beforeEach(async () => {
        localStorage.clear();
        sessionStorage.clear();
        jest.spyOn(window, 'scrollTo').mockImplementation(() => { });

        await TestBed.configureTestingModule({
            imports: [RoomReservationComponent],
            providers: [provideHttpClient(), provideHttpClientTesting()]
        }).compileComponents();

        fixture = TestBed.createComponent(RoomReservationComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
        await fixture.whenStable();
    });

    afterEach(() => {
        jest.restoreAllMocks();
        localStorage.clear();
        sessionStorage.clear();
    });

    it('should auto-select a valid available bed and allow advancing from Step 2 to Step 3', () => {
        component.selectPatient(component.patients[0]);
        component.roomReservationForm.patchValue({
            sourceType: 4,
            sourceId: '10',
            admissionDate: '2026-12-18'
        });
        component.onSourceTypeChange();
        component.nextStep();
        expect(component.currentStep).toBe(2);
        expect(component.selectedRoom?.roomNumber).toBe('GM-701');
        expect(component.selectedBed?.bedId).toBe(32);

        component.nextStep();
        expect(component.currentStep).toBe(3);
        expect(component.validationMessage).toBe('');
    });

    it('should clear stale bed/tariff values and block Step 3 when a tier has 0 rooms or 0 available beds', () => {
        component.availableRooms = component.availableRooms.filter(r => r.roomTypeName !== 'Suite');
        component.roomReservationForm.patchValue({ roomType: 'Suite' });
        component.onRoomTypeChange();

        expect(component.selectedRoom).toBeNull();
        expect(component.effectiveRoomTariff).toBe(0);
        expect(component.wardFloorDisplay).toBe('—');
        expect(component.roomReservationForm.get('bedId')?.value).toBeNull();

        component.currentStep = 2;
        component.nextStep();
        expect(component.currentStep).toBe(2);
        expect(component.validationMessage).toContain('No rooms are available');

        component.availableRooms = [
            {
                roomId: 9,
                hospitalId: 1,
                wardId: 2,
                wardName: 'Cardiology',
                departmentId: 2,
                roomUnitId: 5,
                unitCode: 'CARDIOLOGY-UNIT',
                roomTypeId: 5,
                roomTypeName: 'Suite',
                roomNumber: 'CA-204',
                floor: '2nd Floor',
                roomRate: 4000,
                isActive: true
            }
        ];
        component.availableBeds = [];
        component.onRoomTypeChange();
        component.nextStep();
        expect(component.currentStep).toBe(2);
        expect(component.validationMessage).toContain('No available beds');
    });

    it('should sync ward unit on Suite selection (CA-204) and keep all 15 additional services deduplicated', () => {
        expect(component.hospitalAdditionalServices.length).toBe(15);

        component.availableRooms = component.availableRooms.map(room =>
            room.roomNumber === 'CA-204'
                ? { ...room, roomUnitId: 5, unitCode: 'CARDIOLOGY-UNIT' }
                : room
        );

        component.roomReservationForm.patchValue({ roomType: 'Suite' });
        component.onRoomTypeChange();

        expect(component.selectedRoom?.roomNumber).toBe('CA-204');
        expect(component.selectedRoom?.roomUnitId).toBe(5);
        expect(component.roomReservationForm.get('roomUnitId')?.value).toBe(5);
        expect(component.getAdditionalServicesByCategory('Room').map(s => s.serviceCode)).not.toContain('ADDL-TV');
        expect(component.getAdditionalServicesByCategory('Services').map(s => s.serviceCode)).not.toContain('ADDL-WIFI');
    });

    it('should reset selected additional services and quantities when switching room tiers', () => {
        const pillow = component.hospitalAdditionalServices.find(s => s.serviceCode === 'ADDL-PIL-BLNK')!;
        component.toggleAdditionalService(pillow);
        component.updateAdditionalServiceQuantity(pillow.additionalServiceId, 2);
        expect(component.additionalServicesSubtotal).toBe(300);

        component.roomReservationForm.patchValue({ roomType: 'Semi-Private' });
        component.onRoomTypeChange();

        expect(component.selectedAdditionalServices).toEqual([]);
        expect(component.additionalServicesSubtotal).toBe(0);
    });

    it('should not render the removed internal helper note under Included Room-Tier Amenities', () => {
        component.currentStep = 2;
        fixture.detectChanges();
        const text = fixture.nativeElement.textContent as string;
        expect(text).toContain('Included Room-Tier Amenities');
        expect(text).not.toContain('Optional add-ons are managed below in the hospital catalog without duplicate items.');
    });

    it('should support Once daily, Twice daily (rejecting duplicate slots), and On request housekeeping modes', () => {
        component.currentStep = 2;
        component.roomReservationForm.patchValue({
            cleaningFrequency: 'Twice daily',
            cleaningTime: 'Morning (8–11 AM)',
            cleaningTimeSecondary: 'Morning (8–11 AM)'
        });
        component.onCleaningFrequencyChange();
        expect(component.roomReservationForm.get('cleaningTimeSecondary')?.value).not.toBe('Morning (8–11 AM)');

        component.roomReservationForm.patchValue({
            cleaningTime: 'Afternoon (1–4 PM)',
            cleaningTimeSecondary: 'Afternoon (1–4 PM)'
        });
        expect(component.validateHousekeepingSchedule()).toBe(false);
        expect(component.housekeepingValidationMessage).toContain('different');

        component.roomReservationForm.patchValue({ cleaningFrequency: 'On request' });
        component.onCleaningFrequencyChange();
        expect(component.roomReservationForm.get('cleaningTime')?.disabled).toBe(true);
        expect(component.roomReservationForm.get('cleaningTimeSecondary')?.disabled).toBe(true);
        expect(component.roomReservationForm.get('cleaningTime')?.value).toBe('');
        expect(component.roomReservationForm.get('cleaningTimeSecondary')?.value).toBe('');
    });
});