import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { environment } from '../../../../environments/environment';
import { RoomManagementEndPoints } from '../../../utils/API/ApiEndPoints';
import { readUser } from '../../../utils/auth/auth.utils';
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
     * Reads HospitalId, AssociateId (refId) and UserId from the logged-in user
     * record that the auth effects store under localStorage 'user'.
     */
    resolveAuthenticatedActor(): AuthenticatedActorContext {
        const user = readUser() as Record<string, unknown> | null;
        if (!user || typeof user !== 'object') {
            return { hospitalId: null, associateId: null, userId: null };
        }

        const toPositiveNumber = (value: unknown): number | null => {
            const parsed = Number(value);
            return value !== null && value !== undefined && Number.isFinite(parsed) && parsed > 0
                ? parsed
                : null;
        };

        const rawUserId = user['userId'] ?? user['UserId'];

        return {
            hospitalId: toPositiveNumber(user['activeHospitalId'] ?? user['hospitalId']),
            associateId: toPositiveNumber(user['refId']),
            userId:
                rawUserId !== null && rawUserId !== undefined && String(rawUserId).trim()
                    ? String(rawUserId).trim()
                    : null
        };
    }

    getAvailableRoomsAndBeds(hospitalId: number | null): Observable<{
        rooms: AvailableRoomOption[];
        beds: AvailableBedOption[];
    }> {
        const empty = { rooms: [] as AvailableRoomOption[], beds: [] as AvailableBedOption[] };

        if (!hospitalId || hospitalId <= 0) {
            return of(empty);
        }

        const params = new HttpParams().set('hospitalId', String(hospitalId));
        const url = `${this.baseUrl}${RoomManagementEndPoints.GET_HOSPITAL_ROOM_AVAILABLE_BEDS}`;

        return this.http.get<unknown>(url, { params }).pipe(
            map(response => {
                // API shape: HospitalRoomAvailableBedsModel { rooms, beds, amenities }
                const body = (response && typeof response === 'object'
                    ? response
                    : {}) as Record<string, unknown>;
                const roomRows = this.asRows(body['rooms'] ?? body['Rooms']);
                const bedRows = this.asRows(body['beds'] ?? body['Beds']);

                const rooms: AvailableRoomOption[] = roomRows
                    .map(row => {
                        const roomTypeId = Number(row['roomTypeId'] ?? row['RoomTypeId'] ?? 0);
                        const roomTypeName = String(
                            row['roomTypeName'] ?? row['RoomTypeName'] ?? this.mapRoomTypeIdToLabel(roomTypeId)
                        );
                        const dailyRate = Number(row['dailyRate'] ?? row['DailyRate'] ?? 0);
                        const wardId = Number(row['wardId'] ?? row['WardId'] ?? 0);
                        const wardName = String(row['wardName'] ?? row['WardName'] ?? '');
                        const floor = row['floor'] ?? row['Floor'];
                        return {
                            roomId: Number(row['roomId'] ?? row['RoomId'] ?? 0),
                            hospitalId,
                            wardId,
                            wardName,
                            departmentId: null,
                            // The API has no room-unit concept yet; wards act as the unit.
                            roomUnitId: wardId || null,
                            unitCode: wardName,
                            roomTypeId,
                            roomTypeName,
                            roomNumber: String(row['roomNumber'] ?? row['RoomNumber'] ?? ''),
                            floor: floor === null || floor === undefined ? '' : `Floor ${floor}`,
                            roomRate: dailyRate > 0
                                ? dailyRate
                                : this.resolveDefaultTariffByRoomType(roomTypeName),
                            isActive: true
                        };
                    })
                    .filter(room => room.roomId > 0);

                const beds: AvailableBedOption[] = bedRows
                    .map(row => ({
                        bedId: Number(row['bedId'] ?? row['BedId'] ?? 0),
                        roomId: Number(row['roomId'] ?? row['RoomId'] ?? 0),
                        hospitalId,
                        bedLabel: String(row['bedLabel'] ?? row['BedLabel'] ?? ''),
                        status: String(row['status'] ?? row['Status'] ?? ''),
                        maintenanceStatus: Number(row['maintenanceStatus'] ?? row['MaintenanceStatus'] ?? 0),
                        cleaningStatus: Number(row['cleaningStatus'] ?? row['CleaningStatus'] ?? 0),
                        reservedForAdmissionId: this.toNullableNumber(
                            row['reservedForAdmissionId'] ?? row['ReservedForAdmissionId']
                        ),
                        // USP_GetHospitalRoomAvailableBeds returns only active beds but has no
                        // IsActive column, so the API always serialises isActive: false here.
                        isActive: true
                    }))
                    .filter(bed => bed.bedId > 0 && bed.roomId > 0);

                return { rooms, beds };
            }),
            catchError(() => of(empty))
        );
    }

    /** Wards that have available rooms, shown as the "Ward Unit" choices. */
    buildWardUnits(rooms: AvailableRoomOption[], hospitalId: number | null): RoomUnitOption[] {
        const units = new Map<number, RoomUnitOption>();
        for (const room of rooms) {
            if (room.roomUnitId && !units.has(room.roomUnitId)) {
                units.set(room.roomUnitId, {
                    roomUnitId: room.roomUnitId,
                    hospitalId: hospitalId ?? room.hospitalId,
                    departmentId: 0,
                    unitCode: room.unitCode,
                    unitName: room.wardName,
                    wardCategory: 0,
                    isActive: true
                });
            }
        }
        return Array.from(units.values());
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
            }))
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

    private asRows(value: unknown): Record<string, unknown>[] {
        return Array.isArray(value)
            ? value.filter(row => row && typeof row === 'object') as Record<string, unknown>[]
            : [];
    }

    private toNullableNumber(value: unknown): number | null {
        if (value === undefined || value === null || value === '') {
            return null;
        }
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    }
}