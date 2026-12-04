import { ComponentFixture, TestBed } from "@angular/core/testing";
import { InpatientWorkflowComponent } from "./inpatient-workflow.component";

describe("InpatientWorkflowComponent", () => {
  let component: InpatientWorkflowComponent;
  let fixture: ComponentFixture<InpatientWorkflowComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InpatientWorkflowComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InpatientWorkflowComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
