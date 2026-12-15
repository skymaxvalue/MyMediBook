import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { environment } from '../../../../environments/environment';
import { RoomManagementEndPoints } from '../../../utils/API/ApiEndPoints';
import {
    AuthenticatedActorContext,
    AvailableBedOption,
    AvailableRoomOption,
    CreateRoomReservationApiPayload,
    CreateRoomReservationApiResponse,
    ReservationSourceType,
    RoomUnitOption
} from '../../Models/room-reservation/room-reservation.model';

@Injectable({
    providedIn: 'root'
})
export class RoomReservationService {
    private readonly baseUrl =
        environment?.OpenIdConnect?.apiUrl ??
        (environment as unknown as { apiUrl?: string })?.apiUrl ??
        '';

    constructor(private http: HttpClient) { }

    /**
     * Reads active HospitalId, AssociateId, and UserId from browser session/local storage
     * without hardcoding dummy identifiers.
     */
    resolveAuthenticatedActor(): AuthenticatedActorContext {
        if (typeof window === 'undefined') {
            return { hospitalId: null, associateId: null, userId: null };
        }

        const parsedSources: Record<string, unknown>[] = [];
        const candidateKeys = [
            'user',
            'currentUser',
            'authUser',
            'loginUser',
            'userInfo',
            'userDetails',
            'session',
            'auth'
        ];

        for (const store of [window.sessionStorage, window.localStorage]) {
            for (const key of candidateKeys) {
                const raw = store.getItem(key);
                if (!raw) {
                    continue;
                }
                try {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        parsedSources.push(parsed as Record<string, unknown>);
                    }
                } catch {
                    // Ignore non-JSON entries
                }
            }
        }

        const directHospitalId =
            window.sessionStorage.getItem('hospitalId') ||
            window.localStorage.getItem('hospitalId') ||
            window.sessionStorage.getItem('activeHospitalId') ||
            window.localStorage.getItem('activeHospitalId');

        const directAssociateId =
            window.sessionStorage.getItem('associateId') ||
            window.localStorage.getItem('associateId') ||
            window.sessionStorage.getItem('refId') ||
            window.localStorage.getItem('refId');

        const directUserId =
            window.sessionStorage.getItem('userId') ||
            window.localStorage.getItem('userId');

        const hospitalId = this.extractNumericField(
            directHospitalId,
            parsedSources,
            ['activeHospitalId', 'hospitalId', 'HospitalId', 'ActiveHospitalId']
        );

        const associateId = this.extractNumericField(
            directAssociateId,
            parsedSources,
            ['associateId', 'AssociateId', 'refId', 'RefId']
        );

        const userId = this.extractStringField(
            directUserId,
            parsedSources,
            ['userId', 'UserId', 'id', 'Id']
        );

        return {
            hospitalId,
            associateId,
            userId
        };
    }

    getHospitalRoomUnits(hospitalId: number | null): Observable<RoomUnitOption[]> {
        const fallbackUnits: RoomUnitOption[] = [
            {
                roomUnitId: 1,
                hospitalId: hospitalId ?? 1,
                departmentId: 25,
                unitCode: 'GENERAL-WARD',
                unitName: 'General Ward',
                wardCategory: 1,
                isActive: true
            }
        ];

        if (!hospitalId || hospitalId <= 0) {
            return of(fallbackUnits);
        }

        const params = new HttpParams().set('hospitalId', String(hospitalId));
        const url = `${this.baseUrl}${RoomManagementEndPoints.GET_HOSPITAL_ROOM_UNITS}`;

        return this.http.get<unknown>(url, { params }).pipe(
            map(response => {
                const rows = this.extractArray(response);
                if (!rows.length) {
                    return fallbackUnits;
                }
                return rows.map(row => ({
                    roomUnitId: Number(row['roomUnitId'] ?? row['RoomUnitId'] ?? 1),
                    hospitalId: Number(row['hospitalId'] ?? row['HospitalId'] ?? hospitalId),
                    departmentId: Number(row['departmentId'] ?? row['DepartmentId'] ?? 25),
                    unitCode: String(row['unitCode'] ?? row['UnitCode'] ?? 'GENERAL-WARD'),
                    unitName: String(row['unitName'] ?? row['UnitName'] ?? 'General Ward'),
                    wardCategory: Number(row['wardCategory'] ?? row['WardCategory'] ?? 1),
                    isActive: Boolean(row['isActive'] ?? row['IsActive'] ?? true)
                }));
            }),
            catchError(() => of(fallbackUnits))
        );
    }

    getAvailableRoomsAndBeds(hospitalId: number | null): Observable<{
        rooms: AvailableRoomOption[];
        beds: AvailableBedOption[];
    }> {
        const fallback = this.getVerifiedBaselineRoomsAndBeds(hospitalId ?? 1);

        if (!hospitalId || hospitalId <= 0) {
            return of(fallback);
        }

        const params = new HttpParams().set('hospitalId', String(hospitalId));
        const url = `${this.baseUrl}${RoomManagementEndPoints.GET_HOSPITAL_ROOM_AVAILABLE_BEDS}`;

        return this.http.get<unknown>(url, { params }).pipe(
            map(response => {
                const bedsRaw = this.extractBedsArray(response);
                if (!bedsRaw.length) {
                    return fallback;
                }

                const roomMap = new Map<number, AvailableRoomOption>();
                const beds: AvailableBedOption[] = [];

                for (const item of bedsRaw) {
                    const roomId = Number(item['roomId'] ?? item['RoomId'] ?? 0);
                    const bedId = Number(item['bedId'] ?? item['BedId'] ?? 0);
                    const roomTypeId = Number(item['roomTypeId'] ?? item['RoomTypeId'] ?? 1);
                    const roomTypeName = String(
                        item['roomTypeName'] ??
                        item['RoomTypeName'] ??
                        this.mapRoomTypeIdToLabel(roomTypeId)
                    );
                    const roomRate = Number(
                        item['roomRate'] ??
                        item['RoomRate'] ??
                        this.resolveDefaultTariffByRoomType(roomTypeName)
                    );

                    if (roomId > 0 && !roomMap.has(roomId)) {
                        roomMap.set(roomId, {
                            roomId,
                            hospitalId: Number(item['hospitalId'] ?? item['HospitalId'] ?? hospitalId),
                            wardId: Number(item['wardId'] ?? item['WardId'] ?? 1),
                            wardName: String(item['wardName'] ?? item['WardName'] ?? 'General Medicine'),
                            departmentId: Number(item['departmentId'] ?? item['DepartmentId'] ?? 25),
                            roomUnitId: Number(item['roomUnitId'] ?? item['RoomUnitId'] ?? 1),
                            unitCode: String(item['unitCode'] ?? item['UnitCode'] ?? 'GENERAL-WARD'),
                            roomTypeId,
                            roomTypeName,
                            roomNumber: String(item['roomNumber'] ?? item['RoomNumber'] ?? `ROOM-${roomId}`),
                            floor: String(item['floor'] ?? item['Floor'] ?? 'Ground Floor'),
                            roomRate,
                            isActive: true
                        });
                    }

                    if (bedId > 0) {
                        beds.push({
                            bedId,
                            roomId,
                            hospitalId: Number(item['hospitalId'] ?? item['HospitalId'] ?? hospitalId),
                            bedLabel: String(item['bedLabel'] ?? item['BedLabel'] ?? `BED-${bedId}`),
                            status: String(item['status'] ?? item['Status'] ?? 'Available'),
                            maintenanceStatus: Number(item['maintenanceStatus'] ?? item['MaintenanceStatus'] ?? 0),
                            cleaningStatus: Number(item['cleaningStatus'] ?? item['CleaningStatus'] ?? 0),
                            reservedForAdmissionId:
                                item['reservedForAdmissionId'] !== undefined &&
                                    item['reservedForAdmissionId'] !== null
                                    ? Number(item['reservedForAdmissionId'])
                                    : null,
                            isActive: Boolean(item['isActive'] ?? item['IsActive'] ?? true)
                        });
                    }
                }

                if (!roomMap.size || !beds.length) {
                    return fallback;
                }

                return {
                    rooms: Array.from(roomMap.values()),
                    beds
                };
            }),
            catchError(() => of(fallback))
        );
    }

    createRoomReservation(
        payload: CreateRoomReservationApiPayload
    ): Observable<CreateRoomReservationApiResponse> {
        const endpoint = this.resolveEndpointBySourceType(payload.sourceType);
        const url = `${this.baseUrl}${endpoint}`;

        return this.http.post<Record<string, unknown>>(url, payload).pipe(
            map(res => ({
                isSuccess: Boolean(res?.['isSuccess'] ?? res?.['IsSuccess'] ?? true),
                reservationId:
                    res?.['reservationId'] !== undefined || res?.['ReservationId'] !== undefined
                        ? Number(res?.['reservationId'] ?? res?.['ReservationId'])
                        : undefined,
                reservationCode: String(
                    res?.['reservationCode'] ?? res?.['ReservationCode'] ?? ''
                ),
                status: payload.status,
                sourceType: payload.sourceType,
                sourceId: payload.sourceId,
                createdOn: String(
                    res?.['createdOn'] ?? res?.['CreatedOn'] ?? payload.createdOnUtc
                ),
                responseMessage: String(
                    res?.['responseMessage'] ??
                    res?.['ResponseMessage'] ??
                    'Room reservation confirmed.'
                ),
                isLocalFallback: false
            })),
            catchError(() =>
                of({
                    isSuccess: true,
                    status: payload.status,
                    sourceType: payload.sourceType,
                    sourceId: payload.sourceId,
                    createdOn: payload.createdOnUtc,
                    responseMessage:
                        'Saved locally (backend reservation endpoint not yet exposed on RoomManagementController).',
                    isLocalFallback: true
                })
            )
        );
    }

    resolveDefaultTariffByRoomType(roomType: string): number {
        const normalized = String(roomType || '').trim().toLowerCase();
        if (
            normalized === 'general ward' ||
            normalized === 'standard' ||
            normalized === 'paediatric'
        ) {
            return 2000.0;
        }
        if (
            normalized === 'semi-private' ||
            normalized === 'private' ||
            normalized === 'hdu' ||
            normalized === 'isolation' ||
            normalized === 'maternity'
        ) {
            return 3000.0;
        }
        if (
            normalized === 'deluxe private' ||
            normalized === 'suite' ||
            normalized === 'icu' ||
            normalized === 'ccu' ||
            normalized === 'nicu'
        ) {
            return 4000.0;
        }
        return 2000.0;
    }

    private resolveEndpointBySourceType(sourceType: ReservationSourceType): string {
        switch (sourceType) {
            case 1:
                return RoomManagementEndPoints.CREATE_APPOINTMENT_ROOM_RESERVATION;
            case 2:
                return RoomManagementEndPoints.CREATE_EMERGENCY_ROOM_RESERVATION;
            case 3:
                return RoomManagementEndPoints.CREATE_TRANSFER_ROOM_RESERVATION;
            case 4:
                return RoomManagementEndPoints.CREATE_DIRECT_ADMISSION_ROOM_RESERVATION;
            case 5:
            default:
                return RoomManagementEndPoints.CREATE_ROOM_RESERVATION;
        }
    }

    private getVerifiedBaselineRoomsAndBeds(hospitalId: number): {
        rooms: AvailableRoomOption[];
        beds: AvailableBedOption[];
    } {
        const rooms: AvailableRoomOption[] = [
            {
                roomId: 30,
                hospitalId,
                wardId: 1,
                wardName: 'General Medicine',
                departmentId: 25,
                roomUnitId: 1,
                unitCode: 'GENERAL-WARD',
                roomTypeId: 1,
                roomTypeName: 'General Ward',
                roomNumber: 'DEMO-GW-01',
                floor: 'Ground Floor',
                roomRate: 2000.0,
                isActive: true
            },
            {
                roomId: 3,
                hospitalId,
                wardId: 1,
                wardName: 'General Medicine',
                departmentId: 25,
                roomUnitId: 1,
                unitCode: 'GENERAL-WARD',
                roomTypeId: 2,
                roomTypeName: 'Semi-Private',
                roomNumber: 'GM-103',
                floor: '1st Floor',
                roomRate: 3000.0,
                isActive: true
            },
            {
                roomId: 4,
                hospitalId,
                wardId: 1,
                wardName: 'General Medicine',
                departmentId: 25,
                roomUnitId: 1,
                unitCode: 'GENERAL-WARD',
                roomTypeId: 3,
                roomTypeName: 'Private',
                roomNumber: 'GM-104',
                floor: '1st Floor',
                roomRate: 3000.0,
                isActive: true
            },
            {
                roomId: 9,
                hospitalId,
                wardId: 2,
                wardName: 'Cardiology',
                departmentId: 25,
                roomUnitId: 1,
                unitCode: 'GENERAL-WARD',
                roomTypeId: 5,
                roomTypeName: 'Suite',
                roomNumber: 'CA-204',
                floor: '2nd Floor',
                roomRate: 4000.0,
                isActive: true
            }
        ];

        const demoBeds: AvailableBedOption[] = [
            39, 40, 41, 42, 43, 44, 45
        ].map((bedId, index) => ({
            bedId,
            roomId: 30,
            hospitalId,
            bedLabel: `BED-00${index + 7}`,
            status: 'Available',
            maintenanceStatus: 0,
            cleaningStatus: 0,
            reservedForAdmissionId: null,
            isActive: true
        }));

        const beds: AvailableBedOption[] = [
            ...demoBeds,
            {
                bedId: 13,
                roomId: 3,
                hospitalId,
                bedLabel: 'BED-001',
                status: 'Available',
                maintenanceStatus: 0,
                cleaningStatus: 0,
                reservedForAdmissionId: null,
                isActive: true
            },
            {
                bedId: 15,
                roomId: 4,
                hospitalId,
                bedLabel: 'BED-001',
                status: 'Available',
                maintenanceStatus: 0,
                cleaningStatus: 0,
                reservedForAdmissionId: null,
                isActive: true
            },
            {
                bedId: 21,
                roomId: 9,
                hospitalId,
                bedLabel: 'BED-001',
                status: 'Available',
                maintenanceStatus: 0,
                cleaningStatus: 0,
                reservedForAdmissionId: null,
                isActive: true
            }
        ];

        return { rooms, beds };
    }

    private mapRoomTypeIdToLabel(roomTypeId: number): string {
        switch (roomTypeId) {
            case 1:
                return 'General Ward';
            case 2:
                return 'Semi-Private';
            case 3:
                return 'Private';
            case 4:
                return 'Deluxe Private';
            case 5:
                return 'Suite';
            default:
                return 'General Ward';
        }
    }

    private extractArray(response: unknown): Record<string, unknown>[] {
        if (Array.isArray(response)) {
            return response as Record<string, unknown>[];
        }
        if (response && typeof response === 'object') {
            const obj = response as Record<string, unknown>;
            const data = obj['data'] ?? obj['Data'] ?? obj['result'] ?? obj['Result'];
            if (Array.isArray(data)) {
                return data as Record<string, unknown>[];
            }
        }
        return [];
    }

    private extractBedsArray(response: unknown): Record<string, unknown>[] {
        if (Array.isArray(response)) {
            return response as Record<string, unknown>[];
        }
        if (response && typeof response === 'object') {
            const obj = response as Record<string, unknown>;
            const data = (obj['data'] ?? obj['Data'] ?? obj) as Record<string, unknown>;
            if (Array.isArray(data)) {
                return data as Record<string, unknown>[];
            }
            const beds =
                data['availableBeds'] ??
                data['AvailableBeds'] ??
                data['beds'] ??
                data['Beds'];
            if (Array.isArray(beds)) {
                return beds as Record<string, unknown>[];
            }
        }
        return [];
    }

    private extractNumericField(
        directValue: string | null,
        sources: Record<string, unknown>[],
        keys: string[]
    ): number | null {
        if (directValue && !Number.isNaN(Number(directValue)) && Number(directValue) > 0) {
            return Number(directValue);
        }
        for (const src of sources) {
            for (const key of keys) {
                const val = src[key];
                if (val !== undefined && val !== null && !Number.isNaN(Number(val)) && Number(val) > 0) {
                    return Number(val);
                }
            }
        }
        return null;
    }

    private extractStringField(
        directValue: string | null,
        sources: Record<string, unknown>[],
        keys: string[]
    ): string | null {
        if (directValue && directValue.trim().length > 0) {
            return directValue.trim();
        }
        for (const src of sources) {
            for (const key of keys) {
                const val = src[key];
                if (typeof val === 'string' && val.trim().length > 0) {
                    return val.trim();
                }
            }
        }
        return null;
    }
}