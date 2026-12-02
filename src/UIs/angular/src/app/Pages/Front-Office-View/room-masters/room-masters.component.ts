
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Bed, Room } from 'src/app/core/Models/room-master/room-master.interface';



@Component({
  imports: [CommonModule, FormsModule, RouterModule],
  selector: "app-room-masters",
  styleUrl: "./room-masters.component.css",
  templateUrl: "./room-masters.component.html",
})
export class RoomMastersComponent implements OnInit {

  private readonly STORAGE_KEY = 'hhRoomMaster_v1';
  private readonly DRAFT_KEY = 'hhRoomMasterDraft_v1';

  readonly PAGE_SIZE = 8;

  facilities = ['Main Hospital'];
  wards = ['General', 'Medical', 'Surgical', 'VIP'];
  roomTypes = ['Standard', 'Semi-Private', 'Private', 'Suite'];

  rooms: Room[] = [];
  filteredRooms: Room[] = [];
  paginatedRooms: Room[] = [];

  selectedFacility = 'Main Hospital';
  selectedWard = '';
  selectedType = '';
  searchText = '';

  currentPage = 1;
  totalPages = 1;

  noticeMessage = '';
  noticeType: 'ok' | 'info' = 'ok';
  showNotice = false;
  draftAvailable = false;
  draftRoomNo = '';

  selectedRoom: Room | null = null;
  showDetailsModal = false;
  showDeleteModal = false;

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.loadRooms();
    this.checkSavedMessage();
    this.checkDraft();
    this.applyFilters();
  }

  private seedRooms(): Room[] {

    const rows = [
      ['101', 'Private 101', 'General', 'Private', 'Available', '1'],
      ['102', 'Private 102', 'General', 'Private', 'Occupied', '1'],
      ['201', 'Semi-Private 201', 'Medical', 'Semi-Private', 'Available', '2'],
      ['202', 'Semi-Private 202', 'Medical', 'Semi-Private', 'Cleaning', '2'],
      ['301', 'Standard 301', 'Surgical', 'Standard', 'Available', '3'],
      ['302', 'Standard 302', 'Surgical', 'Standard', 'Maintenance', '3'],
      ['401', 'Suite 401', 'VIP', 'Suite', 'Available', '4'],
      ['402', 'Suite 402', 'VIP', 'Suite', 'Reserved', '4']
    ];

    const charges: Record<string, number> = {
      Standard: 1500,
      'Semi-Private': 3000,
      Private: 5000,
      Suite: 12000
    };

    const defaultBeds: Record<string, number> = {
      Standard: 4,
      'Semi-Private': 2,
      Private: 1,
      Suite: 1
    };

    return rows.map((row, index) => {

      const [no, name, ward, type, status, floor] = row;

      const count = defaultBeds[type];

      return {
        id: `RM-2026-${String(index + 1).padStart(3, '0')}`,
        roomNo: no,
        roomName: name,
        facility: 'Main Hospital',
        building: 'A - Main Block',
        floor,
        ward,
        roomType: type,
        roomStatus: 'Available',
        recordStatus: 'Active',
        genderRestriction: 'Any',
        description: '',
        facilities: [],
        totalBeds: count,
        beds: Array.from({ length: count }, (_, i) => ({
          no: `${no}-B${i + 1}`,
          type: 'Standard Bed',
          status,
          cleaningStatus: status === 'Cleaning'
            ? 'RequiresCleaning' : 'Clean',
          patientStatus: status === 'Occupied'
            ? 'Admitted'
            : status === 'Reserved' ? 'Reserved' : '',
          remarks: ''
        })),
        dailyCharge: charges[type],
        ratePlan: 'Standard Tariff',
        billingCategory: type
      };
    });
  }

  private loadRooms(): void {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY);

      if (saved) {
        this.rooms = JSON.parse(saved);
      } else {
        this.rooms = this.seedRooms();
        this.saveToStorage();
      }
    } catch {
      this.rooms = this.seedRooms();
    }
  }

  private saveToStorage(): void {
    localStorage.setItem(
      this.STORAGE_KEY,
      JSON.stringify(this.rooms)
    );
  }

  getRoomStatus(room: Room): string {

    if (room.recordStatus === 'Inactive') return 'Inactive';

    if (
      room.recordStatus === 'Maintenance' ||
      room.roomStatus === 'Maintenance'
    ) return 'Maintenance';

    const beds = room.beds || [];

    if (!beds.length) return room.roomStatus || 'Available';

    const statuses = beds.map(b => b.status || 'Available');

    const occupied = statuses.filter(s => s === 'Occupied').length;
    const reserved = statuses.filter(s => s === 'Reserved').length;
    const cleaning = statuses.filter(s => s === 'Cleaning').length;

    if (occupied === beds.length) return 'Occupied';

    if (occupied > 0) return 'Partially Occupied';

    if (reserved === beds.length) return 'Reserved';

    if (cleaning === beds.length) return 'Cleaning';

    if (statuses.every(s => s === 'Maintenance')) return 'Maintenance';

    if (reserved > 0) return 'Partially Reserved';

    if (cleaning > 0) return 'Cleaning';

    return room.roomStatus || 'Available';
  }

  getGroupedStatuses(
    beds: Bed[],
    type: 'bed' | 'cleaning' | 'patient'
  ): { value: string; count: number }[] {

    const values = beds.map(b => {

      if (type === 'bed') {
        return b.status || 'Available';
      }

      if (type === 'cleaning') {
        return b.cleaningStatus ||
          (b.status === 'Cleaning' ? 'RequiresCleaning' : 'Clean');
      }

      return b.patientStatus ||
        (b.status === 'Occupied'
          ? 'Admitted'
          : b.status === 'Reserved' ? 'Reserved' : '');
    }).filter(Boolean);

    const counts = new Map<string, number>();

    values.forEach(value => {
      counts.set(value, (counts.get(value) || 0) + 1);
    });

    return Array.from(counts.entries()).map(([value, count]) => ({
      value,
      count
    }));
  }

  getStatusClass(status: string): string {
    return status.toLowerCase().replace(/\s+/g, '-');
  }

  applyFilters(): void {

    const query = this.searchText.trim().toLowerCase();

    this.filteredRooms = this.rooms
      .filter(room =>
        room.facility === this.selectedFacility &&
        (!this.selectedWard || room.ward === this.selectedWard) &&
        (!this.selectedType || room.roomType === this.selectedType) &&
        (
          !query ||
          room.roomNo.toLowerCase().includes(query) ||
          room.roomName.toLowerCase().includes(query)
        )
      )
      .sort((a, b) =>
        a.roomNo.localeCompare(b.roomNo, undefined, { numeric: true })
      );

    this.currentPage = 1;
    this.updatePagination();
  }

  searchRooms(): void {
    this.applyFilters();
  }

  resetFilters(): void {
    this.selectedFacility = this.facilities[0];
    this.selectedWard = '';
    this.selectedType = '';
    this.searchText = '';

    this.applyFilters();
  }

  updatePagination(): void {

    this.totalPages = Math.max(
      1,
      Math.ceil(this.filteredRooms.length / this.PAGE_SIZE)
    );

    this.currentPage = Math.min(
      Math.max(this.currentPage, 1),
      this.totalPages
    );

    const start = (this.currentPage - 1) * this.PAGE_SIZE;

    this.paginatedRooms = this.filteredRooms.slice(
      start,
      start + this.PAGE_SIZE
    );
  }

  changePage(page: number): void {

    if (page < 1 || page > this.totalPages) return;

    this.currentPage = page;
    this.updatePagination();
  }

  get pageNumbers(): number[] {
    return Array.from(
      { length: this.totalPages },
      (_, i) => i + 1
    );
  }

  get showingText(): string {

    const total = this.filteredRooms.length;

    if (!total) return 'Showing 0 of 0 records';

    const start = (this.currentPage - 1) * this.PAGE_SIZE + 1;

    const end = Math.min(
      this.currentPage * this.PAGE_SIZE,
      total
    );

    return `Showing ${start} to ${end} of ${total} records`;
  }

  viewRoom(room: Room): void {
    this.selectedRoom = room;
    this.showDetailsModal = true;
  }

  closeDetails(): void {
    this.showDetailsModal = false;
    this.selectedRoom = null;
  }

  editRoom(room: Room): void {
    this.router.navigate(['/front-office/new-room'], {
      queryParams: { id: room.id }
    });
  }

  createRoom(): void {
    this.router.navigate(['/front-office/new-room']);
  }

  confirmDelete(room: Room): void {

    const blocker = this.deleteBlocker(room);

    if (blocker) {
      this.showNoticeMessage(blocker, 'info');
      return;
    }

    this.selectedRoom = room;
    this.showDeleteModal = true;
  }

  deleteBlocker(room: Room): string {

    if (
      room.status === 'Occupied' ||
      room.beds?.some(b => b.status === 'Occupied')
    ) {
      return 'This room has occupied beds. Discharge or transfer the patients before deleting it.';
    }

    if (
      room.status === 'Reserved' ||
      room.beds?.some(b => b.status === 'Reserved')
    ) {
      return 'This room has an active reservation. Cancel the reservation before deleting it.';
    }

    return '';
  }

  deleteRoom(): void {

    if (!this.selectedRoom) return;

    const roomNo = this.selectedRoom.roomNo;

    this.rooms = this.rooms.filter(
      r => r.id !== this.selectedRoom!.id
    );

    this.saveToStorage();

    this.showDeleteModal = false;
    this.selectedRoom = null;

    this.showNoticeMessage(`Room ${roomNo} was deleted.`);

    this.applyFilters();
  }

  cancelDelete(): void {
    this.showDeleteModal = false;
    this.selectedRoom = null;
  }

  private checkSavedMessage(): void {

    const params = new URLSearchParams(window.location.search);

    const savedId = params.get('saved');

    if (!savedId) return;

    const room = this.rooms.find(r => r.id === savedId);

    if (room) {
      const mode = params.get('mode') === 'updated'
        ? 'updated'
        : 'created';

      this.showNoticeMessage(
        `Room ${room.roomNo} (${room.id}) was ${mode} successfully.`
      );
    }

    window.history.replaceState(
      null,
      '',
      window.location.pathname
    );
  }

  private checkDraft(): void {

    try {
      const draft = JSON.parse(
        localStorage.getItem(this.DRAFT_KEY) || 'null'
      );

      if (draft?.data) {
        this.draftAvailable = true;
        this.draftRoomNo = draft.data.roomNo || '';
      }
    } catch {
      this.draftAvailable = false;
    }

    if (this.draftAvailable) {
      this.noticeMessage =
        `You have an unsaved room draft${this.draftRoomNo
          ? ` (Room ${this.draftRoomNo})` : ''}. It is not listed until you save it.`;

      this.noticeType = 'info';
      this.showNotice = true;
    }
  }

  resumeDraft(): void {
    this.router.navigate(['/front-office/new-room']);
  }

  private showNoticeMessage(
    message: string,
    type: 'ok' | 'info' = 'ok'
  ): void {
    this.noticeMessage = message;
    this.noticeType = type;
    this.showNotice = true;
  }

  closeNotice(): void {
    this.showNotice = false;
  }

  money(value: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(Number(value) || 0);
  }

}
