
export interface Bed {
    no: string;
    type: string;
    status: string;
    cleaningStatus: string;
    patientStatus: string;
    remarks?: string;
}

export interface Room {
    id: string;
    roomNo: string;
    roomName: string;
    facility: string;
    building: string;
    floor: string;
    ward: string;
    roomType: string;
    roomStatus: string;
    recordStatus: string;
    genderRestriction: string;
    description: string;
    facilities: string[];
    totalBeds: number;
    beds: Bed[];
    dailyCharge: number | null;
    ratePlan: string;
    billingCategory: string;

    [key: string]: any;
}
export interface RoomTypeConfig {
    min: number;
    max: number;
    def: number;
    beds: string;
    desc: string;
}

export interface RoomStatusCount {
    value: string;
    count: number;
}

export interface RoomMasterDraft {
    data: Partial<Room>;
}
export interface NewRoomForm extends Partial<Room> {
    layout?: string;
    roomSize?: number | null;
    doors?: number;
    orientation?: string;
    windowView?: string;
    attachedBathroom?: string;

    bedType?: string;
    bedPrefix?: string;
    startFrom?: number;
    autoNumber?: boolean;
    bedAmenities?: string[];
    bedAmenityOther?: string;

    patientCategory?: string;
    infection?: string;
    isolation?: string;
    negativePressure?: string;
    oxygen?: string;
    emergencyEquipment?: string;
    accessibility?: string[];
    clinicalNotes?: string;

    effectiveFrom?: string;
    effectiveTo?: string;
    additionalCharges?: number | null;
    billingNotes?: string;
}
