import { ComponentFixture, TestBed } from "@angular/core/testing";
import { InPatientComponent } from "./in-patient.component";

describe("InPatientComponent", () => {
  let component: InPatientComponent;
  let fixture: ComponentFixture<InPatientComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InPatientComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InPatientComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
