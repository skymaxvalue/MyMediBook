import { Component, ChangeDetectionStrategy } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "app-login-selection",
  imports: [RouterLink],
  templateUrl: "./login-selection.component.html",
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "./login-selection.component.css",
})
export class LoginSelectionComponent {
  readonly currentYear = new Date().getFullYear();
}
