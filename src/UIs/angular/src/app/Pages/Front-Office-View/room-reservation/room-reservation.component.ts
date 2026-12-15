import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import {
    AbstractControl,
    FormBuilder,
    FormGroup,
    ReactiveFormsModule,
    ValidationErrors,
    Validators
} from '@angular/forms';

import {
    AuthenticatedActorContext,
    AvailableBedOption,
    AvailableRoomOption,
    CreateRoomReservationApiPayload,
    ReservationSelectableChip,
    ReservationSourceOption,
    ReservationSourceType,
    ReservationStatus,
    RoomReservationDraft,
    RoomReservationPatient,
    RoomTariffStaySegment,
    RoomTypeCardOption,
    RoomUnitOption,
    SubmittedRoomReservationRecord
} from '../../../core/Models/room-reservation/room-reservation.model';
import { RoomReservationService } from '../../../core/Services/room-reservation/room-reservation.service';

@Component({
    selector: 'app-room-reservation',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './room-reservation.component.html',
    styleUrl: './room-reservation.component.css'
})
export class RoomReservationComponent implements OnInit {
    // =========================================================
    // CONSTANTS
    // =========================================================

    readonly totalSteps = 5;

    readonly patientsStorageKey = 'roomReservationPatients_v1';
    readonly draftStorageKey = 'roomReservationDraft_v1';
    readonly submittedStorageKey = 'roomReservationSubmitted_v1';

    // =========================================================
    // STATE
    // =========================================================

    currentStep = 1;
    isSubmitting = false;
    validationMessage = '';
    submissionNotice = '';

    actorContext: AuthenticatedActorContext = {
        hospitalId: null,
        associateId: null,
        userId: null
    };

    requestReferenceCode = '';

    // =========================================================
    // PATIENT
    // =========================================================

    selectedPatient: RoomReservationPatient | null = null;
    patients: RoomReservationPatient[] = [];
    filteredPatients: RoomReservationPatient[] = [];
    showPatientResults = false;

    // =========================================================
    // ROOMS, UNITS & BEDS
    // =========================================================

    roomUnits: RoomUnitOption[] = [];
    availableRooms: AvailableRoomOption[] = [];
    availableBeds: AvailableBedOption[] = [];

    // =========================================================
    // MODALS
    // =========================================================

    showDraftModal = false;
    showSubmitModal = false;

    submittedRequestId = '';
    submittedAt = '';
    submittedStatusLabel = 'Reserved';
    submittedRoomBedSummary = '';
    submittedTariffSummary = '';

    // =========================================================
    // FORMS
    // =========================================================

    patientSearchForm!: FormGroup;
    roomReservationForm!: FormGroup;

    // =========================================================
    // SOURCE TYPES (ALIGNED WITH CK_RoomReservation_SourceType 1..5)
    // =========================================================

    readonly reservationSources: ReservationSourceOption[] = [
        {
            value: 1,
            label: '1 · Appointment',
            sourceIdLabel: 'Appointment ID *',
            requiresSourceId: true,
            initialStatus: 1,
            description: 'Reserves an available bed for a scheduled outpatient appointment (Status = 1 Reserved).'
        },
        {
            value: 2,
            label: '2 · Emergency',
            sourceIdLabel: 'Emergency Admission ID *',
            requiresSourceId: true,
            initialStatus: 1,
            description: 'Intra-hospital emergency bed reservation linked to an active Emergency AdmissionId.'
        },
        {
            value: 3,
            label: '3 · Transfer (Intra-Hospital)',
            sourceIdLabel: 'Intra-Hospital Admission ID *',
            requiresSourceId: true,
            initialStatus: 1,
            description: 'Same-hospital ward/room transfer only. Cross-hospital transfers must be processed as a discharge.'
        },
        {
            value: 4,
            label: '4 · Direct Admission',
            sourceIdLabel: 'Direct Admission ID *',
            requiresSourceId: true,
            initialStatus: 1,
            description: 'Pre-allocation bed hold for a Direct inpatient admission (Status = 1 Reserved).'
        },
        {
            value: 5,
            label: '5 · Manual Planning',
            sourceIdLabel: 'Source ID (Not Applicable)',
            requiresSourceId: false,
            initialStatus: 0,
            description: 'Manual planning hold (SourceId = NULL, initial Status = 0) without locking physical bed availability.'
        }
    ];

    // =========================================================
    // ROOM TYPES (ALIGNED WITH APPROVED 2000 / 3000 / 4000 TIERS)
    // =========================================================

    readonly roomTypes: RoomTypeCardOption[] = [
        {
            roomTypeId: 1,
            value: 'General Ward',
            title: 'General Ward',
            description: 'Shared ward · ₹2,000/day',
            defaultRate: 2000.0,
            image: '/assets/images/front-office/images/ic-users-blue.png'
        },
        {
            roomTypeId: 2,
            value: 'Semi-Private',
            title: 'Semi-Private',
            description: '2-bed partition · ₹3,000/day',
            defaultRate: 3000.0,
            image: '/assets/images/front-office/images/ic-users-blue.png'
        },
        {
            roomTypeId: 3,
            value: 'Private',
            title: 'Private',
            description: 'Single occupancy · ₹3,000/day',
            defaultRate: 3000.0,
            image: '/assets/images/front-office/images/ic-user-blue.png'
        },
        {
            roomTypeId: 5,
            value: 'Suite',
            title: 'Suite',
            description: 'VIP · lounge area · ₹4,000/day',
            defaultRate: 4000.0,
            image: '/assets/images/front-office/images/ic-crown-blue.png'
        }
    ];

    // =========================================================
    // AMENITIES
    // =========================================================

    readonly amenities: ReservationSelectableChip[] = [
        {
            label: 'Wi-Fi access',
            value: 'Wi-Fi',
            image: '/assets/images/front-office/images/ic-wifi.png',
            data_Ic: 'wifi'
        },
        {
            label: 'Television',
            value: 'TV',
            image: '/assets/images/front-office/images/ic-tv.png',
            data_Ic: 'tv'
        },
        {
            label: 'Mini refrigerator',
            value: 'Refrigerator',
            image: '/assets/images/front-office/images/ic-fridge.png',
            data_Ic: 'fridge'
        },
        {
            label: 'Recliner chair',
            value: 'Recliner',
            image: '/assets/images/front-office/images/ic-chair.png',
            data_Ic: 'chair'
        },
        {
            label: 'Telephone',
            value: 'Telephone',
            image: '/assets/images/front-office/images/ic-phone.png',
            data_Ic: 'phone'
        },
        {
            label: 'Bedside lamp',
            value: 'Bedside Lamp',
            image: '/assets/images/front-office/images/ic-lamp.png',
            data_Ic: 'lamp'
        },
        {
            label: 'Visitor chair',
            value: 'Visitor Chair',
            image: '/assets/images/front-office/images/ic-chair.png',
            data_Ic: 'chair'
        },
        {
            label: 'Extra storage',
            value: 'Extra Storage',
            image: '/assets/images/front-office/images/ic-plug.png',
            data_Ic: 'plug'
        }
    ];

    private readonly roomAmenityMap: Record<string, string[]> = {
        'General Ward': ['Wi-Fi', 'TV'],
        'Semi-Private': ['Wi-Fi', 'TV', 'Recliner'],
        Private: ['Wi-Fi', 'TV', 'Refrigerator', 'Recliner'],
        Suite: ['Wi-Fi', 'TV', 'Refrigerator', 'Recliner', 'Telephone', 'Bedside Lamp']
    };

    // =========================================================
    // DIETARY OPTIONS
    // =========================================================

    readonly dietaryOptions: ReservationSelectableChip[] = [
        {
            label: 'Low Sodium',
            value: 'Low Sodium',
            image: '/assets/images/front-office/images/ic-salt.png',
            data_Ic: 'salt'
        },
        {
            label: 'Diabetic',
            value: 'Diabetic',
            image: '/assets/images/front-office/images/ic-drop.png',
            data_Ic: 'drop'
        },
        {
            label: 'Halal',
            value: 'Halal',
            image: '/assets/images/front-office/images/ic-moon.png',
            data_Ic: 'moon'
        },
        {
            label: 'Vegetarian',
            value: 'Vegetarian',
            image: '/assets/images/front-office/images/ic-leaf.png',
            data_Ic: 'leaf'
        },
        {
            label: 'Gluten Free',
            value: 'Gluten Free',
            image: '/assets/images/front-office/images/ic-wheat.png',
            data_Ic: 'wheat'
        },
        {
            label: 'NPO (Nil per os)',
            value: 'NPO',
            image: '/assets/images/front-office/images/ic-npo.png',
            data_Ic: 'npo'
        },
        {
            label: 'Renal Diet',
            value: 'Renal diet',
            image: '/assets/images/front-office/images/ic-kidney.png',
            data_Ic: 'kidney'
        },
        {
            label: 'Heart healthy',
            value: 'Heart healthy',
            image: '/assets/images/front-office/images/ic-heart.png',
            data_Ic: 'heart'
        }
    ];

    // =========================================================
    // CLINICAL & HOSPITALITY SERVICES
    // =========================================================

    readonly clinicalServices: ReservationSelectableChip[] = [
        {
            value: 'IV check',
            label: 'IV check',
            image: '/assets/images/front-office/images/ic-iv.png',
            data_Ic: 'iv'
        },
        {
            value: 'Vital signs',
            label: 'Vital signs',
            image: '/assets/images/front-office/images/ic-pulse.png',
            data_Ic: 'pulse'
        },
        {
            value: 'Medication assistance',
            label: 'Medication assistance',
            image: '/assets/images/front-office/images/ic-pill.png',
            data_Ic: 'pill'
        },
        {
            value: 'Mobility assistance',
            label: 'Mobility assistance',
            image: '/assets/images/front-office/images/ic-access.png',
            data_Ic: 'access'
        },
        {
            value: 'Wound care',
            label: 'Wound care',
            image: '/assets/images/front-office/images/ic-bandage.png',
            data_Ic: 'bandage'
        },
        {
            value: 'Respiratory therapy',
            label: 'Respiratory therapy',
            image: '/assets/images/front-office/images/ic-lungs.png',
            data_Ic: 'lungs'
        },
        {
            value: 'Other',
            label: 'Other (specify)',
            image: '/assets/images/front-office/images/ic-file.png',
            data_Ic: 'file'
        }
    ];

    readonly hospitalityServices: ReservationSelectableChip[] = [
        {
            value: 'Linen change',
            label: 'Linen Change',
            image: '/assets/images/front-office/images/ic-layers.png',
            data_Ic: 'layers'
        },
        {
            value: 'Bathing Assistance',
            label: 'Bathing Assistance',
            image: '/assets/images/front-office/images/ic-shower.png',
            data_Ic: 'shower'
        },
        {
            value: 'Entertainment',
            label: 'Entertainment',
            image: '/assets/images/front-office/images/ic-monitor.png',
            data_Ic: 'monitor'
        },
        {
            value: 'Chaplain visit',
            label: 'Chaplain Visit',
            image: '/assets/images/front-office/images/ic-cross.png',
            data_Ic: 'cross'
        },
        {
            value: 'Newspaper delivery',
            label: 'Newspaper Delivery',
            image: '/assets/images/front-office/images/ic-news.png',
            data_Ic: 'news'
        },
        {
            value: 'Family lounge access',
            label: 'Family Lounge Access',
            image: '/assets/images/front-office/images/ic-users.png',
            data_Ic: 'users'
        }
    ];

    readonly priorityLevels: ReservationSelectableChip[] = [
        {
            value: 'Routine',
            label: 'Routine',
            image: '/assets/images/front-office/images/ic-clock.png',
            data_Ic: 'clock'
        },
        {
            value: 'Urgent',
            label: 'Urgent',
            image: '/assets/images/front-office/images/ic-warn.png',
            data_Ic: 'warn'
        },
        {
            value: 'Immediate',
            label: 'Immediate',
            image: '/assets/images/front-office/images/ic-siren.png',
            data_Ic: 'siren'
        }
    ];

    // =========================================================
    // CONSTRUCTOR & LIFECYCLE
    // =========================================================

    constructor(
        private fb: FormBuilder,
        private roomReservationService: RoomReservationService
    ) { }

    ngOnInit(): void {
        this.actorContext = this.roomReservationService.resolveAuthenticatedActor();
        this.requestReferenceCode = this.buildReferenceCode();

        this.initializeForms();
        this.loadPatients();
        this.applyRoomDefaults('General Ward');
        this.loadRoomInventory();
        this.loadDraft();
        this.goToStep(1);
    }

    // =========================================================
    // FORM INITIALIZATION & SOURCE-TYPE RULES
    // =========================================================

    private initializeForms(): void {
        this.patientSearchForm = this.fb.group({
            lastName: [''],
            dob: [''],
            mobile: ['']
        });

        this.roomReservationForm = this.fb.group({
            sourceType: [4 as ReservationSourceType, Validators.required],
            sourceId: ['', [this.positiveIntegerValidator]],
            reservationReason: [''],

            admissionDate: ['', Validators.required],
            expectedDischarge: [''],

            patientContact: [''],
            emergencyName: [''],
            emergencyPhone: [''],

            attendingPhysician: [''],
            attendingPhysicianDepartment: [''],

            roomType: ['General Ward', Validators.required],
            roomUnitId: [null],
            roomId: [null, Validators.required],
            bedId: [null, Validators.required],
            amenities: [[]],

            cleaningTime: ['Early morning (6–8 AM)'],
            cleaningFrequency: ['Once daily'],
            housekeepingNotes: [''],

            dietaryPreferences: [[]],
            foodAllergies: [''],

            breakfastMain: ['Scrambled Eggs'],
            breakfastSide: ['Hash Browns'],
            breakfastBeverage: ['Orange Juice'],

            lunchMain: ['Grilled Chicken'],
            lunchSide: ['Steamed Vegetables'],
            lunchBeverage: ['Iced Tea'],

            dinnerMain: ['Baked Salmon'],
            dinnerSide: ['Rice Pilaf'],
            dinnerBeverage: ['Water'],

            foodNotes: [''],

            clinicalServices: [[]],
            hospitalityServices: [[]],

            priorityLevel: ['Routine'],
            careNotes: [''],

            consentAccurate: [false],
            consentArrangements: [false],
            consentAuthorize: [false]
        });

        this.syncSourceIdValidators(4);
    }

    private positiveIntegerValidator(control: AbstractControl): ValidationErrors | null {
        const raw = String(control.value ?? '').trim();
        if (!raw) {
            return null;
        }
        const parsed = Number(raw);
        if (!Number.isInteger(parsed) || parsed <= 0) {
            return { positiveInteger: true };
        }
        return null;
    }

    onSourceTypeChange(): void {
        this.validationMessage = '';
        const sourceType = Number(
            this.roomReservationForm.get('sourceType')?.value ?? 4
        ) as ReservationSourceType;

        this.syncSourceIdValidators(sourceType);
    }

    private syncSourceIdValidators(sourceType: ReservationSourceType): void {
        const sourceIdControl = this.roomReservationForm.get('sourceId');
        if (!sourceIdControl) {
            return;
        }

        if (sourceType === 5) {
            sourceIdControl.setValue('');
            sourceIdControl.disable({ emitEvent: false });
            sourceIdControl.clearValidators();
        } else {
            sourceIdControl.enable({ emitEvent: false });
            sourceIdControl.setValidators([
                Validators.required,
                this.positiveIntegerValidator
            ]);
        }
        sourceIdControl.updateValueAndValidity({ emitEvent: false });
    }

    // =========================================================
    // COMPUTED SOURCE, ROOM, BED & TARIFF GETTERS
    // =========================================================

    get selectedSourceOption(): ReservationSourceOption {
        const currentVal = Number(
            this.roomReservationForm?.get('sourceType')?.value ?? 4
        ) as ReservationSourceType;

        return (
            this.reservationSources.find(src => src.value === currentVal) ||
            this.reservationSources[3]
        );
    }

    get filteredRoomsForSelection(): AvailableRoomOption[] {
        const selectedType = String(
            this.roomReservationForm?.get('roomType')?.value || ''
        ).toLowerCase();
        const selectedUnitId = this.roomReservationForm?.get('roomUnitId')?.value;

        const sameType = this.availableRooms.filter(
            room => !selectedType || room.roomTypeName.toLowerCase() === selectedType
        );
        const sameTypeAndUnit = sameType.filter(
            room => !selectedUnitId || room.roomUnitId === Number(selectedUnitId)
        );

        // Never fall back to rooms of another type: the selected room type
        // drives the tariff and roomTypeId sent to the backend.
        return sameTypeAndUnit.length ? sameTypeAndUnit : sameType;
    }

    get filteredBedsForSelectedRoom(): AvailableBedOption[] {
        const selectedRoomId = Number(
            this.roomReservationForm?.get('roomId')?.value || 0
        );

        if (!selectedRoomId) {
            return [];
        }

        return this.availableBeds.filter(
            bed =>
                bed.roomId === selectedRoomId &&
                bed.isActive &&
                bed.status.trim().toLowerCase() === 'available' &&
                bed.maintenanceStatus === 0 &&
                bed.cleaningStatus === 0 &&
                bed.reservedForAdmissionId === null
        );
    }

    get selectedRoom(): AvailableRoomOption | null {
        const roomId = Number(this.roomReservationForm?.get('roomId')?.value || 0);
        return this.availableRooms.find(r => r.roomId === roomId) || null;
    }

    get selectedBed(): AvailableBedOption | null {
        const bedId = Number(this.roomReservationForm?.get('bedId')?.value || 0);
        return this.availableBeds.find(b => b.bedId === bedId) || null;
    }

    get selectedRoomUnit(): RoomUnitOption | null {
        const unitId = Number(
            this.roomReservationForm?.get('roomUnitId')?.value ||
            this.selectedRoom?.roomUnitId ||
            0
        );
        return this.roomUnits.find(u => u.roomUnitId === unitId) || null;
    }

    get effectiveRoomTariff(): number {
        if (this.selectedRoom && this.selectedRoom.roomRate > 0) {
            return this.selectedRoom.roomRate;
        }
        const roomType = String(
            this.roomReservationForm?.get('roomType')?.value || 'General Ward'
        );
        return this.roomReservationService.resolveDefaultTariffByRoomType(roomType);
    }

    get selectedDietaryPreferences(): string[] {
        return this.roomReservationForm?.get('dietaryPreferences')?.value || [];
    }

    get selectedClinicalServices(): string[] {
        return this.roomReservationForm?.get('clinicalServices')?.value || [];
    }

    get selectedHospitalityServices(): string[] {
        return this.roomReservationForm?.get('hospitalityServices')?.value || [];
    }

    // =========================================================
    // ROOM & BED INVENTORY LOADING
    // =========================================================

    private loadRoomInventory(): void {
        const hospitalId = this.actorContext.hospitalId;

        this.roomReservationService
            .getAvailableRoomsAndBeds(hospitalId)
            .subscribe(({ rooms, beds }) => {
                this.availableRooms = rooms;
                this.availableBeds = beds;
                this.roomUnits = this.roomReservationService.buildWardUnits(rooms, hospitalId);
                this.reconcileRoomAndBedSelection();
            });
    }

    private reconcileRoomAndBedSelection(): void {
        const candidates = this.filteredRoomsForSelection;
        if (!candidates.length) {
            this.roomReservationForm.patchValue(
                { roomId: null, bedId: null },
                { emitEvent: false }
            );
            return;
        }

        const currentRoomId = Number(this.roomReservationForm.get('roomId')?.value || 0);
        const chosenRoom =
            candidates.find(r => r.roomId === currentRoomId) || candidates[0];

        this.roomReservationForm.patchValue(
            {
                roomId: chosenRoom.roomId,
                roomUnitId: chosenRoom.roomUnitId
            },
            { emitEvent: false }
        );

        const eligibleBeds = this.filteredBedsForSelectedRoom;
        const currentBedId = Number(this.roomReservationForm.get('bedId')?.value || 0);
        const chosenBed =
            eligibleBeds.find(b => b.bedId === currentBedId) || eligibleBeds[0] || null;

        this.roomReservationForm.patchValue(
            {
                bedId: chosenBed ? chosenBed.bedId : null
            },
            { emitEvent: false }
        );
    }

    onRoomUnitChange(): void {
        this.reconcileRoomAndBedSelection();
    }

    onRoomSelectionChange(): void {
        const eligibleBeds = this.filteredBedsForSelectedRoom;
        const firstBed = eligibleBeds[0] || null;
        this.roomReservationForm.patchValue({
            bedId: firstBed ? firstBed.bedId : null
        });
    }

    // =========================================================
    // PATIENT DATA & SEARCH
    // =========================================================

    loadPatients(): void {
        try {
            const storedPatients = localStorage.getItem(this.patientsStorageKey);
            if (storedPatients) {
                this.patients = JSON.parse(storedPatients);
                return;
            }
        } catch {
            // Fallback to default local directory if storage is unavailable
        }

        this.patients = [
            {
                id: 'p1',
                patientId: 37,
                mrn: 'MRN-000037',
                firstName: 'Rajesh',
                lastName: 'Sharma',
                dob: '1985-04-15',
                gender: 'Male',
                phone: '9876543210',
                insurance: 'HealthCare Plus',
                memberId: 'HC-100037'
            },
            {
                id: 'p2',
                patientId: 26,
                mrn: 'MRN-000026',
                firstName: 'Kavya',
                lastName: 'Nair',
                dob: '1994-11-10',
                gender: 'Female',
                phone: '9876543212',
                insurance: 'Care Insurance',
                memberId: 'CI-100026'
            }
        ];

        try {
            localStorage.setItem(this.patientsStorageKey, JSON.stringify(this.patients));
        } catch {
            // Storage unavailable or full; keep the in-memory list
        }
    }

    searchPatients(): void {
        const search = this.patientSearchForm.value;
        const lastName = String(search.lastName || '').trim().toLowerCase();
        const dob = String(search.dob || '').trim();
        const mobile = String(search.mobile || '').trim();

        if (!lastName && !dob && !mobile) {
            this.filteredPatients = [];
            this.showPatientResults = false;
            return;
        }

        this.filteredPatients = this.patients.filter(patient => {
            const patientLastName = patient.lastName.toLowerCase();
            const patientPhone = patient.phone || '';

            const matchesMobile = mobile.length > 0 && patientPhone.includes(mobile);
            const matchesNameAndDob =
                lastName.length > 0 &&
                patientLastName.includes(lastName) &&
                (!dob || patient.dob === dob);

            return matchesMobile || matchesNameAndDob;
        });

        this.showPatientResults = true;
    }

    selectPatient(patient: RoomReservationPatient): void {
        this.validationMessage = '';
        this.selectedPatient = patient;

        this.patientSearchForm.patchValue({
            lastName: patient.lastName,
            dob: patient.dob,
            mobile: patient.phone
        });

        this.showPatientResults = false;

        this.roomReservationForm.patchValue({
            patientContact: patient.phone
        });
    }

    switchPatient(): void {
        this.selectedPatient = null;
        this.filteredPatients = [];
        this.showPatientResults = false;

        this.patientSearchForm.reset({
            lastName: '',
            dob: '',
            mobile: ''
        });
    }

    clearSearch(): void {
        this.patientSearchForm.reset({
            lastName: '',
            dob: '',
            mobile: ''
        });
        this.filteredPatients = [];
        this.showPatientResults = false;
    }

    // =========================================================
    // ROOM TYPE & AMENITIES
    // =========================================================

    applyRoomDefaults(roomType: string): void {
        const defaultAmenities = this.roomAmenityMap[roomType] || [];
        this.roomReservationForm.get('amenities')?.setValue([...defaultAmenities]);
    }

    onRoomTypeChange(): void {
        const roomType = String(
            this.roomReservationForm.get('roomType')?.value || 'General Ward'
        );
        this.applyRoomDefaults(roomType);
        this.reconcileRoomAndBedSelection();
    }

    isAmenitySelected(value: string): boolean {
        const selected: string[] =
            this.roomReservationForm.get('amenities')?.value || [];
        return selected.includes(value);
    }

    toggleAmenity(value: string): void {
        this.toggleArrayControlValue('amenities', value);
    }

    isDietSelected(value: string): boolean {
        const selected: string[] =
            this.roomReservationForm.get('dietaryPreferences')?.value || [];
        return selected.includes(value);
    }

    toggleDiet(value: string): void {
        this.toggleArrayControlValue('dietaryPreferences', value);
    }

    isClinicalServiceSelected(service: string): boolean {
        const selected: string[] =
            this.roomReservationForm.get('clinicalServices')?.value || [];
        return selected.includes(service);
    }

    toggleClinicalService(service: string): void {
        this.toggleArrayControlValue('clinicalServices', service);
    }

    isHospitalityServiceSelected(service: string): boolean {
        const selected: string[] =
            this.roomReservationForm.get('hospitalityServices')?.value || [];
        return selected.includes(service);
    }

    toggleHospitalityService(service: string): void {
        this.toggleArrayControlValue('hospitalityServices', service);
    }

    private toggleArrayControlValue(controlName: string, itemValue: string): void {
        const control = this.roomReservationForm.get(controlName);
        if (!control) {
            return;
        }
        const current: string[] = control.value || [];
        if (current.includes(itemValue)) {
            control.setValue(current.filter(item => item !== itemValue));
        } else {
            control.setValue([...current, itemValue]);
        }
    }

    // =========================================================
    // STEP NAVIGATION & VALIDATION
    // =========================================================

    nextStep(): void {
        this.validationMessage = '';

        if (this.currentStep === 1 && !this.validatePatientStep()) {
            return;
        }

        if (this.currentStep === 2 && !this.validateRoomStep()) {
            return;
        }

        if (this.currentStep < this.totalSteps) {
            this.saveStepData();
            this.currentStep++;
            this.scrollToTop();
            return;
        }

        this.submitRoomReservation();
    }

    private validatePatientStep(): boolean {
        if (!this.selectedPatient) {
            this.validationMessage = 'Please select a patient profile before continuing.';
            return false;
        }

        if (!this.selectedPatient.patientId) {
            this.validationMessage =
                'The selected patient has no registered Patient ID. Please select a registered patient.';
            return false;
        }

        const sourceType = Number(
            this.roomReservationForm.get('sourceType')?.value ?? 4
        ) as ReservationSourceType;
        const sourceIdControl = this.roomReservationForm.get('sourceId');

        if (sourceType !== 5) {
            sourceIdControl?.markAsTouched();
            if (!sourceIdControl?.valid) {
                this.validationMessage = `Please enter a valid positive numeric ${this.selectedSourceOption.sourceIdLabel.replace(' *', '')}.`;
                return false;
            }
        }

        const admissionDate = this.roomReservationForm.get('admissionDate');
        if (!admissionDate?.value) {
            admissionDate?.markAsTouched();
            this.validationMessage = 'Please select the admission date.';
            return false;
        }

        return true;
    }

    private validateRoomStep(): boolean {
        const roomControl = this.roomReservationForm.get('roomId');
        const bedControl = this.roomReservationForm.get('bedId');

        if (!roomControl?.value || !bedControl?.value) {
            roomControl?.markAsTouched();
            bedControl?.markAsTouched();
            this.validationMessage = 'Please select an active room and an available bed before continuing.';
            return false;
        }

        const bedId = Number(bedControl.value);
        if (!this.filteredBedsForSelectedRoom.some(bed => bed.bedId === bedId)) {
            this.validationMessage = 'The selected bed is no longer available. Please choose another bed.';
            return false;
        }

        return true;
    }

    previousStep(): void {
        this.validationMessage = '';
        if (this.currentStep > 1) {
            this.saveStepData();
            this.currentStep--;
            this.scrollToTop();
        }
    }

    goToStep(step: number): void {
        if (step < 1 || step > this.totalSteps) {
            return;
        }
        this.validationMessage = '';
        this.currentStep = step;
        this.scrollToTop();
    }

    // =========================================================
    // DRAFT PERSISTENCE
    // =========================================================

    saveStepData(): void {
        if (!this.roomReservationForm) {
            return;
        }

        const formValue = this.roomReservationForm.getRawValue();

        const draft: RoomReservationDraft = {
            patient: this.selectedPatient,
            sourceType: Number(formValue.sourceType ?? 4) as ReservationSourceType,
            sourceId: String(formValue.sourceId ?? ''),
            reservationReason: formValue.reservationReason || '',

            admissionDate: formValue.admissionDate || '',
            expectedDischarge: formValue.expectedDischarge || '',

            patientContact: formValue.patientContact || '',
            emergencyName: formValue.emergencyName || '',
            emergencyPhone: formValue.emergencyPhone || '',

            attendingPhysician: formValue.attendingPhysician || '',
            attendingPhysicianDepartment: formValue.attendingPhysicianDepartment || '',

            roomType: formValue.roomType || 'General Ward',
            roomUnitId: formValue.roomUnitId ?? null,
            roomId: formValue.roomId ?? null,
            bedId: formValue.bedId ?? null,
            amenities: formValue.amenities || [],

            cleaningTime: formValue.cleaningTime || '',
            cleaningFrequency: formValue.cleaningFrequency || '',
            housekeepingNotes: formValue.housekeepingNotes || '',

            dietaryPreferences: formValue.dietaryPreferences || [],
            foodAllergies: formValue.foodAllergies || '',

            breakfastMain: formValue.breakfastMain || '',
            breakfastSide: formValue.breakfastSide || '',
            breakfastBeverage: formValue.breakfastBeverage || '',

            lunchMain: formValue.lunchMain || '',
            lunchSide: formValue.lunchSide || '',
            lunchBeverage: formValue.lunchBeverage || '',

            dinnerMain: formValue.dinnerMain || '',
            dinnerSide: formValue.dinnerSide || '',
            dinnerBeverage: formValue.dinnerBeverage || '',

            foodNotes: formValue.foodNotes || '',

            clinicalServices: formValue.clinicalServices || [],
            hospitalityServices: formValue.hospitalityServices || [],

            priorityLevel: formValue.priorityLevel || 'Routine',
            careNotes: formValue.careNotes || '',

            consentAccurate: !!formValue.consentAccurate,
            consentArrangements: !!formValue.consentArrangements,
            consentAuthorize: !!formValue.consentAuthorize
        };

        localStorage.setItem(this.draftStorageKey, JSON.stringify(draft));
    }

    saveDraft(): void {
        this.saveStepData();
        this.showDraftModal = true;
    }

    loadDraft(): void {
        try {
            const storedDraft = localStorage.getItem(this.draftStorageKey);
            if (!storedDraft) {
                return;
            }

            const draft = JSON.parse(storedDraft) as Partial<RoomReservationDraft>;

            if (draft.patient) {
                this.selectedPatient = draft.patient;
                this.patientSearchForm.patchValue({
                    lastName: draft.patient.lastName,
                    dob: draft.patient.dob,
                    mobile: draft.patient.phone
                });
            }

            const sourceType = (draft.sourceType ?? 4) as ReservationSourceType;
            const roomType = draft.roomType || 'General Ward';

            this.roomReservationForm.patchValue({
                sourceType,
                sourceId: sourceType === 5 ? '' : draft.sourceId || '',
                reservationReason: draft.reservationReason || '',
                admissionDate: draft.admissionDate || '',
                expectedDischarge: draft.expectedDischarge || '',
                patientContact: draft.patientContact || draft.patient?.phone || '',
                emergencyName: draft.emergencyName || '',
                emergencyPhone: draft.emergencyPhone || '',
                attendingPhysician: draft.attendingPhysician || '',
                attendingPhysicianDepartment: draft.attendingPhysicianDepartment || '',
                roomType,
                roomUnitId: draft.roomUnitId ?? null,
                roomId: draft.roomId ?? null,
                bedId: draft.bedId ?? null,
                cleaningTime: draft.cleaningTime || 'Early morning (6–8 AM)',
                cleaningFrequency: draft.cleaningFrequency || 'Once daily',
                housekeepingNotes: draft.housekeepingNotes || '',
                dietaryPreferences: draft.dietaryPreferences || [],
                foodAllergies: draft.foodAllergies || '',
                breakfastMain: draft.breakfastMain || 'Scrambled Eggs',
                breakfastSide: draft.breakfastSide || 'Hash Browns',
                breakfastBeverage: draft.breakfastBeverage || 'Orange Juice',
                lunchMain: draft.lunchMain || 'Grilled Chicken',
                lunchSide: draft.lunchSide || 'Steamed Vegetables',
                lunchBeverage: draft.lunchBeverage || 'Iced Tea',
                dinnerMain: draft.dinnerMain || 'Baked Salmon',
                dinnerSide: draft.dinnerSide || 'Rice Pilaf',
                dinnerBeverage: draft.dinnerBeverage || 'Water',
                foodNotes: draft.foodNotes || '',
                clinicalServices: draft.clinicalServices || [],
                hospitalityServices: draft.hospitalityServices || [],
                priorityLevel: draft.priorityLevel || 'Routine',
                careNotes: draft.careNotes || '',
                consentAccurate: !!draft.consentAccurate,
                consentArrangements: !!draft.consentArrangements,
                consentAuthorize: !!draft.consentAuthorize
            });

            this.syncSourceIdValidators(sourceType);

            if (Array.isArray(draft.amenities)) {
                this.roomReservationForm.get('amenities')?.setValue([...draft.amenities]);
            } else {
                this.applyRoomDefaults(roomType);
            }

            this.reconcileRoomAndBedSelection();
            this.showPatientResults = false;
        } catch {
            // Ignore malformed draft payload
        }
    }

    closeDraftModal(): void {
        this.showDraftModal = false;
    }

    // =========================================================
    // SUBMIT RESERVATION
    // =========================================================

    submitRoomReservation(): void {
        this.validationMessage = '';

        if (!this.validatePatientStep()) {
            this.goToStep(1);
            return;
        }

        if (!this.validateRoomStep()) {
            this.goToStep(2);
            return;
        }

        const consentAccurate = !!this.roomReservationForm.get('consentAccurate')?.value;
        const consentArrangements = !!this.roomReservationForm.get('consentArrangements')?.value;
        const consentAuthorize = !!this.roomReservationForm.get('consentAuthorize')?.value;

        if (!consentAccurate || !consentArrangements || !consentAuthorize) {
            this.validationMessage =
                'Please accept all consent and authorization statements before confirming the reservation.';
            return;
        }

        if (this.isSubmitting) {
            return;
        }

        this.saveStepData();

        const formValue = this.roomReservationForm.getRawValue();
        const sourceType = Number(formValue.sourceType ?? 4) as ReservationSourceType;
        const parsedSourceId =
            sourceType === 5 ? null : Number(String(formValue.sourceId || '').trim());
        const initialStatus: ReservationStatus = sourceType === 5 ? 0 : 1;

        const nowUtcIso = new Date().toISOString();
        const fromDateUtc = formValue.admissionDate
            ? new Date(`${formValue.admissionDate}T00:00:00.000Z`).toISOString()
            : nowUtcIso;
        const toDateUtc = formValue.expectedDischarge
            ? new Date(`${formValue.expectedDischarge}T00:00:00.000Z`).toISOString()
            : null;

        const room = this.selectedRoom;
        const bed = this.selectedBed;
        const unit = this.selectedRoomUnit;
        const roomRate = this.effectiveRoomTariff;

        const apiPayload: CreateRoomReservationApiPayload = {
            hospitalId: this.actorContext.hospitalId,
            patientId: this.selectedPatient?.patientId ?? null,
            bedId: bed?.bedId ?? null,
            roomId: room?.roomId ?? null,
            roomUnitId: unit?.roomUnitId ?? room?.roomUnitId ?? null,
            roomTypeId: room?.roomTypeId ?? null,
            roomTypeRate: roomRate,
            sourceType,
            sourceId: parsedSourceId,
            status: initialStatus,
            admissionDate: formValue.admissionDate,
            expectedDischarge: formValue.expectedDischarge || null,
            fromDateUtc,
            toDateUtc,
            reason: String(formValue.reservationReason || '').trim() || null,
            associateId: this.actorContext.associateId,
            createdByUserId: this.actorContext.userId,
            createdOnUtc: nowUtcIso
        };

        this.isSubmitting = true;

        this.roomReservationService.createRoomReservation(apiPayload).subscribe({
            next: apiResult => {
                this.isSubmitting = false;

                if (!apiResult.isSuccess) {
                    this.validationMessage =
                        apiResult.responseMessage || 'The room reservation could not be created. Please try again.';
                    return;
                }

                const tariffStaySegment: RoomTariffStaySegment = {
                    allocationId: null,
                    previousAllocationId: null,
                    roomId: room?.roomId ?? 0,
                    roomNumber: room?.roomNumber || '—',
                    bedId: bed?.bedId ?? 0,
                    bedLabel: bed?.bedLabel || '—',
                    roomTypeId: room?.roomTypeId ?? 1,
                    roomTypeName: room?.roomTypeName || formValue.roomType,
                    roomTypeRate: roomRate,
                    previousRoomTypeRate: null,
                    fromDateUtc,
                    toDateUtc
                };

                const statusLabel =
                    initialStatus === 0 ? 'Manual Planning (Status 0)' : 'Reserved (Status 1)';

                const submittedRecord: SubmittedRoomReservationRecord = {
                    requestId: apiResult.reservationCode || this.requestReferenceCode,
                    reservationId: apiResult.reservationId,
                    hospitalId: this.actorContext.hospitalId,
                    associateId: this.actorContext.associateId,
                    createdByUserId: this.actorContext.userId,
                    patient: this.selectedPatient!,
                    sourceType,
                    sourceLabel: this.selectedSourceOption.label,
                    sourceId: parsedSourceId,
                    status: initialStatus,
                    statusLabel,
                    room: {
                        roomUnitId: unit?.roomUnitId ?? room?.roomUnitId ?? null,
                        unitCode: unit?.unitCode || room?.unitCode || 'GENERAL-WARD',
                        roomId: room?.roomId ?? null,
                        roomNumber: room?.roomNumber || '—',
                        bedId: bed?.bedId ?? null,
                        bedLabel: bed?.bedLabel || '—',
                        ward: room?.wardName || 'General Medicine',
                        floor: room?.floor || 'Ground Floor',
                        roomTypeId: room?.roomTypeId ?? null,
                        roomType: room?.roomTypeName || formValue.roomType,
                        roomRate,
                        amenities: formValue.amenities || []
                    },
                    tariffStaySegment,
                    admissionDate: formValue.admissionDate,
                    expectedDischarge: formValue.expectedDischarge || '',
                    meals: {
                        dietaryPreferences: formValue.dietaryPreferences || [],
                        foodAllergies: formValue.foodAllergies || '',
                        breakfast: {
                            main: formValue.breakfastMain,
                            side: formValue.breakfastSide,
                            beverage: formValue.breakfastBeverage
                        },
                        lunch: {
                            main: formValue.lunchMain,
                            side: formValue.lunchSide,
                            beverage: formValue.lunchBeverage
                        },
                        dinner: {
                            main: formValue.dinnerMain,
                            side: formValue.dinnerSide,
                            beverage: formValue.dinnerBeverage
                        },
                        notes: formValue.foodNotes || ''
                    },
                    services: {
                        clinical: formValue.clinicalServices || [],
                        hospitality: formValue.hospitalityServices || [],
                        priority: formValue.priorityLevel || 'Routine',
                        careNotes: formValue.careNotes || ''
                    },
                    submittedAtUtc: apiResult.createdOn || nowUtcIso,
                    isLocalFallback: !!apiResult.isLocalFallback
                };

                try {
                    const existing = localStorage.getItem(this.submittedStorageKey);
                    const submittedList: SubmittedRoomReservationRecord[] = existing
                        ? JSON.parse(existing)
                        : [];
                    submittedList.push(submittedRecord);
                    localStorage.setItem(
                        this.submittedStorageKey,
                        JSON.stringify(submittedList)
                    );
                    localStorage.removeItem(this.draftStorageKey);
                } catch {
                    // Ignore storage quota errors
                }

                this.submittedRequestId = submittedRecord.requestId;
                this.submittedAt = `${submittedRecord.submittedAtUtc} (UTC)`;
                this.submittedStatusLabel = statusLabel;
                this.submittedRoomBedSummary = `${submittedRecord.room.roomNumber} / ${submittedRecord.room.bedLabel} (${submittedRecord.room.unitCode})`;
                this.submittedTariffSummary = `₹${roomRate.toFixed(2)} / day`;
                this.submissionNotice = apiResult.responseMessage || '';
                this.showSubmitModal = true;
            },
            error: (error: HttpErrorResponse) => {
                this.isSubmitting = false;
                const body = error?.error as Record<string, unknown> | null;
                const serverMessage =
                    body && typeof body === 'object'
                        ? body['responseMessage'] ?? body['ResponseMessage'] ?? body['message']
                        : null;
                this.validationMessage =
                    typeof serverMessage === 'string' && serverMessage.trim()
                        ? serverMessage
                        : 'The room reservation could not be saved. Please try again.';
            }
        });
    }

    closeSubmitModal(): void {
        this.showSubmitModal = false;
    }

    private buildReferenceCode(): string {
        const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
        return `RSV-${suffix}`;
    }

    private scrollToTop(): void {
        if (typeof window !== 'undefined') {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        }
    }
}