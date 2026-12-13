import { Component, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { Router, RouterLink, ActivatedRoute } from "@angular/router";
import { Store } from "@ngrx/store";
import { AppState } from "src/app/Store/app.state";
import { ForrgetResetPassword } from "src/app/Store/Auth/auth.actions";
import { selectForgotPassReset } from "src/app/Store/Auth/auth.selectors";

@Component({
  selector: "app-reset-password",
  imports: [ReactiveFormsModule, RouterLink],
  standalone: true,
  templateUrl: "./reset-password.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./reset-password.component.css",
})
export class ResetPasswordComponent implements OnInit {
  resetPasswordForm: FormGroup;
  isSuccessResetPassword: boolean = false;

  showNewPassword = false;
  showConfirmPassword = false;
  token: any;
  /** True when opened from the welcome email's "Set My Password" link (/set-password?token=...). */
  isSetPasswordLink = false;
  // isSuccessResetPassword: any;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private store: Store<AppState>
  ) {
    this.resetPasswordForm = this.fb.group({
      newPassword: [
        "",
        [
          Validators.required,
          Validators.minLength(8),
          Validators.pattern(/^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).*$/),
        ],
      ],

      confirmPassword: ["", Validators.required],
    });
  }
  ngOnInit(): void {
    // The welcome email links here with a JWT in the query string; the
    // forgot-password OTP flow passes its GUID token in navigation state.
    const linkToken = this.route.snapshot.queryParamMap.get("token");
    if (linkToken) {
      this.token = linkToken;
      this.isSetPasswordLink = true;
    } else {
      this.token = history.state.token;
    }
  }

  /** Where the "Login" button goes after success. */
  get loginLink(): string {
    return this.isSetPasswordLink ? "/" : "/front-office/login";
  }

  // Show / Hide New Password
  toggleNewPassword(): void {
    this.showNewPassword = !this.showNewPassword;
  }

  // Show / Hide Confirm Password
  toggleConfirmPassword(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  alert() {
    alert("Please contact your system administrator or IT support.");
  }
  resetPassword(): void {
    if (this.resetPasswordForm.invalid) {
      this.shakeCard();

      alert(
        "Password must contain at least 8 characters, one uppercase letter, one number and one special character."
      );

      return;
    }

    const password = this.resetPasswordForm.get("newPassword")?.value;

    const confirmPassword = this.resetPasswordForm.get("confirmPassword")?.value;

    // Password match validation
    if (password !== confirmPassword) {
      this.shakeCard();

      alert("Passwords do not match.");

      return;
    }

    // Remove recovery data
    localStorage.removeItem("passwordRecoveryUser");

    this.store.dispatch(
      ForrgetResetPassword({
        password: confirmPassword,
        token: this.token,
        isAssociate: this.isSetPasswordLink,
      })
    );

    this.store.select(selectForgotPassReset).subscribe((res: any) => {
      if (res) {
        this.isSuccessResetPassword = true;
      }
    });

    // Navigate to success page
  }

  cancel(): void {
    this.router.navigate([this.isSetPasswordLink ? "/" : "/forgot-password"]);
  }

  private shakeCard(): void {
    const card = document.querySelector(".forgot-card");

    if (!card) return;

    card.classList.remove("shake");

    // Restart animation
    void (card as HTMLElement).offsetWidth;

    card.classList.add("shake");
  }
}
