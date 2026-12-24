import { ComponentFixture, TestBed } from "@angular/core/testing";
import { DashboardComponent } from "./dashboard.component";
import { provideMockStore } from "@ngrx/store/testing";
import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { Router } from "@angular/router";
import { dashboardFeatureKey, DashboardState, initialState } from "./store/dashboard.reducer";

const state: DashboardState = {
  ...initialState,
  summary: {
    totalAppointmentsCount: 1,
    totalWalkinsWaitingCount: 0,
    totalCheckInCount: 1,
    totalPendingPaymentsCount: 68,
    totalLabResultsCount: 137,
  },
  recentPatients: [
    {
      appointmentId: 2243,
      firstName: "Raju",
      lastName: "Sharma",
      uhid: "MED-0010",
      consultationStatus: "Completed",
      minutesSinceCheckIn: 90,
    },
  ],
  todaysQueue: [],
};

describe("DashboardComponent", () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideMockStore({ initialState: { [dashboardFeatureKey]: state } }),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: Router,
          useValue: {
            navigate: jest.fn()
          }
        }
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });

  it("shows the patients from the store", () => {
    const row = fixture.nativeElement.querySelector(".patient-row").textContent;

    expect(row).toContain("Raju Sharma");
    expect(row).toContain("MED-0010");
    expect(row).toContain("Completed");
    expect(row).toContain("1 hour ago");
  });

  it("says so when nothing is booked today", () => {
    expect(fixture.nativeElement.querySelector(".queue-list").textContent).toContain(
      "No appointments booked for today."
    );
  });

  it("shows a dash on the tiles until the counts load", () => {
    expect(component.getStatCount("Lab Results", null)).toBe("—");
    expect(component.getStatCount("Lab Results", state.summary)).toBe(137);
  });
});