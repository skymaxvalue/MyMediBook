import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, provideRouter } from "@angular/router";
import { provideMockStore } from "@ngrx/store/testing";
import { toClaim } from "../service/claims.api.service";
import { claimsFeatureKey, ClaimsState, initialState } from "../store/claims.reducer";
import { of } from "rxjs";
import { ClaimDetailsComponent } from "./claim-details.component";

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

describe("ClaimDetailsComponent", () => {
  let fixture: ComponentFixture<ClaimDetailsComponent>;

  const render = (id: string, state: Partial<ClaimsState>) => {
    TestBed.configureTestingModule({
      imports: [ClaimDetailsComponent],
      providers: [
        provideRouter([]),
        provideMockStore({ initialState: { [claimsFeatureKey]: { ...initialState, ...state } } }),
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: of(convertToParamMap(id ? { id } : {})) },
        },
      ],
    });
    fixture = TestBed.createComponent(ClaimDetailsComponent);
    fixture.detectChanges();
  };
  const text = () => fixture.nativeElement.textContent;

  it("shows the claim from the store", () => {
    render("CLM-2026-00002", { claims, error: null });

    expect(text()).toContain("Patient 2");
    expect(text()).toContain("Care Health");
    expect(text()).toContain("Approved");
    // Overpaid by the insurer: nothing is outstanding.
    expect(fixture.componentInstance.outstandingAmount).toBe(0);
  });

  it("says when the claim does not exist or is still loading", () => {
    render("CLM-2026-99999", { claims, error: null });
    expect(text()).toContain("Claim not found.");

    TestBed.resetTestingModule();
    render("CLM-2026-00002", { claims: null, error: null });
    expect(text()).toContain("Loading claim");
  });
});
