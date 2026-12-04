export interface IDoctorTimeSlotModel {
  associateId: number;
  slotId: number;
  slotDate: string;
  workingDay: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  isAvailable: boolean;
}
