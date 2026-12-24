import { NO_ERRORS_SCHEMA } from "@angular/core";
import { BaseChartDirective } from "ng2-charts";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { provideMockStore } from "@ngrx/store/testing";
import { toClaim } from "../service/claims.api.service";
import { claimsFeatureKey, ClaimsState, initialState } from "../store/claims.reducer";
import { ClaimDashboardComponent } from "./claim-dashboard.component";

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

describe("ClaimDashboardComponent", () => {
  let component: ClaimDashboardComponent;
  let fixture: ComponentFixture<ClaimDashboardComponent>;

  const render = (state: Partial<ClaimsState>) => {
    TestBed.configureTestingModule({
      imports: [ClaimDashboardComponent],
      providers: [
        provideRouter([]),
        provideMockStore({ initialState: { [claimsFeatureKey]: { ...initialState, ...state } } }),
      ],
    });
    // jsdom has no canvas to draw the charts on.
    TestBed.overrideComponent(ClaimDashboardComponent, {
      remove: { imports: [BaseChartDirective] },
      add: { schemas: [NO_ERRORS_SCHEMA] },
    });
    fixture = TestBed.createComponent(ClaimDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    fixture.detectChanges();
  };
  const cards = () =>
    [...fixture.nativeElement.querySelectorAll(".cl-kpi__value")].map((e: any) => e.textContent.trim());

  it("counts the claims by status", () => {
    render({ claims, error: null });

    expect(cards()).toEqual(["3", "1", "1", "1", "0"]);
    expect(component.topPayers()[0]).toEqual({ payer: "Star Health", count: 2, percentage: 100 });
  });

  it("shows a dash on the cards until the claims load", () => {
    render({ claims: null, error: null });

    expect(cards()).toEqual(["—", "—", "—", "—", "—"]);
  });
});
