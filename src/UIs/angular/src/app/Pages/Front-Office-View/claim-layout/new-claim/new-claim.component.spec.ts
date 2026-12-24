import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { MockStore, provideMockStore } from "@ngrx/store/testing";
import { ClaimableVisit } from "src/app/core/Models/claims/claims.interface";
import * as ClaimsActions from "../store/claims.actions";
import { claimsFeatureKey, claimsReducer, ClaimsState, initialState } from "../store/claims.reducer";
import { NewClaimComponent } from "./new-claim.component";

const visit = (appointmentId: number, profileId: number, over: Partial<ClaimableVisit> = {}) => ({
  appointmentId,
  patientId: 26,
  profileId,
  patientName: profileId === 1168 ? "Rjnish Kaur" : "Raju Sharma",
  patientRefNo: "MED-0010",
  visitDate: "2026-10-14",
  visitType: "Walk In",
  doctorName: "Dr. Nikhil Bansal",
  visitStatus: "Waiting",
  insuranceProvider: "Star Health",
  policyNumber: "SH-1",
  ...over,
});

const visits = [visit(2222, 1168), visit(2221, 1168, { visitDate: "2026-10-13" }), visit(2243, 1164)];

describe("NewClaimComponent", () => {
  let component: NewClaimComponent;
  let fixture: ComponentFixture<NewClaimComponent>;
  let store: MockStore;
  let dispatch: jest.SpyInstance;

  const setState = (state: Partial<ClaimsState>) => {
    store.setState({ [claimsFeatureKey]: { ...initialState, claims: [], visits, ...state } });
    store.refreshState();
    fixture.detectChanges();
  };
  const text = () => fixture.nativeElement.textContent;
  const created = () =>
    dispatch.mock.calls.map(([a]) => a).filter((a) => a.type === ClaimsActions.createClaim.type);

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [NewClaimComponent],
      providers: [
        provideRouter([]),
        provideMockStore({
          initialState: { [claimsFeatureKey]: { ...initialState, claims: [], visits } },
        }),
      ],
    });
    store = TestBed.inject(MockStore);
    dispatch = jest.spyOn(store, "dispatch");
    fixture = TestBed.createComponent(NewClaimComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("finds patients by name or UHID and groups their visits", () => {
    component.onPatientSearch("rjnish");
    expect(component.filteredPatients().map((p) => [p.patientName, p.visits.length])).toEqual([
      ["Rjnish Kaur", 2],
    ]);

    component.onPatientSearch("med-0010");
    expect(component.filteredPatients()).toHaveLength(2);

    component.onPatientSearch("nobody");
    fixture.detectChanges();
    expect(text()).toContain("No match.");
  });

  it("does not submit without a visit", () => {
    component.onSubmit();
    fixture.detectChanges();

    expect(created()).toHaveLength(0);
    expect(component.formError()).toBe("Please complete the required fields.");
    expect(text()).toContain("Choose a visit.");
  });

  it("removes the message once the form is complete", () => {
    component.onSubmit();
    component.onPatientSearch("raju");
    component.selectPatient(component.filteredPatients()[0]);
    expect(component.formError()).toBe("Please complete the required fields.");

    component.claimForm.patchValue({ amount: 100 });
    expect(component.formError()).toBe("");
  });

  it("fills the form from the visit and sends the claim", () => {
    component.onPatientSearch("rjnish");
    component.selectPatient(component.filteredPatients()[0]);
    expect(component.selectedVisit()).toBeNull();
    component.selectVisit(visits[1]);

    expect(component.claimForm.getRawValue()).toMatchObject({
      patientId: "MED-0010",
      serviceDate: "2026-10-13",
      payer: "Star Health",
      policyId: "SH-1",
    });

    component.claimForm.patchValue({ amount: 1500.5, notes: "  " });
    component.onSubmit();

    expect(created()[0].payload).toEqual({
      appointmentId: 2221,
      patientId: 26,
      profileId: 1168,
      insuranceProvider: "Star Health",
      policyNumber: "SH-1",
      chargeAmount: 1500.5,
      notes: null,
    });
  });

  it("selects the only visit, and forgets it when the name is edited", () => {
    component.onPatientSearch("raju");
    component.selectPatient(component.filteredPatients()[0]);
    expect(component.selectedVisit()?.appointmentId).toBe(2243);

    component.onPatientSearch("raj");
    expect(component.selectedVisit()).toBeNull();
    expect(component.claimForm.value.serviceDate).toBe("");
    expect(component.claimForm.value.patientId).toBe("");
  });

  it("shows the API's reason when saving fails", () => {
    setState({ createError: "A claim already exists for this visit." });

    expect(component.formError()).toBe("A claim already exists for this visit.");
  });

  it("opens the new claim after saving", () => {
    const navigate = jest.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    setState({ createdClaimId: "CLM-2026-00072" });

    expect(navigate).toHaveBeenCalledWith(["/front-office/claims-dashboard/claim-details"], {
      queryParams: { id: "CLM-2026-00072" },
    });
  });

  it("drops the loaded list after saving, so the new claim is fetched", () => {
    const state = claimsReducer(
      { ...initialState, claims: [], isCreating: true },
      ClaimsActions.createClaimSuccess({ claimId: "CLM-2026-00072" })
    );

    expect(state.claims).toBeNull();
    expect(state.isCreating).toBe(false);
  });
});
