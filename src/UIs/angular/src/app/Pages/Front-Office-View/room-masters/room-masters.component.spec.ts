import { ComponentFixture, TestBed } from "@angular/core/testing";
import { RoomMastersComponent } from "./room-masters.component";

describe("RoomMastersComponent", () => {
  let component: RoomMastersComponent;
  let fixture: ComponentFixture<RoomMastersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoomMastersComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RoomMastersComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
