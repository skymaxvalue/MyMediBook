
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  DoctorAppointment,
  DoctorReferral
} from '../../../core/Models/front-office/doctor-dashboard.model';

import { DoctorService } from 'src/app/core/Services/doctor/doctor.service';

@Component({
  selector: 'app-doctor-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './doctor-dashboard.component.html',
  styleUrl: './doctor-dashboard.component.css'
})
export class DoctorDashboardComponent implements OnInit {

  appointments: DoctorAppointment[] = [];
  referrals: DoctorReferral[] = [];

  selectedDate: string = this.getTodayDate();
  searchTerm = '';

  currentPage = 1;
  pageSize = 10;

  notice = '';
  panelTitle = 'APPOINTMENT LIST';

  constructor(
    private doctorService: DoctorService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadAppointments();
    this.loadReferrals();
  }

  // Load appointments
  loadAppointments(): void {
    this.doctorService.getAppointments().subscribe({
      next: (data) => {
        this.appointments = data;
      },
      error: (error) => {
        console.error('Error loading appointments:', error);
      }
    });
  }

  // Load referrals for dashboard statistics
  loadReferrals(): void {
    this.doctorService.getReferrals().subscribe({
      next: (data) => {
        this.referrals = data;
      },
      error: (error) => {
        console.error('Error loading referrals:', error);
      }
    });
  }

  // Dashboard statistics
  get waitingCount(): number {
    return this.appointments.filter(
      item => item.status === 'Waiting'
    ).length;
  }

  get completedCount(): number {
    return this.appointments.filter(
      item => item.status === 'Completed'
    ).length;
  }

  get pendingReferralCount(): number {
    return this.referrals.filter(
      item => item.status.toLowerCase() === 'pending'
    ).length;
  }

  // Date handling
  getTodayDate(): string {
    const today = new Date();

    return this.formatDateForInput(today);
  }

  get selectedDateValue(): string {
    return this.selectedDate;
  }

  get dateBanner(): string {
    const date = new Date(`${this.selectedDate}T00:00:00`);

    const day = String(date.getDate()).padStart(2, '0');
    const month = date.toLocaleString('en-US', {
      month: 'short'
    });
    const year = date.getFullYear();
    const weekday = date.toLocaleString('en-US', {
      weekday: 'long'
    });

    return `${day}-${month}-${year} (${weekday.toUpperCase()})`;
  }

  shiftDate(days: number): void {
    const date = new Date(`${this.selectedDate}T00:00:00`);
    date.setDate(date.getDate() + days);

    this.setSelectedDate(this.formatDateForInput(date));
  }

  setSelectedDate(value: string): void {
    if (!value) {
      return;
    }

    this.selectedDate = value;
    this.currentPage = 1;
  }

  private formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  // Search and pagination
  get filteredAppointments(): DoctorAppointment[] {
    const search = this.searchTerm.trim().toLowerCase();

    return this.appointments.filter(item =>
      item.name.toLowerCase().includes(search)
    );
  }

  get totalPages(): number {
    return Math.max(
      1,
      Math.ceil(this.filteredAppointments.length / this.pageSize)
    );
  }

  get paginatedAppointments(): DoctorAppointment[] {
    const start = (this.currentPage - 1) * this.pageSize;

    return this.filteredAppointments.slice(
      start,
      start + this.pageSize
    );
  }

  get pages(): number[] {
    return Array.from(
      { length: this.totalPages },
      (_, index) => index + 1
    );
  }

  get recordCount(): string {
    const total = this.filteredAppointments.length;

    if (total === 0) {
      return 'Showing 0 of 0 records';
    }

    const start = (this.currentPage - 1) * this.pageSize + 1;
    const end = Math.min(
      start + this.pageSize - 1,
      total
    );

    return `Showing ${start}-${end} of ${total} records`;
  }

  get emptyMessage(): string {
    return this.searchTerm
      ? 'No matching patients found.'
      : 'No appointments available for this date.';
  }

  onSearchChange(): void {
    this.currentPage = 1;
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  // Status CSS
  getStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'completed';

      case 'checked in':
        return 'checked-in';

      case 'waiting':
        return 'waiting';

      default:
        return '';
    }
  }

  // Patient navigation
  openPatient(item: DoctorAppointment): void {
    this.router.navigate(['/doctor/patient-details'], {
      queryParams: {
        patient: item.name
      }
    });
  }
}
