import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideMockStore } from "@ngrx/store/testing";
import { toClaim } from "../service/claims.api.service";
import { claimsFeatureKey, ClaimsState, initialState } from "../store/claims.reducer";
import { ClaimRecordsComponent } from "./claim-records.component";

const row = (claimId: number, claimStatus: string, insuranceProvider: string, totalChargeAmount: number) =>
  toClaim({
    claimId,
    appointmentId: 1,
    patientName: `Patient ${claimId}`,
    patientRefNo: "MED-0001",
    insuranceProvider,
    policyNumber: null,
    notes: null,
    dateOfService: `2026-08-${String(claimId).padStart(2, "0")}T10:00:00`,
    claimDate: "2026-08-20T10:00:00",
    submittedDate: "2026-08-20T10:00:00",
    lastUpdatedDate: "2026-08-25T10:00:00",
    totalChargeAmount,
    totalAllowedAmount: 8500,
    totalPaidAmount: 9000,
    claimStatus,
  });

const claims = [
  row(1, "Submitted", "Star Health", 500),
  row(2, "Paid", "Care Health", 10000),
  row(3, "Denied", "Star Health", 2000),
];

describe("ClaimRecordsComponent", () => {
  let component: ClaimRecordsComponent;
  let fixture: ComponentFixture<ClaimRecordsComponent>;

  const render = (state: Partial<ClaimsState>) => {
    TestBed.configureTestingModule({
      imports: [ClaimRecordsComponent],
      providers: [
        provideRouter([]),
        provideMockStore({ initialState: { [claimsFeatureKey]: { ...initialState, ...state } } }),
      ],
    });
    fixture = TestBed.createComponent(ClaimRecordsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };
  const ids = () => component.filteredClaims().map((c) => c.claimId);
  const text = () => fixture.nativeElement.textContent;

  it("lists the claims, newest first, with a real count", () => {
    render({ claims, error: null });

    expect(ids()).toEqual([3, 2, 1]);
    expect(text()).toContain("3 claims found");
    expect(text()).toContain("CLM-2026-00003");
  });

  it("sorts by a column and reverses on a second click", () => {
    render({ claims, error: null });

    component.sortBy("amount");
    expect(ids()).toEqual([1, 3, 2]);
    component.sortBy("amount");
    expect(ids()).toEqual([2, 3, 1]);
  });

  it("searches by insurance and filters by status and service date", () => {
    render({ claims, error: null });

    component.onSearch("star");
    expect(ids()).toEqual([3, 1]);
    component.onStatusChange("Denied");
    expect(ids()).toEqual([3]);
    component.clearFilters();
    component.onFromDateChange("2026-08-02");
    component.onToDateChange("2026-08-02");
    expect(ids()).toEqual([2]);
  });

  it("shortens a long page list", () => {
    render({ claims: Array.from({ length: 71 }, (_, i) => row(i + 1, "Paid", "A", 1)), error: null });
    component.onPageSizeChange("5");
    component.changePage(7);

    expect(component.getPageNumbers()).toEqual([1, 0, 6, 7, 8, 0, 15]);
  });

  it("shows loading, error and empty messages", () => {
    render({ claims: null, error: null });
    expect(text()).toContain("Loading claims");

    TestBed.resetTestingModule();
    render({ claims: null, error: "Claims could not be loaded." });
    expect(text()).toContain("Claims could not be loaded.");
    expect(text()).toContain("Try again");

    TestBed.resetTestingModule();
    render({ claims: [], error: null });
    expect(text()).toContain("No claims recorded yet.");
  });
});
