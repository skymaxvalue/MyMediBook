export interface Breadcrumb {
  label: string;
  url?: string;
}

const BASE = "/front-office";

export const DASHBOARD_CRUMB: Breadcrumb = {
  label: "Dashboard",
  url: `${BASE}/dashboard`,
};

const PATIENT_CHECK_IN: Breadcrumb = { label: "Patient Check-In", url: `${BASE}/patient-check-in` };
const CLAIM: Breadcrumb = { label: "Claims", url: `${BASE}/claims-dashboard` };
const ROOM_MASTER: Breadcrumb = { label: 'Room Master', url: `${BASE}/room-master` };;
const BOOK_APPOINTMENT: Breadcrumb = {
  label: "Book Appointment",
  url: `${BASE}/book-appointment`,
};
const DOCTOR_AVAILABILITY: Breadcrumb = {
  label: "Doctor Availability",
  url: `${BASE}/doctor-availability`,
};

/** Key = first path segment after /front-office. Last item is the current page. */
export const BREADCRUMB_MAP: Record<string, Breadcrumb[]> = {
  "lab-service": [{ label: "Lab Service" }],
  "doctor-queue": [PATIENT_CHECK_IN, { label: "Appointment Check-Ins" }],
  "room-service": [{ label: "Room Service Request" }],
  "follow-up-visits": [{ label: "Follow Up Visits" }],
  "physician-consultation": [{ label: "Physician Consultation" }],
  "payment-gateway": [{ label: "Payment" }],
  "next-in-queue": [{ label: "Next in Queue" }],
  "prescription-refill": [{ label: "Prescription Refill Request" }],
  "claims-dashboard": [CLAIM],
  'room-master': [ROOM_MASTER],
  'new-room': [ROOM_MASTER],
  "patient-registration": [{ label: "Patient Registration" }],
  "book-appointment": [{ label: "Book Appointment" }],
  "patient-check-in": [{ label: "Patient Check-In" }],

  "doctor-availability": [BOOK_APPOINTMENT, { label: "Doctor Availability" }],

  "patient-booking-info": [BOOK_APPOINTMENT, DOCTOR_AVAILABILITY, { label: "Patient Information" }],  "patient-registration": [{ label: "Patient Registration" }],
  "book-appointment": [{ label: "Book Appointment" }],
  "patient-check-in": [{ label: "Patient Check-In" }],

  "doctor-availability": [BOOK_APPOINTMENT, { label: "Doctor Availability" }],

  "patient-booking-info": [BOOK_APPOINTMENT, DOCTOR_AVAILABILITY, { label: "Patient Information" }],
};
