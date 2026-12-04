import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { FrontOfficeHeaderComponent } from "../front-office-layout/front-office-header/front-office-header.component";

@Component({
  imports: [RouterOutlet,
    FrontOfficeHeaderComponent],
  selector: "app-doctor-layout",
  styleUrl: "./doctor-layout.component.css",
  templateUrl: "./doctor-layout.component.html",
})
export class DoctorLayoutComponent { }
