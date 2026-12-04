import { Component, ChangeDetectionStrategy } from "@angular/core";
import { FormBuilder, FormsModule } from "@angular/forms";
import { Router, RouterLink, RouterOutlet } from "@angular/router";
import { Store } from "@ngrx/store";
import { take } from "rxjs/operators";
import { AuthService } from "src/app/core/Services/auth/auth.service";
import { AppState } from "src/app/Store/app.state";
import { login, requestOTP } from "src/app/Store/Auth/auth.actions";
import { selectLoginUser, selectRequestedOTP } from "src/app/Store/Auth/auth.selectors";
@Component({
  selector: "app-frontoffice-login",
  imports: [FormsModule, RouterLink],
  templateUrl: "./frontoffice-login.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./frontoffice-login.component.css",
})
export class FrontofficeLoginComponent {
  username = "";
  password = "";

  remember = false;
  showPassword = false;
  emailId: any;

  constructor(
    private router: Router,
    public auth: AuthService,
    private form_builder: FormBuilder,
    private store: Store<AppState>
  ) {
    const savedUser = localStorage.getItem("rememberedUsername");

    if (savedUser) {
      this.username = savedUser;
      this.remember = true;
    }
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }


  // for demo purpose only
  loginAsDoctor(): void {

    const doctorUser = {
      fullName: "Dr. John Smith",
      designationName: "Associate Doctor",
      roleName: "Doctor",
      email: "doctor@healthhaven.com",
      userId: "DOC1001"
    };

    // Store demo doctor information
    localStorage.setItem("user", JSON.stringify(doctorUser));

    localStorage.setItem("userRole", "doctor");

    localStorage.setItem("isLoggedIn", "true");

    localStorage.setItem("loginTime", Date.now().toString());


    this.router.navigate(["/doctor"]);

  }

  onLogin(): void {
    const user = this.username.trim();
    const pass = this.password.trim();

    if (!user) {
      alert("Please enter Employee ID.");
      return;
    }

    if (!pass) {
      alert("Please enter Password.");
      return;
    }

    this.store.dispatch(
      login({
        username: this.username,
        password: this.password,
        role: "associate",
      })
    );

    this.store.select(selectLoginUser).subscribe((res: any) => {
      if (!res) {
        return;
      }

      this.emailId = res.data.email;

      localStorage.setItem("loginTime", Date.now().toString());

      localStorage.setItem("token", res.tokenKey);

      localStorage.setItem("refreshToken", res.refreshToken);

      localStorage.setItem("user", JSON.stringify(res.data));

      // Request OTP
      this.store.dispatch(
        requestOTP({
          email: this.emailId,
        })
      );

      this.store.select(selectRequestedOTP).subscribe((otpRes: any) => {
        if (!otpRes) {
          return;
        }

        this.router.navigate(["/front-office/otp-verification"], {
          state: {
            emailId: this.emailId,
            flow: "login",
          },
        });
      });
    });
  }

  private shakeForm(): void {
    const card = document.querySelector(".login-card");

    if (!card) {
      return;
    }

    card.classList.remove("shake");

    // Force browser reflow so animation can restart
    void (card as HTMLElement).offsetWidth;

    card.classList.add("shake");
  }
}
