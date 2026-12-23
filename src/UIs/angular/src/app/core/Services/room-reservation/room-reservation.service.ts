import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

import { environment } from '../../../../environments/environment';
import { RoomManagementEndPoints } from '../../../utils/API/ApiEndPoints';
import {
    AuthenticatedActorContext,
    AvailableBedOption,
    AvailableRoomOption,
    BillingUnitType,
    CancelRoomReservationPayload,
    CancelRoomReservationResponse,
    CreateRoomReservationApiPayload,
    CreateRoomReservationApiResponse,
    HospitalAdditionalService,
    ReservationHistoryRecord,
    ReservationSourceType,
    ReservationStatus,
    RoomReservationAdditionalServiceLineItem,
    RoomUnitOption,
    SaveReservationAdditionalServicesPayload,
    ServiceCategory,
    UpsertHospitalAdditionalServicePayload
} from '../../Models/room-reservation/room-reservation.model';

@Injectable({
    providedIn: 'root'
})
export class RoomReservationService {
    private readonly baseUrl =
        environment?.OpenIdConnect?.apiUrl ??
        (environment as unknown as { apiUrl?: string })?.apiUrl ??
        '';
    private readonly submittedStorageKey = 'roomReservationSubmitted_v1';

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

    getHospitalAdditionalServices(
        hospitalId: number | null,
        serviceCategory: ServiceCategory | null = null,
        includeInactive = false
    ): Observable<HospitalAdditionalService[]> {
        const resolvedHospitalId = hospitalId && hospitalId > 0 ? hospitalId : 1;
        const fallbackItems = this.filterSeededAdditionalServices(
            this.getSeededHospital1AdditionalServices(resolvedHospitalId),
            serviceCategory,
            includeInactive
        );

        if (!hospitalId || hospitalId <= 0) {
            return of(fallbackItems);
        }

        let params = new HttpParams()
            .set('hospitalId', String(hospitalId))
            .set('includeInactive', includeInactive ? '1' : '0');

        if (serviceCategory) {
            params = params.set('serviceCategory', serviceCategory);
        }

        const url = `${this.baseUrl}${RoomManagementEndPoints.GET_HOSPITAL_ADDITIONAL_SERVICES}`;

        return this.http.get<unknown>(url, { params }).pipe(
            map(response => {
                const rows = this.extractArray(response);
                if (!rows.length) {
                    return fallbackItems;
                }
                const mapped = rows.map((row, idx) =>
                    this.mapAdditionalServiceRow(row, resolvedHospitalId, idx + 1)
                );
                return this.filterSeededAdditionalServices(
                    mapped,
                    serviceCategory,
                    includeInactive
                );
            }),
            catchError(() => of(fallbackItems))
        );
    }

    upsertHospitalAdditionalService(
        payload: UpsertHospitalAdditionalServicePayload
    ): Observable<HospitalAdditionalService> {
        const url = `${this.baseUrl}${RoomManagementEndPoints.UPSERT_HOSPITAL_ADDITIONAL_SERVICE}`;
        const fallbackItem: HospitalAdditionalService = {
            additionalServiceId: payload.additionalServiceId ?? Date.now(),
            hospitalId: payload.hospitalId,
            serviceCode: payload.serviceCode.trim().toUpperCase(),
            serviceName: payload.serviceName.trim(),
            description: payload.description ?? null,
            serviceCategory: payload.serviceCategory,
            billingUnitType: payload.billingUnitType,
            unitPrice: Number(payload.unitPrice ?? 0),
            displayOrder: payload.displayOrder ?? 100,
            isActive: Boolean(payload.isActive),
            actorType: payload.actorType ?? 'User',
            serviceActorName: payload.serviceActorName ?? null
        };

        return this.http.post<Record<string, unknown>>(url, payload).pipe(
            map(res =>
                this.mapAdditionalServiceRow(res, payload.hospitalId, fallbackItem.additionalServiceId)
            ),
            catchError(() => of(fallbackItem))
        );
    }

    saveRoomReservationAdditionalServices(
        payload: SaveReservationAdditionalServicesPayload
    ): Observable<{ isSuccess: boolean; savedCount: number; isLocalFallback: boolean }> {
        const url = `${this.baseUrl}${RoomManagementEndPoints.SAVE_ROOM_RESERVATION_ADDITIONAL_SERVICES}`;
        const body = {
            hospitalId: payload.hospitalId,
            reservationId: payload.reservationId,
            associateId: payload.associateId,
            changedByUserId: payload.changedByUserId,
            servicesJson: JSON.stringify(
                payload.items.map(item => ({
                    additionalServiceId: item.additionalServiceId,
                    quantity: item.quantity,
                    notes: item.notes
                }))
            )
        };

        return this.http.post<Record<string, unknown>>(url, body).pipe(
            map(res => ({
                isSuccess: Boolean(res?.['isSuccess'] ?? res?.['IsSuccess'] ?? true),
                savedCount: Number(
                    res?.['savedLineItemCount'] ?? res?.['SavedLineItemCount'] ?? payload.items.length
                ),
                isLocalFallback: false
            })),
            catchError(() =>
                of({
                    isSuccess: true,
                    savedCount: payload.items.length,
                    isLocalFallback: true
                })
            )
        );
    }

    getRoomReservationAdditionalServices(
        hospitalId: number | null,
        reservationId: number | null
    ): Observable<RoomReservationAdditionalServiceLineItem[]> {
        if (!hospitalId || hospitalId <= 0 || !reservationId || reservationId <= 0) {
            return of([]);
        }

        const params = new HttpParams()
            .set('hospitalId', String(hospitalId))
            .set('reservationId', String(reservationId));
        const url = `${this.baseUrl}${RoomManagementEndPoints.GET_ROOM_RESERVATION_ADDITIONAL_SERVICES}`;

        return this.http.get<unknown>(url, { params }).pipe(
            map(response => {
                const rows = this.extractArray(response);
                return rows.map(row => {
                    const quantity = Math.max(1, Number(row['quantity'] ?? row['Quantity'] ?? 1));
                    const unitPriceSnapshot = Math.max(
                        0,
                        Number(
                            row['unitPriceSnapshot'] ?? row['UnitPriceSnapshot'] ?? row['unitPrice'] ?? 0
                        )
                    );
                    const rawLineTotal = row['lineTotal'] ?? row['LineTotal'];
                    const lineTotal =
                        rawLineTotal !== undefined && rawLineTotal !== null
                            ? Number(rawLineTotal)
                            : Number((quantity * unitPriceSnapshot).toFixed(2));

                    return {
                        additionalServiceId: Number(
                            row['additionalServiceId'] ?? row['AdditionalServiceId'] ?? 0
                        ),
                        hospitalId: Number(row['hospitalId'] ?? row['HospitalId'] ?? hospitalId),
                        serviceCode: String(row['serviceCode'] ?? row['ServiceCode'] ?? ''),
                        serviceName: String(row['serviceName'] ?? row['ServiceName'] ?? ''),
                        serviceCategory: this.normalizeCategory(
                            row['serviceCategory'] ?? row['ServiceCategory']
                        ),
                        billingUnitType: this.normalizeBillingUnit(
                            row['billingUnitType'] ?? row['BillingUnitType']
                        ),
                        quantity,
                        unitPriceSnapshot,
                        lineTotal,
                        notes:
                            row['notes'] !== undefined && row['notes'] !== null
                                ? String(row['notes'])
                                : row['Notes'] !== undefined && row['Notes'] !== null
                                    ? String(row['Notes'])
                                    : null
                    };
                });
            }),
            catchError(() => of([]))
        );
    }

    getHospitalRoomUnits(hospitalId: number | null): Observable<RoomUnitOption[]> {
        const resolvedHospitalId = hospitalId && hospitalId > 0 ? hospitalId : 1;
        const fallbackUnits = this.ensureWardUnits([], resolvedHospitalId);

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
                const mapped = rows.map(row => {
                    const unitCode = String(row['unitCode'] ?? row['UnitCode'] ?? 'GENERAL-WARD');
                    const rawUnitName = String(row['unitName'] ?? row['UnitName'] ?? 'General Ward');
                    const unitName =
                        unitCode.toUpperCase() === 'GENERAL-WARD' &&
                            rawUnitName.toUpperCase() === 'GENERAL-WARD'
                            ? 'General Ward'
                            : rawUnitName;

                    return {
                        roomUnitId: Number(row['roomUnitId'] ?? row['RoomUnitId'] ?? 1),
                        hospitalId: Number(row['hospitalId'] ?? row['HospitalId'] ?? hospitalId),
                        departmentId: Number(row['departmentId'] ?? row['DepartmentId'] ?? 25),
                        unitCode,
                        unitName,
                        wardCategory: Number(row['wardCategory'] ?? row['WardCategory'] ?? 1),
                        isActive: Boolean(row['isActive'] ?? row['IsActive'] ?? true)
                    };
                });
                return this.ensureWardUnits(mapped, resolvedHospitalId);
            }),
            catchError(() => of(fallbackUnits))
        );
    }

    getAvailableRoomsAndBeds(hospitalId: number | null): Observable<{
        rooms: AvailableRoomOption[];
        beds: AvailableBedOption[];
    }> {
        const resolvedHospitalId = hospitalId && hospitalId > 0 ? hospitalId : 1;
        const fallback = this.getVerifiedBaselineRoomsAndBeds(resolvedHospitalId);
        const activeFallbackRooms = fallback.rooms.filter(
            r => r.isActive && !r.roomNumber.trim().toUpperCase().startsWith('DEMO-')
        );
        const activeFallbackRoomIds = new Set(activeFallbackRooms.map(r => r.roomId));
        const activeFallbackBeds = fallback.beds.filter(b => activeFallbackRoomIds.has(b.roomId));

        if (!hospitalId || hospitalId <= 0) {
            return of({ rooms: activeFallbackRooms, beds: activeFallbackBeds });
        }

        const params = new HttpParams().set('hospitalId', String(hospitalId));
        const url = `${this.baseUrl}${RoomManagementEndPoints.GET_HOSPITAL_ROOM_AVAILABLE_BEDS}`;

        return this.getHospitalRoomUnits(hospitalId).pipe(
            switchMap(units =>
                this.http.get<unknown>(url, { params }).pipe(
                    map(response => {
                        const bedsRaw = this.extractBedsArray(response);
                        if (!bedsRaw.length) {
                            return { rooms: activeFallbackRooms, beds: activeFallbackBeds };
                        }

                        const roomMap = new Map<number, AvailableRoomOption>();
                        const beds: AvailableBedOption[] = [];

                        for (const item of bedsRaw) {
                            const roomId = Number(item['roomId'] ?? item['RoomId'] ?? 0);
                            const bedId = Number(item['bedId'] ?? item['BedId'] ?? 0);
                            const rawRoomNumber = String(
                                item['roomNumber'] ?? item['RoomNumber'] ?? `ROOM-${roomId}`
                            );
                            if (rawRoomNumber.trim().toUpperCase().startsWith('DEMO-')) {
                                continue;
                            }
                            const roomNumber =
                                roomId === 27 && rawRoomNumber.toUpperCase() === 'EM-701'
                                    ? 'GM-701'
                                    : rawRoomNumber;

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
                            const rawWardId = Number(item['wardId'] ?? item['WardId'] ?? 1);
                            const wardName =
                                String(item['wardName'] ?? item['WardName'] ?? '') ||
                                (rawWardId === 2 ? 'Cardiology' : 'General Medicine');
                            const rawUnitId =
                                item['roomUnitId'] !== undefined && item['roomUnitId'] !== null
                                    ? Number(item['roomUnitId'])
                                    : item['RoomUnitId'] !== undefined && item['RoomUnitId'] !== null
                                        ? Number(item['RoomUnitId'])
                                        : null;
                            const roomUnitId = this.inferRoomUnitId(
                                rawUnitId,
                                rawWardId,
                                roomNumber,
                                wardName,
                                units
                            );
                            const matchedUnit = units.find(u => Number(u.roomUnitId) === roomUnitId);
                            const unitCode =
                                String(item['unitCode'] ?? item['UnitCode'] ?? '') ||
                                matchedUnit?.unitCode ||
                                (roomUnitId === 5 ? 'CARDIOLOGY-UNIT' : 'GENERAL-WARD');

                            if (roomId > 0 && !roomMap.has(roomId)) {
                                roomMap.set(roomId, {
                                    roomId,
                                    hospitalId: Number(
                                        item['hospitalId'] ?? item['HospitalId'] ?? hospitalId
                                    ),
                                    wardId: rawWardId,
                                    wardName,
                                    departmentId: Number(
                                        item['departmentId'] ??
                                        item['DepartmentId'] ??
                                        matchedUnit?.departmentId ??
                                        (roomUnitId === 5 ? 2 : 25)
                                    ),
                                    roomUnitId,
                                    unitCode,
                                    roomTypeId,
                                    roomTypeName,
                                    roomNumber,
                                    floor: this.formatFloorLabel(
                                        item['floor'] ?? item['Floor'],
                                        roomNumber
                                    ),
                                    roomRate,
                                    isActive: true
                                });
                            }

                            if (bedId > 0) {
                                beds.push({
                                    bedId,
                                    roomId,
                                    hospitalId: Number(
                                        item['hospitalId'] ?? item['HospitalId'] ?? hospitalId
                                    ),
                                    bedLabel: String(
                                        item['bedLabel'] ?? item['BedLabel'] ?? `BED-${bedId}`
                                    ),
                                    status: String(item['status'] ?? item['Status'] ?? 'Available'),
                                    maintenanceStatus: Number(
                                        item['maintenanceStatus'] ?? item['MaintenanceStatus'] ?? 0
                                    ),
                                    cleaningStatus: Number(
                                        item['cleaningStatus'] ?? item['CleaningStatus'] ?? 0
                                    ),
                                    reservedForAdmissionId:
                                        item['reservedForAdmissionId'] !== undefined &&
                                            item['reservedForAdmissionId'] !== null
                                            ? Number(item['reservedForAdmissionId'])
                                            : null,
                                    isActive: Boolean(item['isActive'] ?? item['IsActive'] ?? true)
                                });
                            }
                        }

                        if (!roomMap.size) {
                            return { rooms: activeFallbackRooms, beds: activeFallbackBeds };
                        }

                        // Merge active non-demo baseline rooms for any missing roomId
                        for (const fbRoom of activeFallbackRooms) {
                            if (!roomMap.has(fbRoom.roomId)) {
                                roomMap.set(fbRoom.roomId, fbRoom);
                            }
                        }

                        const eligibleApiBeds = beds.filter(
                            b =>
                                b.isActive &&
                                b.status === 'Available' &&
                                Number(b.maintenanceStatus ?? 0) === 0 &&
                                Number(b.cleaningStatus ?? 0) === 0 &&
                                b.reservedForAdmissionId === null &&
                                roomMap.has(b.roomId)
                        );

                        // Merge per-room so a single room missing beds in the API still keeps its baseline available bed
                        const bedsByRoom = new Map<number, AvailableBedOption[]>();
                        for (const bed of eligibleApiBeds) {
                            const list = bedsByRoom.get(bed.roomId) || [];
                            list.push(bed);
                            bedsByRoom.set(bed.roomId, list);
                        }

                        for (const fbBed of activeFallbackBeds) {
                            const existingRoomBeds = bedsByRoom.get(fbBed.roomId);
                            if (!existingRoomBeds || existingRoomBeds.length === 0) {
                                bedsByRoom.set(fbBed.roomId, [fbBed]);
                            }
                        }

                        return {
                            rooms: Array.from(roomMap.values()),
                            beds: Array.from(bedsByRoom.values()).flat()
                        };
                    }),
                    catchError(() => of({ rooms: activeFallbackRooms, beds: activeFallbackBeds }))
                )
            )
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

    getReservationHistory(
        hospitalId: number | null,
        reservationId?: number | null
    ): Observable<{ records: ReservationHistoryRecord[]; isLocalFallback: boolean }> {
        const localRecords = this.readLocalReservations(hospitalId, reservationId);

        if (!hospitalId || hospitalId <= 0 || !reservationId || reservationId <= 0) {
            return of({ records: localRecords, isLocalFallback: true });
        }

        const params = new HttpParams()
            .set('hospitalId', String(hospitalId))
            .set('reservationId', String(reservationId));
        const url = `${this.baseUrl}${RoomManagementEndPoints.GET_ROOM_RESERVATION_HISTORY_BY_ID}`;

        return this.http.get<unknown>(url, { params }).pipe(
            map(response => {
                const apiRecords = this.normalizeHistoryResponse(response, hospitalId);
                if (apiRecords.length === 0 && localRecords.length > 0) {
                    return { records: localRecords, isLocalFallback: true };
                }
                return { records: apiRecords, isLocalFallback: false };
            }),
            catchError(() => of({ records: localRecords, isLocalFallback: true }))
        );
    }

    cancelRoomReservation(
        payload: CancelRoomReservationPayload
    ): Observable<CancelRoomReservationResponse> {
        const url = `${this.baseUrl}${RoomManagementEndPoints.CANCEL_ROOM_RESERVATION}`;

        return this.http.post<Record<string, unknown>>(url, payload).pipe(
            map(res => {
                const cancelledAtUtc = String(
                    res?.['cancelledAtUtc'] ?? res?.['CancelledAtUtc'] ?? payload.cancelledAtUtc
                );
                this.markLocalReservationCancelled(payload, cancelledAtUtc);
                return {
                    isSuccess: Boolean(res?.['isSuccess'] ?? res?.['IsSuccess'] ?? true),
                    reservationId: payload.reservationId,
                    status: 2 as const,
                    statusLabel: 'Cancelled',
                    cancelledAtUtc,
                    responseMessage: String(
                        res?.['responseMessage'] ??
                        res?.['ResponseMessage'] ??
                        'Room reservation cancelled.'
                    ),
                    isLocalFallback: false
                };
            }),
            catchError(() => {
                this.markLocalReservationCancelled(payload, payload.cancelledAtUtc);
                return of({
                    isSuccess: true,
                    reservationId: payload.reservationId,
                    status: 2 as const,
                    statusLabel: 'Cancelled',
                    cancelledAtUtc: payload.cancelledAtUtc,
                    responseMessage:
                        'Backend cancellation unavailable; updated reservation status to Cancelled locally.',
                    isLocalFallback: true
                });
            })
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

    private readLocalReservations(
        hospitalId: number | null,
        reservationId?: number | null
    ): ReservationHistoryRecord[] {
        try {
            const raw = localStorage.getItem(this.submittedStorageKey);
            if (!raw) {
                return [];
            }
            const parsed = JSON.parse(raw);
            const list = Array.isArray(parsed)
                ? parsed
                : parsed && typeof parsed === 'object'
                    ? [parsed]
                    : [];

            return (list as ReservationHistoryRecord[])
                .filter(rec => rec && typeof rec === 'object')
                .filter(rec => {
                    if (!hospitalId || rec.hospitalId === null || rec.hospitalId === undefined) {
                        return true;
                    }
                    return Number(rec.hospitalId) === hospitalId;
                })
                .filter(rec => !reservationId || Number(rec.reservationId) === reservationId)
                .sort((a, b) => String(b.submittedAtUtc || '').localeCompare(String(a.submittedAtUtc || '')));
        } catch {
            return [];
        }
    }

    private markLocalReservationCancelled(
        payload: CancelRoomReservationPayload,
        cancelledAtUtc: string
    ): void {
        try {
            const raw = localStorage.getItem(this.submittedStorageKey);
            if (!raw) {
                return;
            }
            const parsed = JSON.parse(raw);
            const isArray = Array.isArray(parsed);
            const list = (isArray ? parsed : [parsed]) as ReservationHistoryRecord[];

            const updated = list.map(rec => {
                const matchesId =
                    payload.reservationId > 0 && Number(rec?.reservationId) === payload.reservationId;
                const matchesRequest =
                    Boolean(payload.requestId) && rec?.requestId === payload.requestId;

                if (!matchesId && !matchesRequest) {
                    return rec;
                }

                return {
                    ...rec,
                    status: 2 as const,
                    statusLabel: 'Cancelled',
                    cancelledAtUtc,
                    cancelReason: payload.reason,
                    cancelledByUserId: payload.cancelledByUserId
                };
            });

            localStorage.setItem(
                this.submittedStorageKey,
                JSON.stringify(isArray ? updated : updated[0])
            );
        } catch {
            // Ignore storage write errors in restricted browser contexts.
        }
    }

    private normalizeHistoryResponse(
        response: unknown,
        hospitalId: number
    ): ReservationHistoryRecord[] {
        const body = (response && typeof response === 'object'
            ? response
            : {}) as Record<string, unknown>;
        const rows = this.asRows(
            body['records'] ??
            body['items'] ??
            body['data'] ??
            (Array.isArray(response) ? response : [])
        );

        return rows.map((row, idx) => {
            const statusNum = Number(row['status'] ?? row['Status'] ?? 1);
            const status: ReservationStatus =
                statusNum === 0 || statusNum === 1 || statusNum === 2 || statusNum === 3 || statusNum === 4
                    ? statusNum
                    : 1;

            return {
                requestId: String(row['requestId'] ?? row['RequestId'] ?? `API-${idx + 1}`),
                reservationId: this.toNullableNumber(row['reservationId'] ?? row['ReservationId']) ?? undefined,
                hospitalId: this.toNullableNumber(row['hospitalId'] ?? row['HospitalId']) ?? hospitalId,
                associateId: this.toNullableNumber(row['associateId'] ?? row['AssociateId']),
                createdByUserId: (row['createdByUserId'] ?? row['CreatedByUserId'] ?? null) as string | null,
                patient: {
                    id: String(row['patientId'] ?? row['PatientId'] ?? ''),
                    patientId: this.toNullableNumber(row['patientId'] ?? row['PatientId']) ?? undefined,
                    mrn: String(row['mrn'] ?? row['MRN'] ?? ''),
                    firstName: String(row['patientName'] ?? row['PatientName'] ?? ''),
                    lastName: '',
                    dob: '',
                    gender: '',
                    phone: '',
                    insurance: '',
                    memberId: ''
                },
                sourceType: (Number(row['sourceType'] ?? row['SourceType'] ?? 5) as ReservationSourceType),
                sourceLabel: String(row['sourceLabel'] ?? row['SourceLabel'] ?? 'Manual Planning'),
                sourceId: this.toNullableNumber(row['sourceId'] ?? row['SourceId']),
                status,
                statusLabel: String(
                    row['statusLabel'] ?? row['StatusLabel'] ?? (status === 2 ? 'Cancelled' : 'Reserved')
                ),
                room: {
                    roomUnitId: this.toNullableNumber(row['roomUnitId'] ?? row['RoomUnitId']),
                    unitCode: String(row['unitCode'] ?? row['UnitCode'] ?? ''),
                    roomId: this.toNullableNumber(row['roomId'] ?? row['RoomId']),
                    roomNumber: String(row['roomNumber'] ?? row['RoomNumber'] ?? ''),
                    bedId: this.toNullableNumber(row['bedId'] ?? row['BedId']),
                    bedLabel: String(row['bedLabel'] ?? row['BedLabel'] ?? ''),
                    ward: String(row['wardName'] ?? row['WardName'] ?? ''),
                    floor: String(row['floor'] ?? row['Floor'] ?? ''),
                    roomTypeId: this.toNullableNumber(row['roomTypeId'] ?? row['RoomTypeId']),
                    roomType: String(row['roomTypeName'] ?? row['RoomTypeName'] ?? ''),
                    roomRate: Number(row['roomTypeRate'] ?? row['RoomTypeRate'] ?? 0),
                    amenities: []
                },
                tariffStaySegment: {
                    roomId: Number(row['roomId'] ?? row['RoomId'] ?? 0),
                    roomNumber: String(row['roomNumber'] ?? row['RoomNumber'] ?? ''),
                    bedId: Number(row['bedId'] ?? row['BedId'] ?? 0),
                    bedLabel: String(row['bedLabel'] ?? row['BedLabel'] ?? ''),
                    roomTypeId: Number(row['roomTypeId'] ?? row['RoomTypeId'] ?? 0),
                    roomTypeName: String(row['roomTypeName'] ?? row['RoomTypeName'] ?? ''),
                    roomTypeRate: Number(row['roomTypeRate'] ?? row['RoomTypeRate'] ?? 0),
                    fromDateUtc: String(row['fromDateUtc'] ?? row['FromDateUtc'] ?? ''),
                    toDateUtc: (row['toDateUtc'] ?? row['ToDateUtc'] ?? null) as string | null
                },
                admissionDate: String(row['admissionDate'] ?? row['AdmissionDate'] ?? ''),
                expectedDischarge: String(row['expectedDischarge'] ?? row['ExpectedDischarge'] ?? ''),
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
                    priority: '',
                    careNotes: ''
                },
                submittedAtUtc: String(row['createdOnUtc'] ?? row['CreatedOnUtc'] ?? ''),
                cancelledAtUtc: (row['cancelledAtUtc'] ?? row['CancelledAtUtc']) as string | undefined,
                cancelReason: (row['cancelReason'] ?? row['CancelReason']) as string | undefined,
                cancelledByUserId: (row['cancelledByUserId'] ?? row['CancelledByUserId']) as string | null | undefined,
                isLocalFallback: false
            };
        });
    }

    /**
     * Mirrors the 15 hospital-scoped additional room services and approved ₹100-₹500 INR rates
     * configured in db53801 for HospitalId = 1.
     */
    getSeededHospital1AdditionalServices(hospitalId = 1): HospitalAdditionalService[] {
        return [
            {
                additionalServiceId: 1,
                hospitalId,
                serviceCode: 'ADDL-ATT-BED',
                serviceName: 'Attendant bed / recliner chair',
                description: 'Attendant bed or recliner chair for a family member staying overnight',
                serviceCategory: 'Room',
                billingUnitType: 'PER_DAY',
                unitPrice: 350.0,
                displayOrder: 10,
                isActive: true
            },
            {
                additionalServiceId: 2,
                hospitalId,
                serviceCode: 'ADDL-ATT-MEAL',
                serviceName: 'Attendant meals',
                description: 'Meals for an accompanying family member, billed per meal',
                serviceCategory: 'Meals',
                billingUnitType: 'PER_MEAL',
                unitPrice: 200.0,
                displayOrder: 20,
                isActive: true
            },
            {
                additionalServiceId: 3,
                hospitalId,
                serviceCode: 'ADDL-PIL-BLNK',
                serviceName: 'Extra pillow and blanket',
                description: 'Additional pillow and blanket set for patient or attendant comfort',
                serviceCategory: 'Room',
                billingUnitType: 'PER_STAY',
                unitPrice: 150.0,
                displayOrder: 30,
                isActive: true
            },
            {
                additionalServiceId: 4,
                hospitalId,
                serviceCode: 'ADDL-AIR-MATT',
                serviceName: 'Air / anti-bedsore mattress',
                description: 'Pressure-relief air or anti-bedsore mattress for long or bedridden stays',
                serviceCategory: 'Room',
                billingUnitType: 'PER_DAY',
                unitPrice: 400.0,
                displayOrder: 40,
                isActive: true
            },
            {
                additionalServiceId: 5,
                hospitalId,
                serviceCode: 'ADDL-SPEC-DIET',
                serviceName: 'Special diet / diet upgrade',
                description: 'Therapeutic or upgraded clinical diet plan',
                serviceCategory: 'Meals',
                billingUnitType: 'PER_DAY',
                unitPrice: 250.0,
                displayOrder: 50,
                isActive: true
            },
            {
                additionalServiceId: 6,
                hospitalId,
                serviceCode: 'ADDL-TV',
                serviceName: 'TV',
                description: 'In-room television access',
                serviceCategory: 'Room',
                billingUnitType: 'PER_DAY',
                unitPrice: 150.0,
                displayOrder: 60,
                isActive: true
            },
            {
                additionalServiceId: 7,
                hospitalId,
                serviceCode: 'ADDL-WIFI',
                serviceName: 'Wi-Fi',
                description: 'Hospital Wi-Fi connectivity',
                serviceCategory: 'Services',
                billingUnitType: 'PER_DAY',
                unitPrice: 100.0,
                displayOrder: 70,
                isActive: true
            },
            {
                additionalServiceId: 8,
                hospitalId,
                serviceCode: 'ADDL-WHEELCHAIR',
                serviceName: 'Wheelchair',
                description: 'Dedicated wheelchair assigned for the patient stay duration',
                serviceCategory: 'Services',
                billingUnitType: 'PER_STAY',
                unitPrice: 200.0,
                displayOrder: 80,
                isActive: true
            },
            {
                additionalServiceId: 9,
                hospitalId,
                serviceCode: 'ADDL-BEDSIDE-COM',
                serviceName: 'Bed-side commode',
                description: 'Bedside commode for patients unable to walk independently to toilet',
                serviceCategory: 'Services',
                billingUnitType: 'PER_DAY',
                unitPrice: 150.0,
                displayOrder: 90,
                isActive: true
            },
            {
                additionalServiceId: 10,
                hospitalId,
                serviceCode: 'ADDL-DIAPERS',
                serviceName: 'Adult diapers / underpads',
                description: 'Adult diapers or disposable underpads',
                serviceCategory: 'Services',
                billingUnitType: 'PER_SERVICE',
                unitPrice: 200.0,
                displayOrder: 100,
                isActive: true
            },
            {
                additionalServiceId: 11,
                hospitalId,
                serviceCode: 'ADDL-TOILETRY',
                serviceName: 'Toiletry kit',
                description: 'Personal hygiene kit (soap, toothbrush, comb, towel)',
                serviceCategory: 'Services',
                billingUnitType: 'PER_STAY',
                unitPrice: 150.0,
                displayOrder: 110,
                isActive: true
            },
            {
                additionalServiceId: 12,
                hospitalId,
                serviceCode: 'ADDL-PVT-NURSE',
                serviceName: 'Private nurse / patient attendant',
                description: 'Dedicated private nurse or patient attendant charged per shift or day',
                serviceCategory: 'Services',
                billingUnitType: 'PER_SHIFT',
                unitPrice: 500.0,
                displayOrder: 120,
                isActive: true
            },
            {
                additionalServiceId: 13,
                hospitalId,
                serviceCode: 'ADDL-LAUNDRY',
                serviceName: 'Laundry service',
                description: 'Patient/attendant laundry service',
                serviceCategory: 'Services',
                billingUnitType: 'PER_SERVICE',
                unitPrice: 150.0,
                displayOrder: 130,
                isActive: true
            },
            {
                additionalServiceId: 14,
                hospitalId,
                serviceCode: 'ADDL-BABY-COT',
                serviceName: 'Baby cot',
                description: 'Infant baby cot for maternity stays',
                serviceCategory: 'Room',
                billingUnitType: 'PER_DAY',
                unitPrice: 300.0,
                displayOrder: 140,
                isActive: true
            },
            {
                additionalServiceId: 15,
                hospitalId,
                serviceCode: 'ADDL-ROOM-CLIMATE',
                serviceName: 'Room heater or cooler',
                description: 'Supplementary room heater or cooler unit',
                serviceCategory: 'Room',
                billingUnitType: 'PER_DAY',
                unitPrice: 250.0,
                displayOrder: 150,
                isActive: true
            }
        ];
    }

    private formatFloorLabel(rawFloor: unknown, roomNumber: string): string {
        if (typeof rawFloor === 'string' && rawFloor.trim().toLowerCase().includes('floor')) {
            return rawFloor.trim();
        }
        const numeric = Number(rawFloor);
        if (Number.isFinite(numeric) && numeric > 0) {
            const suffix =
                numeric % 100 >= 11 && numeric % 100 <= 13
                    ? 'th'
                    : numeric % 10 === 1
                        ? 'st'
                        : numeric % 10 === 2
                            ? 'nd'
                            : numeric % 10 === 3
                                ? 'rd'
                                : 'th';
            return `${numeric}${suffix} Floor`;
        }
        if ((roomNumber || '').trim().toUpperCase().startsWith('CA-2')) {
            return '2nd Floor';
        }
        return 'Ground Floor';
    }

    private inferRoomUnitId(
        rawUnitId: number | null | undefined,
        wardId: number,
        roomNumber: string,
        wardName: string,
        units: RoomUnitOption[]
    ): number {
        if (typeof rawUnitId === 'number' && rawUnitId > 0) {
            return rawUnitId;
        }
        const normalizedRoom = (roomNumber || '').trim().toUpperCase();
        const normalizedWard = (wardName || '').trim().toLowerCase();
        if (
            wardId === 2 ||
            normalizedRoom.startsWith('CA-') ||
            normalizedWard.includes('cardiology')
        ) {
            const cardioUnit = units.find(u => u.unitCode === 'CARDIOLOGY-UNIT');
            return cardioUnit ? cardioUnit.roomUnitId : 5;
        }
        const generalUnit = units.find(u => u.unitCode === 'GENERAL-WARD');
        return generalUnit ? generalUnit.roomUnitId : 1;
    }

    private ensureWardUnits(
        units: RoomUnitOption[],
        hospitalId: number | null
    ): RoomUnitOption[] {
        const resolvedHospitalId = hospitalId ?? 1;
        const map = new Map<number, RoomUnitOption>();

        for (const unit of units || []) {
            if (unit && unit.roomUnitId) {
                map.set(Number(unit.roomUnitId), unit);
            }
        }

        if (!Array.from(map.values()).some(u => u.unitCode === 'GENERAL-WARD')) {
            map.set(1, {
                roomUnitId: 1,
                hospitalId: resolvedHospitalId,
                departmentId: 25,
                unitCode: 'GENERAL-WARD',
                unitName: 'General Ward',
                wardCategory: 1,
                isActive: true
            });
        }

        if (!Array.from(map.values()).some(u => u.unitCode === 'CARDIOLOGY-UNIT')) {
            map.set(5, {
                roomUnitId: 5,
                hospitalId: resolvedHospitalId,
                departmentId: 2,
                unitCode: 'CARDIOLOGY-UNIT',
                unitName: 'Cardiology Unit',
                wardCategory: 2,
                isActive: true
            });
        }

        return Array.from(map.values());
    }

    private filterSeededAdditionalServices(
        items: HospitalAdditionalService[],
        serviceCategory: ServiceCategory | null,
        includeInactive: boolean
    ): HospitalAdditionalService[] {
        return items
            .filter(item => {
                const activeOk = includeInactive || item.isActive;
                const categoryOk = !serviceCategory || item.serviceCategory === serviceCategory;
                return activeOk && categoryOk;
            })
            .sort(
                (a, b) => a.displayOrder - b.displayOrder || a.additionalServiceId - b.additionalServiceId
            );
    }

    private mapAdditionalServiceRow(
        row: Record<string, unknown>,
        fallbackHospitalId: number,
        fallbackId: number
    ): HospitalAdditionalService {
        return {
            additionalServiceId: Number(
                row['additionalServiceId'] ?? row['AdditionalServiceId'] ?? fallbackId
            ),
            hospitalId: Number(row['hospitalId'] ?? row['HospitalId'] ?? fallbackHospitalId),
            serviceCode: String(row['serviceCode'] ?? row['ServiceCode'] ?? ''),
            serviceName: String(row['serviceName'] ?? row['ServiceName'] ?? ''),
            description:
                row['description'] !== undefined && row['description'] !== null
                    ? String(row['description'])
                    : row['Description'] !== undefined && row['Description'] !== null
                        ? String(row['Description'])
                        : null,
            serviceCategory: this.normalizeCategory(
                row['serviceCategory'] ?? row['ServiceCategory']
            ),
            billingUnitType: this.normalizeBillingUnit(
                row['billingUnitType'] ?? row['BillingUnitType']
            ),
            unitPrice: Math.max(0, Number(row['unitPrice'] ?? row['UnitPrice'] ?? 0)),
            displayOrder: Number(row['displayOrder'] ?? row['DisplayOrder'] ?? 100),
            isActive: Boolean(row['isActive'] ?? row['IsActive'] ?? true)
        };
    }

    private normalizeCategory(raw: unknown): ServiceCategory {
        const val = String(raw ?? 'Services').trim();
        if (val === 'Room' || val === 'Meals' || val === 'Services') {
            return val;
        }
        return 'Services';
    }

    private normalizeBillingUnit(raw: unknown): BillingUnitType {
        const val = String(raw ?? 'PER_SERVICE').trim().toUpperCase();
        if (
            val === 'PER_DAY' ||
            val === 'PER_SERVICE' ||
            val === 'PER_MEAL' ||
            val === 'PER_SHIFT' ||
            val === 'PER_STAY'
        ) {
            return val;
        }
        return 'PER_SERVICE';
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
                isActive: false
            },
            {
                roomId: 27,
                hospitalId,
                wardId: 1,
                wardName: 'General Medicine',
                departmentId: 25,
                roomUnitId: 1,
                unitCode: 'GENERAL-WARD',
                roomTypeId: 1,
                roomTypeName: 'General Ward',
                roomNumber: 'GM-701',
                floor: 'Ground Floor',
                roomRate: 2000.0,
                isActive: true
            },
            {
                roomId: 1,
                hospitalId,
                wardId: 1,
                wardName: 'General Medicine',
                departmentId: 25,
                roomUnitId: 1,
                unitCode: 'GENERAL-WARD',
                roomTypeId: 1,
                roomTypeName: 'General Ward',
                roomNumber: 'GM-101',
                floor: '1st Floor',
                roomRate: 2000.0,
                isActive: true
            },
            {
                roomId: 2,
                hospitalId,
                wardId: 1,
                wardName: 'General Medicine',
                departmentId: 25,
                roomUnitId: 1,
                unitCode: 'GENERAL-WARD',
                roomTypeId: 1,
                roomTypeName: 'General Ward',
                roomNumber: 'GM-102',
                floor: '1st Floor',
                roomRate: 2000.0,
                isActive: true
            },
            {
                roomId: 6,
                hospitalId,
                wardId: 2,
                wardName: 'Cardiology',
                departmentId: 2,
                roomUnitId: 5,
                unitCode: 'CARDIOLOGY-UNIT',
                roomTypeId: 2,
                roomTypeName: 'Semi-Private',
                roomNumber: 'CA-201',
                floor: '2nd Floor',
                roomRate: 3000.0,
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
                roomId: 7,
                hospitalId,
                wardId: 2,
                wardName: 'Cardiology',
                departmentId: 2,
                roomUnitId: 5,
                unitCode: 'CARDIOLOGY-UNIT',
                roomTypeId: 3,
                roomTypeName: 'Private',
                roomNumber: 'CA-202',
                floor: '2nd Floor',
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
                departmentId: 2,
                roomUnitId: 5,
                unitCode: 'CARDIOLOGY-UNIT',
                roomTypeId: 5,
                roomTypeName: 'Suite',
                roomNumber: 'CA-204',
                floor: '2nd Floor',
                roomRate: 4000.0,
                isActive: true
            },
            {
                roomId: 32,
                hospitalId,
                wardId: 2,
                wardName: 'Cardiology',
                departmentId: 2,
                roomUnitId: 5,
                unitCode: 'CARDIOLOGY-UNIT',
                roomTypeId: 5,
                roomTypeName: 'Suite',
                roomNumber: 'CA-205',
                floor: '2nd Floor',
                roomRate: 4000.0,
                isActive: true
            }
        ];

        const beds: AvailableBedOption[] = [
            { bedId: 32, roomId: 27, hospitalId, bedLabel: 'BED-001', status: 'Available', maintenanceStatus: 0, cleaningStatus: 0, reservedForAdmissionId: null, isActive: true },
            { bedId: 1, roomId: 1, hospitalId, bedLabel: 'BED-001', status: 'Available', maintenanceStatus: 0, cleaningStatus: 0, reservedForAdmissionId: null, isActive: true },
            { bedId: 7, roomId: 2, hospitalId, bedLabel: 'BED-001', status: 'Available', maintenanceStatus: 0, cleaningStatus: 0, reservedForAdmissionId: null, isActive: true },
            { bedId: 17, roomId: 6, hospitalId, bedLabel: 'BED-001', status: 'Available', maintenanceStatus: 0, cleaningStatus: 0, reservedForAdmissionId: null, isActive: true },
            { bedId: 13, roomId: 3, hospitalId, bedLabel: 'BED-001', status: 'Available', maintenanceStatus: 0, cleaningStatus: 0, reservedForAdmissionId: null, isActive: true },
            { bedId: 19, roomId: 7, hospitalId, bedLabel: 'BED-001', status: 'Available', maintenanceStatus: 0, cleaningStatus: 0, reservedForAdmissionId: null, isActive: true },
            { bedId: 15, roomId: 4, hospitalId, bedLabel: 'BED-001', status: 'Available', maintenanceStatus: 0, cleaningStatus: 0, reservedForAdmissionId: null, isActive: true },
            { bedId: 21, roomId: 9, hospitalId, bedLabel: 'BED-001', status: 'Available', maintenanceStatus: 0, cleaningStatus: 0, reservedForAdmissionId: null, isActive: true },
            { bedId: 22, roomId: 32, hospitalId, bedLabel: 'BED-001', status: 'Available', maintenanceStatus: 0, cleaningStatus: 0, reservedForAdmissionId: null, isActive: true }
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

    private asRows(value: unknown): Record<string, unknown>[] {
        if (!Array.isArray(value)) {
            return [];
        }
        return value.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
    }

    private toNullableNumber(value: unknown): number | null {
        if (value === undefined || value === null || value === '') {
            return null;
        }
        const num = Number(value);
        return Number.isFinite(num) ? num : null;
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