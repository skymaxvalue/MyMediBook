import { ComponentFixture, TestBed } from "@angular/core/testing";
import { AddNewRoomComponent } from "./add-new-room.component";

describe("AddNewRoomComponent", () => {
  let component: AddNewRoomComponent;
  let fixture: ComponentFixture<AddNewRoomComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddNewRoomComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AddNewRoomComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
  });
});
