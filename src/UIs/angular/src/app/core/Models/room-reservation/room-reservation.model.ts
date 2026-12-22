export type ReservationSourceType = 1 | 2 | 3 | 4 | 5;

export type ReservationStatus = 0 | 1 | 2 | 3 | 4;

export type AllocationActorType = 'User' | 'BackendService';

export type ReservationHistoryStatusFilter = 'all' | 'active' | 'planning' | 'cancelled';

export interface ReservationSourceOption {
    value: ReservationSourceType;
    label: string;
    sourceIdLabel: string;
    requiresSourceId: boolean;
    initialStatus: ReservationStatus;
    description: string;
}

export interface RoomReservationPatient {
    id: string;
    patientId?: number;
    mrn: string;
    firstName: string;
    lastName: string;
    dob: string;
    gender: string;
    phone: string;
    insurance: string;
    memberId: string;
}

export interface RoomUnitOption {
    roomUnitId: number;
    hospitalId: number;
    departmentId: number;
    unitCode: string;
    unitName: string;
    wardCategory: number;
    isActive: boolean;
}

export interface AvailableRoomOption {
    roomId: number;
    hospitalId: number;
    wardId: number;
    wardName: string;
    departmentId: number | null;
    roomUnitId: number | null;
    unitCode: string;
    roomTypeId: number;
    roomTypeName: string;
    roomNumber: string;
    floor: string;
    roomRate: number;
    isActive: boolean;
}

export interface AvailableBedOption {
    bedId: number;
    roomId: number;
    hospitalId: number;
    bedLabel: string;
    status: string;
    maintenanceStatus: number;
    cleaningStatus: number;
    reservedForAdmissionId: number | null;
    isActive: boolean;
}

export interface RoomTypeCardOption {
    roomTypeId: number;
    value: string;
    title: string;
    description: string;
    defaultRate: number;
    image: string;
}

export interface ReservationSelectableChip {
    value: string;
    label: string;
    image: string;
    data_Ic: string;
}

export interface AuthenticatedActorContext {
    hospitalId: number | null;
    associateId: number | null;
    userId: string | null;
}

/**
- Tracks room tariff and stay-period details across initial reservations and
- multi-tier bed transfers so Billing can itemize every room segment.
 */
export interface RoomTariffStaySegment {
    allocationId?: number | null;
    previousAllocationId?: number | null;
    roomId: number;
    roomNumber: string;
    bedId: number;
    bedLabel: string;
    roomTypeId: number;
    roomTypeName: string;
    roomTypeRate: number;
    previousRoomTypeRate?: number | null;
    fromDateUtc: string;
    toDateUtc: string | null;
}

export interface CreateRoomReservationApiPayload {
    hospitalId: number | null;
    patientId: number | null;
    bedId: number | null;
    roomId: number | null;
    roomUnitId: number | null;
    roomTypeId: number | null;
    roomTypeRate: number;
    sourceType: ReservationSourceType;
    sourceId: number | null;
    status: ReservationStatus;
    admissionDate: string;
    expectedDischarge: string | null;
    fromDateUtc: string;
    toDateUtc: string | null;
    reason: string | null;
    associateId: number | null;
    createdByUserId: string | null;
    createdOnUtc: string;
}

export interface CreateRoomReservationApiResponse {
    isSuccess: boolean;
    reservationId?: number;
    reservationCode?: string;
    status: ReservationStatus;
    sourceType: ReservationSourceType;
    sourceId: number | null;
    createdOn?: string;
    responseMessage?: string;
    isLocalFallback?: boolean;
}

export interface CancelRoomReservationPayload {
    reservationId: number;
    requestId?: string;
    hospitalId: number | null;
    reason: string;
    cancelledByUserId: string | null;
    cancelledAtUtc: string;
}

export interface CancelRoomReservationResponse {
    isSuccess: boolean;
    reservationId?: number;
    status: ReservationStatus;
    statusLabel: string;
    cancelledAtUtc: string;
    responseMessage?: string;
    isLocalFallback?: boolean;
}

export interface RoomReservationDraft {
    patient: RoomReservationPatient | null;

    sourceType: ReservationSourceType;
    sourceId: string;
    reservationReason: string;

    admissionDate: string;
    expectedDischarge: string;

    patientContact: string;
    emergencyName: string;
    emergencyPhone: string;

    attendingPhysician: string;
    attendingPhysicianDepartment: string;

    roomType: string;
    roomUnitId: number | null;
    roomId: number | null;
    bedId: number | null;
    amenities: string[];

    cleaningTime: string;
    cleaningFrequency: string;
    housekeepingNotes: string;

    dietaryPreferences: string[];
    foodAllergies: string;

    breakfastMain: string;
    breakfastSide: string;
    breakfastBeverage: string;

    lunchMain: string;
    lunchSide: string;
    lunchBeverage: string;

    dinnerMain: string;
    dinnerSide: string;
    dinnerBeverage: string;

    foodNotes: string;

    clinicalServices: string[];
    hospitalityServices: string[];

    priorityLevel: string;
    careNotes: string;

    consentAccurate: boolean;
    consentArrangements: boolean;
    consentAuthorize: boolean;
}

export interface SubmittedRoomReservationRecord {
    requestId: string;
    reservationId?: number;
    hospitalId: number | null;
    associateId: number | null;
    createdByUserId: string | null;
    patient: RoomReservationPatient;
    sourceType: ReservationSourceType;
    sourceLabel: string;
    sourceId: number | null;
    status: ReservationStatus;
    statusLabel: string;
    room: {
        roomUnitId: number | null;
        unitCode: string;
        roomId: number | null;
        roomNumber: string;
        bedId: number | null;
        bedLabel: string;
        ward: string;
        floor: string;
        roomTypeId: number | null;
        roomType: string;
        roomRate: number;
        amenities: string[];
    };
    tariffStaySegment: RoomTariffStaySegment;
    admissionDate: string;
    expectedDischarge: string;
    meals: {
        dietaryPreferences: string[];
        foodAllergies: string;
        breakfast: { main: string; side: string; beverage: string };
        lunch: { main: string; side: string; beverage: string };
        dinner: { main: string; side: string; beverage: string };
        notes: string;
    };
    services: {
        clinical: string[];
        hospitality: string[];
        priority: string;
        careNotes: string;
    };
    submittedAtUtc: string;
    isLocalFallback: boolean;
}

export interface ReservationHistoryRecord extends SubmittedRoomReservationRecord {
    cancelledAtUtc?: string;
    cancelReason?: string;
    cancelledByUserId?: string | null;
}