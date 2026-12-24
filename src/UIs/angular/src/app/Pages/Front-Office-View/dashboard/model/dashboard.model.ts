/** Today's counts, from Dashboard/Receptionist/GetDashboardSummary. */
export interface DashboardSummary {
  totalAppointmentsCount: number;
  totalWalkinsWaitingCount: number;
  totalCheckInCount: number;
  totalPendingPaymentsCount: number;
  totalLabResultsCount: number;
}

/** One of the latest check-ins, from Dashboard/Receptionist/GetRecentPatientList. */
export interface RecentPatient {
  appointmentId: number;
  firstName: string | null;
  lastName: string | null;
  uhid: string | null;
  consultationStatus: string | null;
  minutesSinceCheckIn: number | null;
}

/** One of today's appointments, from Dashboard/Receptionist/GetPatientQueueList. */
export interface QueuePatient {
  appointmentId: number;
  patientId: number;
  firstName: string | null;
  lastName: string | null;
  doctorName: string | null;
  appointmentTime: string | null;
  consultationStatus: string | null;
}

/** Local calendar days, "yyyy-MM-dd". The API takes the user from the token. */
export interface DashboardDateRange {
  fromDate: string;
  toDate: string;
}
