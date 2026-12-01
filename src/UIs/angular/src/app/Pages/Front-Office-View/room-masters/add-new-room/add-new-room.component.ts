import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
  FormsModule
} from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Bed, NewRoomForm, Room, RoomTypeConfig } from 'src/app/core/Models/room-master/room-master.interface';
import roomData from '../room-data.json';
const ROOM_OPTIONS = roomData.options;

const ROOM_TYPES: Record<string, RoomTypeConfig> =
  roomData.roomTypes;

const FAC_DEFAULTS: Record<string, string[]> =
  roomData.facilityDefaults;
@Component({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule
    , FormsModule,
  ],
  selector: "app-add-new-room",
  styleUrl: "./add-new-room.component.css",
  templateUrl: "./add-new-room.component.html",
})
export class AddNewRoomComponent implements OnInit {
  roomForm!: FormGroup;
  currentStep = 1;
  readonly totalSteps = 5;

  editing = false;
  editingId: string | null = null;

  showDraftNotice = false;
  roomIdBadge = '';

  options = ROOM_OPTIONS;
  roomTypes = ROOM_TYPES;

  beds: Bed[] = [];

  doneSteps = new Set<number>();

  facTouched = false;
  bedsTouched = false;
  billTouched = false;

  prevBedType = 'Standard Bed';

  todayISO = new Date().toISOString().split('T')[0];

  form: NewRoomForm = this.getDefaults();

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router
  ) {
    this.createRoomForm();
  }

  ngOnInit(): void {
    this.editingId = this.route.snapshot.queryParamMap.get('id');

    if (this.editingId) {
      this.loadRoom(this.editingId);
      return;
    }

    this.restoreDraft();

    if (!this.showDraftNotice) {
      this.onRoomTypeChange();
    }

    this.showStep(this.currentStep);
  }
  syncReactiveForm(): void {
    if (!this.roomForm) {
      return;
    }

    this.roomForm.patchValue(this.form, { emitEvent: false });
  }

  createRoomForm(): void {
    this.roomForm = this.fb.group({
      // Step 1
      roomNo: ['', Validators.required],
      roomName: ['', Validators.required],
      facility: ['', Validators.required],
      building: ['', Validators.required],
      floor: ['', Validators.required],
      ward: ['', Validators.required],
      roomType: ['Standard', Validators.required],
      roomStatus: ['Available', Validators.required],
      genderRestriction: ['Any'],
      description: ['', Validators.maxLength(500)],

      // Step 2
      layout: ['Standard', Validators.required],
      roomSize: [null],
      doors: [1, [Validators.required, Validators.min(1)]],
      orientation: [''],
      windowView: [''],
      attachedBathroom: ['Yes'],

      // Step 3
      totalBeds: [1, [Validators.required, Validators.min(1)]],
      bedType: ['Standard Bed', Validators.required],
      bedPrefix: ['B', Validators.required],
      startFrom: [1, [Validators.required, Validators.min(1)]],
      autoNumber: [true],
      bedAmenityOther: [''],

      // Step 4
      patientCategory: ['General'],
      infection: [''],
      isolation: ['No'],
      negativePressure: [{ value: 'No', disabled: true }],
      oxygen: ['Wall outlet'],
      emergencyEquipment: ['Nearby (nursing station)'],
      clinicalNotes: ['', Validators.maxLength(500)],

      // Step 5
      billingCategory: ['Standard', Validators.required],
      ratePlan: ['Standard Tariff', Validators.required],
      dailyCharge: [null, [Validators.required, Validators.min(0)]],
      effectiveFrom: ['', Validators.required],
      effectiveTo: [''],
      additionalCharges: [null, Validators.min(0)],
      billingNotes: ['', Validators.maxLength(500)]
    });


    this.roomForm.valueChanges.subscribe(value => {
      Object.assign(this.form, value);
    });
    this.syncReactiveForm();
  }

  getControlError(controlName: string): string {
    const control = this.roomForm.get(controlName);

    if (!control || !control.touched || !control.errors) {
      return '';
    }

    if (control.hasError('required')) {
      return 'This field is required.';
    }

    if (control.hasError('min')) {
      return `Minimum value is ${control.getError('min').min}.`;
    }

    if (control.hasError('max')) {
      return `Maximum value is ${control.getError('max').max}.`;
    }

    if (control.hasError('maxlength')) {
      return `Maximum ${control.getError('maxlength').requiredLength} characters allowed.`;
    }

    return 'Invalid value.';
  }

  private markStepTouched(step: number): void {
    const fields: Record<number, string[]> = {
      1: [
        'roomNo', 'roomName', 'facility', 'building',
        'floor', 'ward', 'roomType', 'roomStatus'
      ],
      2: ['building', 'floor', 'ward', 'layout', 'doors', 'roomSize'],
      3: ['totalBeds', 'bedType', 'bedPrefix', 'startFrom', 'bedAmenityOther'],
      4: ['patientCategory', 'infection', 'isolation', 'negativePressure'],
      5: ['billingCategory', 'ratePlan', 'dailyCharge', 'effectiveFrom', 'effectiveTo']
    };

    fields[step]?.forEach(field => {
      this.roomForm.get(field)?.markAsTouched();
    });
  }

  getDefaults(): NewRoomForm {
    return {
      facility: ROOM_OPTIONS.facility[0],
      roomType: 'Standard',
      roomStatus: 'Available',
      recordStatus: 'Active',
      genderRestriction: 'Any',

      layout: 'Standard',
      doors: 1,
      attachedBathroom: 'Yes',

      facilities: [...FAC_DEFAULTS.Standard],
      totalBeds: ROOM_TYPES.Standard.def,
      bedType: 'Standard Bed',

      bedPrefix: 'B',
      startFrom: 1,
      autoNumber: true,

      bedAmenities: [],

      patientCategory: 'General',
      infection: ROOM_OPTIONS.infection[0],
      isolation: 'No',
      negativePressure: 'No',
      oxygen: 'Wall outlet',
      emergencyEquipment: 'Nearby (nursing station)',
      accessibility: [],

      billingCategory: 'Standard',
      ratePlan: 'Standard Tariff',
      effectiveFrom: this.todayISO,

      dailyCharge: null,
      additionalCharges: null
    };
  }

  // -----------------------------
  // Add / Edit Room
  // -----------------------------

  loadRoom(id: string): void {
    const rooms = this.getRooms();
    const room = rooms.find(r => r.id === id);

    if (!room) {
      alert('The selected room no longer exists.');
      this.router.navigate(['/front-office/room-master']);
      return;
    }

    this.editing = true;
    this.roomIdBadge = room.id;
    // console.log(room, "log")
    this.form = {
      ...this.getDefaults(),
      ...room,


      // Restore saved checkbox values
      facilities: [...(room.facilities ?? [])],
      bedAmenities: [...(room.bedAmenities ?? [])],
      accessibility: [...(room.accessibility ?? [])]
    };

    this.syncReactiveForm();

    this.beds = (room.beds || []).map(b => ({
      ...b,
      cleaningStatus:
        b.cleaningStatus ||
        (b.status === 'Cleaning' ? 'RequiresCleaning' : 'Clean'),
      patientStatus:
        b.patientStatus ||
        (b.status === 'Occupied'
          ? 'Admitted'
          : b.status === 'Reserved'
            ? 'Reserved'
            : '')
    }));

    this.prevBedType = this.form.bedType || 'Standard Bed';

    this.facTouched = true;
    this.bedsTouched = true;
    this.billTouched = true;
  }

  // -----------------------------
  // Room storage
  // -----------------------------

  private readonly STORAGE_KEY = 'hhRoomMaster_v1';
  private readonly DRAFT_KEY = 'hhRoomMasterDraft_v1';

  getRooms(): Room[] {
    return JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '[]');
  }

  saveRoom(): void {
    this.roomForm.markAllAsTouched();

    Object.assign(this.form, this.roomForm.getRawValue());

    for (let s = 1; s <= 5; s++) {
      const errors = this.validateStep(s);

      if (errors.length) {
        this.showStep(s);
        this.errorMessage = errors[0].message;
        return;
      }
    }



    const rooms = this.getRooms();

    const room: Room = {
      ...this.form,
      id: this.editing
        ? this.editingId!
        : 'RM-' + Date.now(),
      beds: this.beds.map(b => ({ ...b })),
      totalBeds: this.beds.length,
      status: this.deriveStatus()
    } as Room;

    const index = rooms.findIndex(r => r.id === room.id);

    if (index >= 0) {
      rooms[index] = room;
    } else {
      rooms.push(room);
    }

    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(rooms));

    if (!this.editing) {
      this.clearDraft();
    }

    this.router.navigate(['/front-office/room-master'], {
      queryParams: {
        saved: room.id,
        mode: this.editing ? 'updated' : 'created'
      }
    });
  }

  private deriveStatus(): string {
    if (this.beds.some(b => b.status === 'Occupied')) {
      return 'Occupied';
    }

    if (this.beds.some(b => b.status === 'Reserved')) {
      return 'Reserved';
    }

    return 'Available';
  }

  // -----------------------------
  // Draft
  // -----------------------------

  saveDraft(): void {
    const draft = {
      data: {
        ...this.form,
        beds: this.beds.map(b => ({ ...b }))
      },
      step: this.currentStep,
      savedAt: new Date().toISOString()
    };

    localStorage.setItem(this.DRAFT_KEY, JSON.stringify(draft));
    alert('Draft saved successfully.');
  }

  restoreDraft(): void {
    const draft = localStorage.getItem(this.DRAFT_KEY);

    if (!draft) {
      return;
    }

    const parsed = JSON.parse(draft);

    if (parsed?.data) {
      this.form = {
        ...this.getDefaults(),
        ...parsed.data
      };

      this.syncReactiveForm();
      this.beds = parsed.data.beds || [];
      this.showDraftNotice = true;

      this.facTouched = true;
      this.bedsTouched = true;
      this.billTouched = true;

      this.currentStep = parsed.step || 1;
    }
  }

  clearDraft(): void {
    localStorage.removeItem(this.DRAFT_KEY);
  }

  discardDraft(): void {
    this.clearDraft();
    this.router.navigate(['/front-office/new-room']);
  }

  // -----------------------------
  // Step navigation
  // -----------------------------

  showStep(step: number): void {
    this.currentStep = step;
    this.errorMessage = '';
  }

  goToStep(step: number): void {
    if (step <= this.currentStep) {
      this.showStep(step);
      return;
    }

    for (let s = this.currentStep; s < step; s++) {
      const errors = this.validateStep(s);

      if (errors.length) {
        this.markStepTouched(s);
        this.showStep(s);
        this.errorMessage = errors[0].message;
        return;
      }

      this.doneSteps.add(s);
    }

    this.showStep(step);
  }

  nextStep(): void {
    if (this.currentStep < this.totalSteps) {
      this.goToStep(this.currentStep + 1);
    }
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.showStep(this.currentStep - 1);
    }
  }

  get errorMessage(): string {
    return this._errorMessage;
  }

  set errorMessage(value: string) {
    this._errorMessage = value;
  }

  private _errorMessage = '';

  // -----------------------------
  // Room type
  // -----------------------------

  onRoomTypeChange(): void {
    const type = this.roomTypes[this.form.roomType || 'Standard'];

    if (!type) {
      return;
    }

    if (
      !this.bedsTouched ||
      Number(this.form.totalBeds) < type.min ||
      Number(this.form.totalBeds) > type.max
    ) {
      this.form.totalBeds = type.def;
      this.resizeBeds(type.def);
    }

    if (!this.facTouched) {
      this.form.facilities = [...FAC_DEFAULTS[this.form.roomType || 'Standard']];
      this.form.attachedBathroom =
        this.form.facilities.includes('Attached Bathroom') ? 'Yes' : 'No';
    }

    if (!this.billTouched) {
      this.form.billingCategory = this.form.roomType;
    }

    this.roomForm.patchValue({
      totalBeds: this.form.totalBeds,
      attachedBathroom: this.form.attachedBathroom,
      billingCategory: this.form.billingCategory
    });
  }

  get bedRange(): string {
    const type = this.roomTypes[this.form.roomType || 'Standard'];

    if (!type) {
      return '';
    }

    return `Allowed for this room type: ${type.min === type.max
      ? type.min
      : `${type.min}–${type.max}`}`;
  }

  // -----------------------------
  // Bed configuration
  // -----------------------------

  private newBed(): Bed {
    return {
      no: '',
      type: this.form.bedType || 'Standard Bed',
      status: 'Available',
      cleaningStatus: 'Clean',
      patientStatus: '',
      remarks: ''
    };
  }

  generateBedNumber(index: number): string {
    const roomNo = (this.form.roomNo || '').trim();
    const prefix = (this.form.bedPrefix || 'B').trim();
    const start = Number(this.form.startFrom) || 1;

    return `${roomNo ? roomNo + '-' : ''}${prefix}${start + index}`;
  }

  ensureBeds(): void {
    const count = Number(this.form.totalBeds);

    if (!Number.isInteger(count) || count < 1 || count > 50) {
      return;
    }

    while (this.beds.length < count) {
      this.beds.push(this.newBed());
    }

    this.renderBedNumbers();
  }

  resizeBeds(count: number): void {
    if (!Number.isInteger(count) || count < 1 || count > 50) {
      return;
    }

    while (this.beds.length < count) {
      this.beds.push(this.newBed());
    }

    this.beds = this.beds.slice(0, count);
    this.renderBedNumbers();
  }

  renderBedNumbers(): void {
    if (this.form.autoNumber) {
      this.beds.forEach((bed, index) => {
        bed.no = this.generateBedNumber(index);
      });
    } else {
      this.beds.forEach((bed, index) => {
        if (!bed.no) {
          bed.no = this.generateBedNumber(index);
        }
      });
    }
  }

  onBedCountChange(): void {
    this.bedsTouched = true;
    this.resizeBeds(Number(this.form.totalBeds));
  }

  onBedTypeChange(): void {
    this.beds.forEach(bed => {
      if (bed.type === this.prevBedType) {
        bed.type = this.form.bedType || 'Standard Bed';
      }
    });

    this.prevBedType = this.form.bedType || 'Standard Bed';
  }

  removeBed(index: number): void {
    const type = this.roomTypes[this.form.roomType || 'Standard'];

    if (this.beds.length <= (type?.min || 1)) {
      alert(`This room type requires at least ${type?.min || 1} bed(s).`);
      return;
    }

    const bed = this.beds[index];

    if (
      bed.remarks ||
      bed.status !== 'Available' ||
      bed.cleaningStatus !== 'Clean' ||
      bed.patientStatus
    ) {
      if (!confirm(`Bed ${bed.no} has data entered. Remove it anyway?`)) {
        return;
      }
    }

    this.beds.splice(index, 1);
    this.form.totalBeds = this.beds.length;

    this.roomForm.patchValue({
      totalBeds: this.form.totalBeds
    });

    this.renderBedNumbers();
  }

  get duplicateBedNumbers(): boolean {
    const numbers = this.beds.map(b => b.no.trim().toLowerCase());

    return numbers.some(
      (number, index) =>
        !number || numbers.indexOf(number) !== numbers.lastIndexOf(number)
    );
  }

  // -----------------------------
  // Checkboxes / radio buttons
  // -----------------------------

  toggleArrayValue(
    field: 'facilities' | 'bedAmenities' | 'accessibility',
    value: string,
    checked: boolean
  ): void {
    const values = this.form[field] || [];

    if (checked) {
      if (!values.includes(value)) {
        this.form[field] = [...values, value];
      }
    } else {
      this.form[field] = values.filter(v => v !== value);
    }

    if (field === 'facilities') {
      this.facTouched = true;

      if (value === 'Attached Bathroom') {
        this.form.attachedBathroom = checked ? 'Yes' : 'No';

        this.roomForm.patchValue({
          attachedBathroom: this.form.attachedBathroom
        });
      }
    }
  }

  isChecked(
    field: 'facilities' | 'bedAmenities' | 'accessibility',
    value: string
  ): boolean {
    return (this.form[field] || []).includes(value);
  }

  onAttachedBathroomChange(value: string): void {
    this.form.attachedBathroom = value;
    this.facTouched = true;

    const facilities = this.form.facilities || [];

    if (value === 'Yes' && !facilities.includes('Attached Bathroom')) {
      this.form.facilities = [...facilities, 'Attached Bathroom'];
    } else if (value === 'No') {
      this.form.facilities = facilities.filter(
        item => item !== 'Attached Bathroom'
      );
    }
    this.roomForm.patchValue({
      attachedBathroom: value
    });
  }

  onIsolationChange(): void {
    const isolation = this.roomForm.get('isolation')?.value;
    const negativePressureControl = this.roomForm.get('negativePressure');

    if (isolation === 'Yes') {
      negativePressureControl?.enable();
    } else {
      negativePressureControl?.setValue('No');
      negativePressureControl?.disable();
      this.form.negativePressure = 'No';
    }
  }

  // -----------------------------
  // Validation
  // -----------------------------

  validateStep(step: number): { field: string; message: string }[] {
    const errors: { field: string; message: string }[] = [];
    const f = this.form;

    const required = (fields: string[]) => {
      fields.forEach(field => {
        const value = (f as any)[field];

        if (value === null || value === undefined || String(value).trim() === '') {
          errors.push({
            field,
            message: 'This field is required.'
          });
        }
      });
    };

    switch (step) {
      case 1:
        required([
          'roomNo',
          'roomName',
          'facility',
          'building',
          'floor',
          'ward',
          'roomType',
          'roomStatus'
        ]);

        if (
          f.roomNo &&
          this.getRooms().some(room =>
            room.roomNo?.toLowerCase() === f.roomNo?.toLowerCase() &&
            room.facility === f.facility &&
            room.building === f.building &&
            room.id !== this.editingId
          )
        ) {
          errors.push({
            field: 'roomNo',
            message: 'This room number already exists in the selected facility and building.'
          });
        }
        break;

      case 2:
        required(['building', 'floor', 'ward', 'layout', 'doors']);

        if (f.roomSize && Number(f.roomSize) <= 0) {
          errors.push({
            field: 'roomSize',
            message: 'Enter a positive number.'
          });
        }

        if (!Number.isInteger(Number(f.doors)) || Number(f.doors) < 1) {
          errors.push({
            field: 'doors',
            message: 'Enter a whole number of 1 or more.'
          });
        }
        break;

      case 3: {
        required(['totalBeds', 'bedType', 'bedPrefix', 'startFrom']);

        const type = this.roomTypes[f.roomType || 'Standard'];
        const count = Number(f.totalBeds);

        if (
          type &&
          (!Number.isInteger(count) || count < type.min || count > type.max)
        ) {
          errors.push({
            field: 'totalBeds',
            message: `${f.roomType} rooms allow ${type.min}–${type.max} beds.`
          });
        }

        if (this.beds.length !== count) {
          errors.push({
            field: 'bedTable',
            message: 'The bed list does not match Total Beds.'
          });
        } else if (this.duplicateBedNumbers) {
          errors.push({
            field: 'bedTable',
            message: 'Bed numbers must be unique and cannot be empty.'
          });
        }

        if (
          this.isChecked('bedAmenities', 'Other (Specify)') &&
          !f.bedAmenityOther?.trim()
        ) {
          errors.push({
            field: 'bedAmenityOther',
            message: 'Specify the other amenity.'
          });
        }
        break;
      }

      case 4:
        if (
          f.negativePressure === 'Yes' &&
          f.isolation !== 'Yes'
        ) {
          errors.push({
            field: 'negativePressure',
            message: 'Negative pressure applies to isolation rooms only.'
          });
        }

        if (
          f.oxygen === 'Not available' &&
          (f.facilities || []).includes('Oxygen Outlet')
        ) {
          errors.push({
            field: 'oxygen',
            message: 'Conflicts with the Oxygen Outlet facility selected in Step 2.'
          });
        }
        break;

      case 5:
        required([
          'billingCategory',
          'ratePlan',
          'dailyCharge',
          'effectiveFrom'
        ]);

        if (f.dailyCharge !== null && Number(f.dailyCharge) < 0) {
          errors.push({
            field: 'dailyCharge',
            message: 'Enter a non-negative amount.'
          });
        }

        if (
          f.effectiveFrom &&
          f.effectiveTo &&
          f.effectiveTo < f.effectiveFrom
        ) {
          errors.push({
            field: 'effectiveTo',
            message: 'Effective To cannot be before Effective From.'
          });
        }
        break;
    }

    return errors;
  }

  // -----------------------------
  // Display helpers
  // -----------------------------

  get descriptionCount(): number {
    return this.form.description?.length || 0;
  }

  get chargeFormatted(): string {
    if (this.form.dailyCharge === null || this.form.dailyCharge === undefined) {
      return '';
    }

    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(Number(this.form.dailyCharge));
  }

  cancel(): void {
    this.router.navigate(['/front-office/room-master']);
  }
}
