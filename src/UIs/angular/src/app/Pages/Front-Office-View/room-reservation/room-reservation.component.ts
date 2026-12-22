import { CommonModule } from '@angular/common';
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
    BillingItemizationSummary,
    BillingUnitType,
    CleaningFrequencyOption,
    CreateRoomReservationApiPayload,
    HospitalAdditionalService,
    ReservationSelectableChip,
    ReservationSourceOption,
    ReservationSourceType,
    ReservationStatus,
    RoomReservationAdditionalServiceLineItem,
    RoomReservationDraft,
    RoomReservationPatient,
    RoomTariffStaySegment,
    RoomTypeCardOption,
    RoomUnitOption,
    ServiceCategory,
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
    readonly totalSteps = 5;

    readonly patientsStorageKey = 'labServicePatients_v1';
    readonly draftStorageKey = 'roomReservationDraft_v1';
    readonly submittedStorageKey = 'roomReservationSubmitted_v1';

    readonly cleaningTimeSlots: string[] = [
        'Early morning (6–8 AM)',
        'Morning (8–11 AM)',
        'Afternoon (1–4 PM)',
        'Evening (5–7 PM)'
    ];

    readonly cleaningFrequencyOptions: CleaningFrequencyOption[] = [
        'Once daily',
        'Twice daily',
        'On request'
    ];

    currentStep = 1;
    isSubmitting = false;
    validationMessage = '';
    housekeepingValidationMessage = '';
    submissionNotice = '';

    actorContext: AuthenticatedActorContext = {
        hospitalId: null,
        associateId: null,
        userId: null
    };

    requestReferenceCode = '';

    selectedPatient: RoomReservationPatient | null = null;
    patients: RoomReservationPatient[] = [];
    filteredPatients: RoomReservationPatient[] = [];
    showPatientResults = false;

    roomUnits: RoomUnitOption[] = [];
    availableRooms: AvailableRoomOption[] = [];
    availableBeds: AvailableBedOption[] = [];
    hospitalAdditionalServices: HospitalAdditionalService[] = [];

    showDraftModal = false;
    showSubmitModal = false;

    submittedRequestId = '';
    submittedAt = '';
    submittedStatusLabel = 'Reserved';
    submittedRoomBedSummary = '';
    submittedTariffSummary = '';
    submittedAdditionalServicesCount = 0;

    patientSearchForm!: FormGroup;
    roomReservationForm!: FormGroup;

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
            description:
                'Same-hospital ward/room transfer only. Cross-hospital transfers must be processed as a discharge.'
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
            description:
                'Manual planning hold (SourceId = NULL, initial Status = 0) without locking physical bed availability.'
        }
    ];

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

    private readonly roomAmenityMap: Record<string, string[]> = {
        'General Ward': ['Wi-Fi', 'TV'],
        'Semi-Private': ['Wi-Fi', 'TV', 'Recliner'],
        Private: ['Wi-Fi', 'TV', 'Refrigerator', 'Recliner'],
        Suite: ['Wi-Fi', 'TV', 'Refrigerator', 'Recliner', 'Telephone', 'Bedside Lamp']
    };

    private readonly includedAmenityToServiceCodes: Record<string, string[]> = {
        TV: ['ADDL-TV'],
        'Wi-Fi': ['ADDL-WIFI'],
        Recliner: ['ADDL-ATT-BED']
    };

    readonly dietaryOptions: ReservationSelectableChip[] = [
        { label: 'Low Sodium', value: 'Low Sodium', image: '/assets/images/front-office/images/ic-salt.png', data_Ic: 'salt' },
        { label: 'Diabetic', value: 'Diabetic', image: '/assets/images/front-office/images/ic-drop.png', data_Ic: 'drop' },
        { label: 'Halal', value: 'Halal', image: '/assets/images/front-office/images/ic-moon.png', data_Ic: 'moon' },
        { label: 'Vegetarian', value: 'Vegetarian', image: '/assets/images/front-office/images/ic-leaf.png', data_Ic: 'leaf' },
        { label: 'Gluten Free', value: 'Gluten Free', image: '/assets/images/front-office/images/ic-wheat.png', data_Ic: 'wheat' },
        { label: 'NPO (Nil per os)', value: 'NPO', image: '/assets/images/front-office/images/ic-npo.png', data_Ic: 'npo' },
        { label: 'Renal Diet', value: 'Renal diet', image: '/assets/images/front-office/images/ic-kidney.png', data_Ic: 'kidney' },
        { label: 'Heart healthy', value: 'Heart healthy', image: '/assets/images/front-office/images/ic-heart.png', data_Ic: 'heart' }
    ];

    readonly clinicalServices: ReservationSelectableChip[] = [
        { value: 'IV check', label: 'IV check', image: '/assets/images/front-office/images/ic-iv.png', data_Ic: 'iv' },
        { value: 'Vital signs', label: 'Vital signs', image: '/assets/images/front-office/images/ic-pulse.png', data_Ic: 'pulse' },
        { value: 'Medication assistance', label: 'Medication assistance', image: '/assets/images/front-office/images/ic-pill.png', data_Ic: 'pill' },
        { value: 'Mobility assistance', label: 'Mobility assistance', image: '/assets/images/front-office/images/ic-access.png', data_Ic: 'access' },
        { value: 'Wound care', label: 'Wound care', image: '/assets/images/front-office/images/ic-bandage.png', data_Ic: 'bandage' },
        { value: 'Respiratory therapy', label: 'Respiratory therapy', image: '/assets/images/front-office/images/ic-lungs.png', data_Ic: 'lungs' },
        { value: 'Other', label: 'Other (specify)', image: '/assets/images/front-office/images/ic-file.png', data_Ic: 'file' }
    ];

    readonly hospitalityServices: ReservationSelectableChip[] = [
        { value: 'Linen change', label: 'Linen Change', image: '/assets/images/front-office/images/ic-layers.png', data_Ic: 'layers' },
        { value: 'Bathing Assistance', label: 'Bathing Assistance', image: '/assets/images/front-office/images/ic-shower.png', data_Ic: 'shower' },
        { value: 'Entertainment', label: 'Entertainment', image: '/assets/images/front-office/images/ic-monitor.png', data_Ic: 'monitor' },
        { value: 'Chaplain visit', label: 'Chaplain Visit', image: '/assets/images/front-office/images/ic-cross.png', data_Ic: 'cross' },
        { value: 'Newspaper delivery', label: 'Newspaper Delivery', image: '/assets/images/front-office/images/ic-news.png', data_Ic: 'news' },
        { value: 'Family lounge access', label: 'Family Lounge Access', image: '/assets/images/front-office/images/ic-users.png', data_Ic: 'users' }
    ];

    readonly priorityLevels: ReservationSelectableChip[] = [
        { value: 'Routine', label: 'Routine', image: '/assets/images/front-office/images/ic-clock.png', data_Ic: 'clock' },
        { value: 'Urgent', label: 'Urgent', image: '/assets/images/front-office/images/ic-warn.png', data_Ic: 'warn' },
        { value: 'Immediate', label: 'Immediate', image: '/assets/images/front-office/images/ic-siren.png', data_Ic: 'siren' }
    ];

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
        this.loadAdditionalServicesCatalog();
        this.loadDraft();
        this.goToStep(1);
    }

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
            additionalServices: [[] as RoomReservationAdditionalServiceLineItem[]],

            cleaningFrequency: ['Once daily' as CleaningFrequencyOption],
            cleaningTime: ['Early morning (6–8 AM)'],
            cleaningTimeSecondary: [''],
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
        this.syncHousekeepingControls('Once daily');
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
            sourceIdControl.setValidators([Validators.required, this.positiveIntegerValidator]);
        }
        sourceIdControl.updateValueAndValidity({ emitEvent: false });
    }

    get selectedSourceOption(): ReservationSourceOption {
        const currentVal = Number(
            this.roomReservationForm?.get('sourceType')?.value ?? 4
        ) as ReservationSourceType;
        return (
            this.reservationSources.find(src => src.value === currentVal) ||
            this.reservationSources[3]
        );
    }

    get roomsForSelectedType(): AvailableRoomOption[] {
        const selectedType = String(
            this.roomReservationForm?.get('roomType')?.value || ''
        ).toLowerCase();
        return this.availableRooms.filter(
            room =>
                room.isActive &&
                !String(room.roomNumber || '').trim().toUpperCase().startsWith('DEMO-') &&
                (!selectedType || room.roomTypeName.toLowerCase() === selectedType)
        );
    }

    get filteredRoomsForSelection(): AvailableRoomOption[] {
        const selectedUnitId = Number(this.roomReservationForm?.get('roomUnitId')?.value || 0);
        const typeRooms = this.roomsForSelectedType;
        if (!selectedUnitId) {
            return typeRooms;
        }
        const unitRooms = typeRooms.filter(room => Number(room.roomUnitId) === selectedUnitId);
        return unitRooms.length > 0 ? unitRooms : typeRooms;
    }

    private getLocallyReservedBedIds(): Set<number> {
        const reservedBedIds = new Set<number>();
        if (typeof window === 'undefined') {
            return reservedBedIds;
        }

        try {
            const raw = localStorage.getItem(this.submittedStorageKey);
            if (!raw) {
                return reservedBedIds;
            }

            const records = JSON.parse(raw) as SubmittedRoomReservationRecord[];
            const activeHospitalId = Number(this.actorContext?.hospitalId ?? 0);

            for (const rec of records ?? []) {
                if (!rec || Number(rec.status) !== 1) {
                    continue;
                }

                const recHospitalId = Number(rec.hospitalId ?? 0);
                if (activeHospitalId > 0 && recHospitalId > 0 && recHospitalId !== activeHospitalId) {
                    continue;
                }

                const bedId = Number(rec.room?.bedId ?? 0);
                if (bedId > 0) {
                    reservedBedIds.add(bedId);
                }
            }
        } catch {
            // Ignore malformed local storage records
        }

        return reservedBedIds;
    }

    get filteredBedsForSelectedRoom(): AvailableBedOption[] {
        const selectedRoomId = Number(this.roomReservationForm?.get('roomId')?.value || 0);
        if (!selectedRoomId) {
            return [];
        }

        const locallyReservedBedIds = this.getLocallyReservedBedIds();

        return this.availableBeds.filter(
            bed =>
                bed.roomId === selectedRoomId &&
                bed.isActive &&
                bed.status === 'Available' &&
                bed.maintenanceStatus === 0 &&
                bed.cleaningStatus === 0 &&
                bed.reservedForAdmissionId === null &&
                !locallyReservedBedIds.has(Number(bed.bedId))
        );
    }

    get selectedRoom(): AvailableRoomOption | null {
        const roomId = Number(this.roomReservationForm?.get('roomId')?.value || 0);
        if (!roomId) {
            return null;
        }
        return this.roomsForSelectedType.find(r => r.roomId === roomId) || null;
    }

    get selectedBed(): AvailableBedOption | null {
        const bedId = Number(this.roomReservationForm?.get('bedId')?.value || 0);
        if (!bedId) {
            return null;
        }
        return this.filteredBedsForSelectedRoom.find(b => b.bedId === bedId) || null;
    }

    get wardUnitOptionsForSelect(): RoomUnitOption[] {
        const typeRooms = this.roomsForSelectedType;
        const availableUnitIds = new Set(
            typeRooms
                .map(r => Number(r.roomUnitId || 0))
                .filter(id => id > 0)
        );

        const filteredUnits =
            availableUnitIds.size > 0
                ? this.roomUnits.filter(u => availableUnitIds.has(Number(u.roomUnitId)))
                : this.roomUnits;

        const roomUnitId = Number(this.selectedRoom?.roomUnitId || 0);
        if (
            roomUnitId > 0 &&
            !filteredUnits.some(u => Number(u.roomUnitId) === roomUnitId)
        ) {
            return [
                ...filteredUnits,
                {
                    roomUnitId,
                    hospitalId: this.selectedRoom?.hospitalId ?? this.actorContext.hospitalId ?? 1,
                    departmentId: this.selectedRoom?.departmentId ?? (roomUnitId === 5 ? 2 : 25),
                    unitCode:
                        this.selectedRoom?.unitCode ||
                        (roomUnitId === 5 ? 'CARDIOLOGY-UNIT' : 'GENERAL-WARD'),
                    unitName: this.selectedRoom?.wardName || 'Assigned Ward Unit',
                    wardCategory: roomUnitId === 5 ? 2 : 1,
                    isActive: true
                }
            ];
        }
        return filteredUnits;
    }

    get selectedRoomUnit(): RoomUnitOption | null {
        const unitId = Number(
            this.roomReservationForm?.get('roomUnitId')?.value ??
            this.selectedRoom?.roomUnitId ??
            0
        );
        if (!unitId) {
            return null;
        }
        return this.wardUnitOptionsForSelect.find(u => Number(u.roomUnitId) === unitId) || null;
    }

    get wardFloorDisplay(): string {
        if (!this.selectedRoom) {
            return '—';
        }
        return `${this.selectedRoom.wardName} · ${this.selectedRoom.floor}`;
    }

    get effectiveRoomTariff(): number {
        if (!this.selectedRoom) {
            return 0;
        }
        if (this.selectedRoom.roomRate > 0) {
            return this.selectedRoom.roomRate;
        }
        return this.roomReservationService.resolveDefaultTariffByRoomType(
            this.selectedRoom.roomTypeName
        );
    }

    get includedTierAmenities(): string[] {
        const activeTier = String(
            this.selectedRoom?.roomTypeName ||
            this.roomReservationForm?.get('roomType')?.value ||
            'General Ward'
        );
        return this.roomAmenityMap[activeTier] || this.roomAmenityMap['General Ward'];
    }

    get excludedTierServiceCodes(): Set<string> {
        const excluded = new Set<string>();
        for (const amenity of this.includedTierAmenities) {
            const codes = this.includedAmenityToServiceCodes[amenity] || [];
            for (const code of codes) {
                excluded.add(code.toUpperCase());
            }
        }
        return excluded;
    }

    get selectedAdditionalServices(): RoomReservationAdditionalServiceLineItem[] {
        return this.roomReservationForm?.get('additionalServices')?.value || [];
    }

    get additionalServicesSubtotal(): number {
        return Number(
            this.selectedAdditionalServices
                .reduce((sum, item) => sum + Number(item.lineTotal || 0), 0)
                .toFixed(2)
        );
    }

    get cleaningFrequency(): CleaningFrequencyOption {
        return (this.roomReservationForm?.get('cleaningFrequency')?.value ||
            'Once daily') as CleaningFrequencyOption;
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

    getAdditionalServicesByCategory(category: ServiceCategory): HospitalAdditionalService[] {
        const excludedCodes = this.excludedTierServiceCodes;
        return this.hospitalAdditionalServices.filter(
            svc =>
                svc.isActive &&
                svc.serviceCategory === category &&
                !excludedCodes.has(String(svc.serviceCode || '').trim().toUpperCase())
        );
    }

    formatBillingUnitLabel(unitType: BillingUnitType): string {
        switch (unitType) {
            case 'PER_DAY':
                return 'Per Day';
            case 'PER_MEAL':
                return 'Per Meal';
            case 'PER_SHIFT':
                return 'Per Shift';
            case 'PER_STAY':
                return 'Per Stay';
            case 'PER_SERVICE':
            default:
                return 'Per Service';
        }
    }

    // =========================================================
    // HOUSEKEEPING SCHEDULE
    // =========================================================

    onCleaningFrequencyChange(): void {
        this.syncHousekeepingControls(this.cleaningFrequency);
        this.validateHousekeepingSchedule();
    }

    onCleaningTimeChange(): void {
        this.validateHousekeepingSchedule();
    }

    private syncHousekeepingControls(frequency: CleaningFrequencyOption): void {
        const primaryCtrl = this.roomReservationForm.get('cleaningTime');
        const secondaryCtrl = this.roomReservationForm.get('cleaningTimeSecondary');
        if (!primaryCtrl || !secondaryCtrl) {
            return;
        }

        if (frequency === 'On request') {
            primaryCtrl.setValue('', { emitEvent: false });
            secondaryCtrl.setValue('', { emitEvent: false });
            primaryCtrl.disable({ emitEvent: false });
            secondaryCtrl.disable({ emitEvent: false });
            return;
        }

        primaryCtrl.enable({ emitEvent: false });
        if (!primaryCtrl.value) {
            primaryCtrl.setValue(this.cleaningTimeSlots[0], { emitEvent: false });
        }

        if (frequency === 'Twice daily') {
            secondaryCtrl.enable({ emitEvent: false });
            if (!secondaryCtrl.value || secondaryCtrl.value === primaryCtrl.value) {
                const distinctSlot =
                    this.cleaningTimeSlots.find(slot => slot !== primaryCtrl.value) ||
                    this.cleaningTimeSlots[1];
                secondaryCtrl.setValue(distinctSlot, { emitEvent: false });
            }
        } else {
            secondaryCtrl.setValue('', { emitEvent: false });
            secondaryCtrl.disable({ emitEvent: false });
        }
    }

    validateHousekeepingSchedule(): boolean {
        this.housekeepingValidationMessage = '';
        const frequency = this.cleaningFrequency;

        if (frequency === 'On request') {
            return true;
        }

        const first = String(this.roomReservationForm.get('cleaningTime')?.value || '').trim();
        if (!first) {
            this.housekeepingValidationMessage = 'Please select a preferred cleaning time.';
            return false;
        }

        if (frequency === 'Twice daily') {
            const second = String(
                this.roomReservationForm.get('cleaningTimeSecondary')?.value || ''
            ).trim();
            if (!second) {
                this.housekeepingValidationMessage = 'Please select a second cleaning time.';
                return false;
            }
            if (first === second) {
                this.housekeepingValidationMessage =
                    'First and second cleaning times must be different for Twice daily housekeeping.';
                return false;
            }
        }

        return true;
    }

    // =========================================================
    // ADDITIONAL SERVICES
    // =========================================================

    private loadAdditionalServicesCatalog(): void {
        this.roomReservationService
            .getHospitalAdditionalServices(this.actorContext.hospitalId, null, false)
            .subscribe(items => {
                this.hospitalAdditionalServices = items;
                this.pruneAndRefreshAdditionalServices();
            });
    }

    private resetSelectedAdditionalServices(): void {
        this.roomReservationForm.get('additionalServices')?.setValue([], { emitEvent: false });
    }

    private pruneAndRefreshAdditionalServices(): void {
        const control = this.roomReservationForm?.get('additionalServices');
        if (!control) {
            return;
        }

        const excludedCodes = this.excludedTierServiceCodes;
        const catalogMap = new Map<number, HospitalAdditionalService>(
            this.hospitalAdditionalServices.map(s => [s.additionalServiceId, s])
        );

        const current: RoomReservationAdditionalServiceLineItem[] = control.value || [];
        if (!current.length) {
            return;
        }

        const nextItems: RoomReservationAdditionalServiceLineItem[] = [];
        for (const line of current) {
            const normalizedCode = String(line.serviceCode || '').trim().toUpperCase();
            if (excludedCodes.has(normalizedCode)) {
                continue;
            }

            const master = catalogMap.get(line.additionalServiceId);
            if (this.hospitalAdditionalServices.length > 0 && !master) {
                continue;
            }

            const quantity = Math.max(1, Number(line.quantity || 1));
            const unitPriceSnapshot = master
                ? Number(master.unitPrice ?? 0)
                : Number(line.unitPriceSnapshot ?? 0);

            nextItems.push({
                additionalServiceId: line.additionalServiceId,
                hospitalId: master ? master.hospitalId : line.hospitalId,
                serviceCode: master ? master.serviceCode : line.serviceCode,
                serviceName: master ? master.serviceName : line.serviceName,
                serviceCategory: master ? master.serviceCategory : line.serviceCategory,
                billingUnitType: master ? master.billingUnitType : line.billingUnitType,
                quantity,
                unitPriceSnapshot,
                lineTotal: Number((quantity * unitPriceSnapshot).toFixed(2)),
                notes: line.notes ?? null
            });
        }

        control.setValue(nextItems, { emitEvent: false });
    }

    getAdditionalServiceLineItem(
        additionalServiceId: number
    ): RoomReservationAdditionalServiceLineItem | undefined {
        return this.selectedAdditionalServices.find(
            item => item.additionalServiceId === additionalServiceId
        );
    }

    isAdditionalServiceSelected(additionalServiceId: number): boolean {
        return !!this.getAdditionalServiceLineItem(additionalServiceId);
    }

    toggleAdditionalService(service: HospitalAdditionalService): void {
        const normalizedCode = String(service.serviceCode || '').trim().toUpperCase();
        if (this.excludedTierServiceCodes.has(normalizedCode)) {
            return;
        }

        const control = this.roomReservationForm.get('additionalServices');
        if (!control) {
            return;
        }

        const current = [...(control.value || [])];
        const existingIndex = current.findIndex(
            item => item.additionalServiceId === service.additionalServiceId
        );

        if (existingIndex >= 0) {
            current.splice(existingIndex, 1);
            control.setValue(current);
            return;
        }

        const quantity = 1;
        const unitPriceSnapshot = Number(service.unitPrice ?? 0);
        current.push({
            additionalServiceId: service.additionalServiceId,
            hospitalId: service.hospitalId,
            serviceCode: service.serviceCode,
            serviceName: service.serviceName,
            serviceCategory: service.serviceCategory,
            billingUnitType: service.billingUnitType,
            quantity,
            unitPriceSnapshot,
            lineTotal: Number((quantity * unitPriceSnapshot).toFixed(2)),
            notes: null
        });

        control.setValue(current);
    }

    removeAdditionalService(additionalServiceId: number): void {
        const control = this.roomReservationForm.get('additionalServices');
        if (!control) {
            return;
        }
        const updated = (control.value || []).filter(
            (item: RoomReservationAdditionalServiceLineItem) =>
                item.additionalServiceId !== additionalServiceId
        );
        control.setValue(updated);
    }

    updateAdditionalServiceQuantity(
        additionalServiceId: number,
        rawQuantity: number | string
    ): void {
        const control = this.roomReservationForm.get('additionalServices');
        if (!control) {
            return;
        }

        const parsedQty = Math.floor(Number(rawQuantity));
        if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
            this.removeAdditionalService(additionalServiceId);
            return;
        }

        const updated = (control.value || []).map(
            (item: RoomReservationAdditionalServiceLineItem) =>
                item.additionalServiceId === additionalServiceId
                    ? {
                        ...item,
                        quantity: parsedQty,
                        lineTotal: Number((parsedQty * item.unitPriceSnapshot).toFixed(2))
                    }
                    : item
        );
        control.setValue(updated);
    }

    // =========================================================
    // ROOM, WARD UNIT & BED SYNC
    // =========================================================

    private loadRoomInventory(): void {
        const hospitalId = this.actorContext.hospitalId;

        this.roomReservationService.getHospitalRoomUnits(hospitalId).subscribe(units => {
            this.roomUnits = units;
            this.syncWardUnitWithSelectedRoom();
        });

        this.roomReservationService
            .getAvailableRoomsAndBeds(hospitalId)
            .subscribe(({ rooms, beds }) => {
                this.availableRooms = rooms;
                this.availableBeds = beds;
                this.reconcileRoomAndBedSelection(false);
            });
    }

    private reconcileRoomAndBedSelection(resetAdditionalServices = false): void {
        if (resetAdditionalServices) {
            this.resetSelectedAdditionalServices();
        }

        const candidates = this.roomsForSelectedType;
        if (!candidates.length) {
            this.resetSelectedAdditionalServices();
            this.roomReservationForm.patchValue(
                { roomId: null, bedId: null, roomUnitId: null },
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
                roomUnitId: chosenRoom.roomUnitId ?? null
            },
            { emitEvent: false }
        );

        this.syncBedSelectionForCurrentRoom();
        this.pruneAndRefreshAdditionalServices();
    }

    private syncBedSelectionForCurrentRoom(): void {
        const eligibleBeds = this.filteredBedsForSelectedRoom;
        if (!eligibleBeds.length) {
            this.roomReservationForm.patchValue({ bedId: null }, { emitEvent: false });
            return;
        }

        const currentBedId = Number(this.roomReservationForm.get('bedId')?.value || 0);
        const chosenBed =
            eligibleBeds.find(b => b.bedId === currentBedId) || eligibleBeds[0];

        this.roomReservationForm.patchValue(
            { bedId: chosenBed.bedId },
            { emitEvent: false }
        );
    }

    private syncWardUnitWithSelectedRoom(): void {
        const room = this.selectedRoom;
        if (room?.roomUnitId) {
            this.roomReservationForm.patchValue(
                { roomUnitId: room.roomUnitId },
                { emitEvent: false }
            );
        }
    }

    onRoomTypeChange(): void {
        this.validationMessage = '';
        const roomType = String(
            this.roomReservationForm.get('roomType')?.value || 'General Ward'
        );
        this.applyRoomDefaults(roomType);
        this.roomReservationForm.patchValue({ roomId: null, bedId: null }, { emitEvent: false });
        this.reconcileRoomAndBedSelection(true);
    }

    onRoomUnitChange(): void {
        const selectedUnitId = Number(this.roomReservationForm.get('roomUnitId')?.value || 0);
        const matchingRoom = this.filteredRoomsForSelection.find(
            r => Number(r.roomUnitId) === selectedUnitId
        );
        if (matchingRoom) {
            this.roomReservationForm.patchValue({ roomId: matchingRoom.roomId }, { emitEvent: false });
            this.syncBedSelectionForCurrentRoom();
        }
    }

    onRoomSelectionChange(): void {
        const room = this.selectedRoom;
        if (room) {
            this.applyRoomDefaults(room.roomTypeName);
            this.roomReservationForm.patchValue(
                { roomUnitId: room.roomUnitId ?? null },
                { emitEvent: false }
            );
        }
        this.syncBedSelectionForCurrentRoom();
        this.pruneAndRefreshAdditionalServices();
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
            // Fallback to default directory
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
        localStorage.setItem(this.patientsStorageKey, JSON.stringify(this.patients));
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
            const matchesMobile = mobile.length > 0 && (patient.phone || '').includes(mobile);
            const matchesNameAndDob =
                lastName.length > 0 &&
                patient.lastName.toLowerCase().includes(lastName) &&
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
        this.roomReservationForm.patchValue({ patientContact: patient.phone });
    }

    switchPatient(): void {
        this.selectedPatient = null;
        this.filteredPatients = [];
        this.showPatientResults = false;
        this.patientSearchForm.reset({ lastName: '', dob: '', mobile: '' });
    }

    clearSearch(): void {
        this.patientSearchForm.reset({ lastName: '', dob: '', mobile: '' });
        this.filteredPatients = [];
        this.showPatientResults = false;
    }

    applyRoomDefaults(roomType: string): void {
        const defaultAmenities = this.roomAmenityMap[roomType] || [];
        this.roomReservationForm.get('amenities')?.setValue([...defaultAmenities], { emitEvent: false });
    }

    isDietSelected(value: string): boolean {
        return (this.roomReservationForm.get('dietaryPreferences')?.value || []).includes(value);
    }

    toggleDiet(value: string): void {
        this.toggleArrayControlValue('dietaryPreferences', value);
    }

    isClinicalServiceSelected(service: string): boolean {
        return (this.roomReservationForm.get('clinicalServices')?.value || []).includes(service);
    }

    toggleClinicalService(service: string): void {
        this.toggleArrayControlValue('clinicalServices', service);
    }

    isHospitalityServiceSelected(service: string): boolean {
        return (this.roomReservationForm.get('hospitalityServices')?.value || []).includes(service);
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
        control.setValue(
            current.includes(itemValue)
                ? current.filter(item => item !== itemValue)
                : [...current, itemValue]
        );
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
        const room = this.selectedRoom;
        const eligibleBeds = this.filteredBedsForSelectedRoom;

        if (!room) {
            this.validationMessage =
                'No rooms are available for the selected room type. Please choose another tier.';
            return false;
        }

        if (!eligibleBeds.length) {
            this.roomReservationForm.patchValue({ bedId: null }, { emitEvent: false });
            this.validationMessage =
                'No available beds remain in the selected room. Please choose another room or tier.';
            return false;
        }

        const currentBedId = Number(this.roomReservationForm.get('bedId')?.value || 0);
        if (!eligibleBeds.some(b => b.bedId === currentBedId)) {
            this.roomReservationForm.patchValue({ bedId: eligibleBeds[0].bedId }, { emitEvent: false });
        }

        if (!this.validateHousekeepingSchedule()) {
            this.validationMessage = this.housekeepingValidationMessage;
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
        const frequency = (formValue.cleaningFrequency || 'Once daily') as CleaningFrequencyOption;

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
            amenities: [...this.includedTierAmenities],
            additionalServices: formValue.additionalServices || [],
            cleaningFrequency: frequency,
            cleaningTime: frequency === 'On request' ? '' : formValue.cleaningTime || '',
            cleaningTimeSecondary:
                frequency === 'Twice daily' ? formValue.cleaningTimeSecondary || '' : '',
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
            const frequency = (draft.cleaningFrequency || 'Once daily') as CleaningFrequencyOption;

            const matchingDraftRoom = this.availableRooms.find(
                r =>
                    r.isActive &&
                    r.roomTypeName.toLowerCase() === roomType.toLowerCase() &&
                    Number(r.roomId) === Number(draft.roomId ?? 0)
            );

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
                roomUnitId: matchingDraftRoom ? matchingDraftRoom.roomUnitId : null,
                roomId: matchingDraftRoom ? matchingDraftRoom.roomId : null,
                bedId: matchingDraftRoom ? (draft.bedId ?? null) : null,
                additionalServices: Array.isArray(draft.additionalServices)
                    ? draft.additionalServices
                    : [],
                cleaningFrequency: frequency,
                cleaningTime: frequency === 'On request' ? '' : draft.cleaningTime || '',
                cleaningTimeSecondary:
                    frequency === 'Twice daily' ? draft.cleaningTimeSecondary || '' : '',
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
            this.syncHousekeepingControls(frequency);
            this.applyRoomDefaults(roomType);
            this.reconcileRoomAndBedSelection(!matchingDraftRoom);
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

    private completeSubmissionAndSyncInventory(isFallback: boolean): void {
        const applyInventoryReset = () => {
            this.roomReservationForm.patchValue({ bedId: null }, { emitEvent: false });
            this.reconcileRoomAndBedSelection(false);
            this.requestReferenceCode = this.buildReferenceCode();
            this.showSubmitModal = true;
        };

        if (!isFallback) {
            const hospitalId = Number(this.actorContext?.hospitalId ?? 1);
            this.roomReservationService.getAvailableRoomsAndBeds(hospitalId).subscribe({
                next: ({ rooms, beds }) => {
                    this.availableRooms = rooms;
                    this.availableBeds = beds;
                    applyInventoryReset();
                },
                error: () => applyInventoryReset()
            });
            return;
        }

        applyInventoryReset();
    }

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

        if (
            !this.roomReservationForm.get('consentAccurate')?.value ||
            !this.roomReservationForm.get('consentArrangements')?.value ||
            !this.roomReservationForm.get('consentAuthorize')?.value
        ) {
            this.validationMessage =
                'Please accept all consent and authorization statements before confirming the reservation.';
            return;
        }

        if (this.isSubmitting) {
            return;
        }

        this.pruneAndRefreshAdditionalServices();
        this.saveStepData();

        const formValue = this.roomReservationForm.getRawValue();
        const sourceType = Number(formValue.sourceType ?? 4) as ReservationSourceType;
        const parsedSourceId =
            sourceType === 5 ? null : Number(String(formValue.sourceId || '').trim());
        const initialStatus: ReservationStatus = sourceType === 5 ? 0 : 1;
        const frequency = (formValue.cleaningFrequency || 'Once daily') as CleaningFrequencyOption;

        const nowUtcIso = new Date().toISOString();
        const fromDateUtc = formValue.admissionDate
            ? new Date(`${formValue.admissionDate}T00:00:00.000Z`).toISOString()
            : nowUtcIso;
        const toDateUtc = formValue.expectedDischarge
            ? new Date(`${formValue.expectedDischarge}T00:00:00.000Z`).toISOString()
            : null;

        const room = this.selectedRoom!;
        const bed = this.selectedBed!;
        const unit = this.selectedRoomUnit;
        const roomRate = this.effectiveRoomTariff;
        const includedAmenities = [...this.includedTierAmenities];
        const selectedAdditional = [...this.selectedAdditionalServices];

        const cleaningTime =
            frequency === 'On request' ? null : String(formValue.cleaningTime || '').trim() || null;
        const cleaningTimeSecondary =
            frequency === 'Twice daily'
                ? String(formValue.cleaningTimeSecondary || '').trim() || null
                : null;

        const tariffStaySegment: RoomTariffStaySegment = {
            allocationId: null,
            previousAllocationId: null,
            roomId: room.roomId,
            roomNumber: room.roomNumber,
            bedId: bed.bedId,
            bedLabel: bed.bedLabel,
            roomTypeId: room.roomTypeId,
            roomTypeName: room.roomTypeName,
            roomTypeRate: roomRate,
            previousRoomTypeRate: null,
            fromDateUtc,
            toDateUtc
        };

        const billingItemization: BillingItemizationSummary = {
            roomTariffStaySegments: [tariffStaySegment],
            additionalServices: selectedAdditional,
            dailyRoomTariffTotal: roomRate,
            additionalServicesSubtotal: this.additionalServicesSubtotal
        };

        const apiPayload: CreateRoomReservationApiPayload = {
            hospitalId: this.actorContext.hospitalId,
            patientId: this.selectedPatient?.patientId ?? null,
            bedId: bed.bedId,
            roomId: room.roomId,
            roomUnitId: unit?.roomUnitId ?? room.roomUnitId ?? null,
            roomTypeId: room.roomTypeId,
            roomTypeRate: roomRate,
            sourceType,
            sourceId: parsedSourceId,
            status: initialStatus,
            admissionDate: formValue.admissionDate,
            expectedDischarge: formValue.expectedDischarge || null,
            fromDateUtc,
            toDateUtc,
            reason: String(formValue.reservationReason || '').trim() || null,
            cleaningFrequency: frequency,
            cleaningTime,
            cleaningTimeSecondary,
            associateId: this.actorContext.associateId,
            createdByUserId: this.actorContext.userId,
            createdOnUtc: nowUtcIso,
            additionalServices: selectedAdditional,
            billingItemization
        };

        this.isSubmitting = true;

        this.roomReservationService.createRoomReservation(apiPayload).subscribe(apiResult => {
            const statusLabel =
                initialStatus === 0 ? 'Manual Planning (Status 0)' : 'Reserved (Status 1)';
            const resolvedReservationId = apiResult.reservationId ?? null;
            const hospitalIdForSave = this.actorContext.hospitalId ?? room.hospitalId ?? 1;

            const finishSubmission = (isFallback: boolean, message: string) => {
                this.isSubmitting = false;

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
                        roomUnitId: unit?.roomUnitId ?? room.roomUnitId ?? null,
                        unitCode: unit?.unitCode || room.unitCode,
                        roomId: room.roomId,
                        roomNumber: room.roomNumber,
                        bedId: bed.bedId,
                        bedLabel: bed.bedLabel,
                        ward: room.wardName,
                        floor: room.floor,
                        roomTypeId: room.roomTypeId,
                        roomType: room.roomTypeName,
                        roomRate,
                        amenities: includedAmenities
                    },
                    housekeeping: {
                        frequency,
                        cleaningTime,
                        cleaningTimeSecondary,
                        notes: formValue.housekeepingNotes || ''
                    },
                    tariffStaySegment,
                    additionalServices: selectedAdditional,
                    billingItemization,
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
                    isLocalFallback: isFallback
                };

                try {
                    const existing = localStorage.getItem(this.submittedStorageKey);
                    const submittedList: SubmittedRoomReservationRecord[] = existing
                        ? JSON.parse(existing)
                        : [];
                    submittedList.push(submittedRecord);
                    localStorage.setItem(this.submittedStorageKey, JSON.stringify(submittedList));
                    localStorage.removeItem(this.draftStorageKey);
                } catch {
                    // Ignore storage errors
                }

                this.submittedRequestId = submittedRecord.requestId;
                this.submittedAt = `${submittedRecord.submittedAtUtc} (UTC)`;
                this.submittedStatusLabel = statusLabel;
                this.submittedRoomBedSummary = `${room.roomNumber} / ${bed.bedLabel} (${submittedRecord.room.unitCode})`;
                this.submittedTariffSummary = `₹${roomRate.toFixed(2)} / day`;
                this.submittedAdditionalServicesCount = selectedAdditional.length;
                this.submissionNotice = message;
                this.completeSubmissionAndSyncInventory(isFallback);
            };

            if (resolvedReservationId && resolvedReservationId > 0 && selectedAdditional.length > 0) {
                this.roomReservationService
                    .saveRoomReservationAdditionalServices({
                        hospitalId: hospitalIdForSave,
                        reservationId: resolvedReservationId,
                        associateId: this.actorContext.associateId,
                        changedByUserId: this.actorContext.userId,
                        items: selectedAdditional
                    })
                    .subscribe(svcRes => {
                        finishSubmission(
                            !!apiResult.isLocalFallback || !!svcRes.isLocalFallback,
                            apiResult.responseMessage || 'Room reservation confirmed.'
                        );
                    });
            } else {
                finishSubmission(
                    !!apiResult.isLocalFallback,
                    apiResult.responseMessage || 'Room reservation confirmed.'
                );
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
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }
}