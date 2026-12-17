/** Component of a lab test, from Lab/GetLabTestComponents. */
export interface LabTestComponentResponse {
  componentId: number;
  componentName: string | null;
  unitId: number;
  unitName: string | null;
  displayOrder: number;
}

/** Row of Lab/GetLabTestComponents (one per test, with its components). */
export interface LabTestResponse {
  testId: number;
  testCode: string | null;
  testName: string | null;
  components: LabTestComponentResponse[] | null;
}

/** A test tile in the Tests Requested section. */
export interface LabTest {
  id: number;
  code: string;
  name: string;
  components: string[];
  selected: boolean;
}

/** Row of Lab/GetSpecimenTypes. */
export interface SpecimenTypeResponse {
  specimenTypeId: number;
  specimenName: string | null;
}

/** A chip in the Specimen Type row (value = Specimen_Type_ID). */
export interface SpecimenType {
  value: number;
  label: string;
}

/** Body of Lab/CreateLabOrder (hospital and creator come from the login token). */
export interface CreateLabOrderRequest {
  patientId: number;
  profileId: number;
  doctorId: number;
  priority: string;
  notes: string | null;
  /** Comma-separated LAB_TEST_MASTER ids. */
  testList: string;
  specimenTypeId: number | null;
  /** Collection time in UTC (ISO 8601), converted from the datetime-local input. */
  collectionDate: string | null;
  collectedBy: string | null;
  customTests: string | null;
  facilityLocation: string | null;
  department: string | null;
  contactPhone: string | null;
  resultDelivery: string | null;
}

/** Lab/CreateLabOrder result (ResponseModel); responseId is the new LAB_ORDER id. */
export interface CreateLabOrderResponse {
  responseId: number;
  responseMessage: string | null;
  isSuccess: number;
  status: number;
}
