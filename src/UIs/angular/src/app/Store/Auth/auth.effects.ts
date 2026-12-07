import { Injectable } from "@angular/core";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { AuthService } from "../../core/Services/auth/auth.service";
import * as AuthActions from "./auth.actions";
import { catchError, mergeMap, map, of, tap, exhaustMap } from "rxjs";
import { Router } from "@angular/router";
import * as NavActions from "../Shared/Navigation/navigation.action";
import * as CommonActions from "../../Store/Common/common.actions";
import { otpRequestModel } from "../../core/Models/common/otp.model";

@Injectable()
export class AuthEffects {
  constructor(
    private actions$: Actions,
    private authService: AuthService,
    private router: Router
  ) {}

  //   Login Effect

  login$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.login),
      mergeMap((action) =>
        this.authService
          .loginPatient(
            {
              username: action.username,
              password: action.password,
            },
            action.role
          )
          .pipe(
            tap((response: any) => {
              localStorage.setItem("token", response.tokenKey);
              localStorage.setItem("refreshToken", response.refreshToken);
              localStorage.setItem("user", JSON.stringify(response.data));
              this.authService.startRefreshTimer();
            }),
            map((response: any) => {
              return AuthActions.loginSuccess({ user: response });
            }),
            catchError((error) =>
              of(
                AuthActions.loginFailure({
                  error: error.message || "Login Failed",
                })
              )
            )
          )
      )
    )
  );

  //Login Success

  LoginSuccess$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.loginSuccess),
      map(({ user }) => {
        const data = user?.data;
        const roleName: string = data?.roleName;

        switch (roleName) {
          case "Patient":
            return data?.needsHospitalSelection || !data?.activeHospitalId
              ? NavActions.NavigateToPatientHospitalSelectionPage()
              : NavActions.NavigateToPatientDashboardPage();
          case "Receptionist":
            return NavActions.NavigateToFrontOfficeDashboardPage();
          case "Doctor":
            return NavActions.NavigateToDoctorDashboardPage();
          case "Admin":
            return NavActions.NavigateToAdminDashboardPage();
          default:
            return AuthActions.loginFailure({ error: "Unknown role" });
        }
      })
    )
  );

  refreshToken$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.refreshToken),

      mergeMap(() =>
        this.authService.callRefreshToken().pipe(
          map((response: any) =>
            AuthActions.refreshTokenSuccess({
              accessToken: response.accessToken,
              refreshToken: response.refreshToken,
            })
          ),

          catchError((error) =>
            of(
              AuthActions.refreshTokenFailure({
                error: error.message || "Refresh Token Failed",
              })
            )
          )
        )
      )
    )
  );

  // LogOut$ = createEffect(() =>
  //   this.actions$.pipe(
  //     ofType(AuthActions.LogOut),
  //     exhaustMap(() => {
  //       const refreshToken = localStorage.getItem("refreshToken") ?? "";
  //       return this.authService.logout(refreshToken).pipe(
  //         map((response) => {
  //           return AuthActions.LogOutComplete({ response });
  //         }),
  //         catchError((error) => of(AuthActions.LogOutFailure({ error })))
  //       );
  //     })
  //   )
  // );

  logOutComplete$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.logOutComplete),
        tap(() => {
          this.authService.stopRefreshTimer(); // [Guessing] add this; the timer must stop
          ["token", "refreshToken", "user", "loggedInUser", "isLoggedIn", "pendingUser"].forEach(
            (k) => localStorage.removeItem(k)
          );
          map(() => {
            return AuthActions.NavigateToLoginPage();
          });
        })
      ),
    { dispatch: false }
  );

  NavigateToLoginPage$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.NavigateToLoginPage),
      tap(() => {
        return this.router.navigate(["/login"]);
      })
    )
  );

  //  Register Effect

  registerPatient$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.registerSelfPatientAccount),
      mergeMap((action) =>
        this.authService.registerSelfPatientAccount(action.payload).pipe(
          map((response: any) => AuthActions.registerSelfPatientAccountSuccess({ response })),
          catchError((error) =>
            of(
              AuthActions.registerSelfPatientAccountFailure({
                error: error.message || "Registration Failed",
              })
            )
          )
        )
      )
    )
  );

  getSecurityQuestions$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.getSecurityQuestions),
      mergeMap(() =>
        this.authService.getSecurityQuestions().pipe(
          map((response: any) => AuthActions.getSecurityQuestionsSuccess({ questions: response })),
          catchError((error) =>
            of(
              AuthActions.getSecurityQuestionsFailure({
                error: error.message || "Failed to load security questions",
              })
            )
          )
        )
      )
    )
  );

  getCountries$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.getCountries),
      mergeMap(() =>
        this.authService.getCountries().pipe(
          map((response) => AuthActions.getCountriesSuccess({ response })),
          catchError((error) =>
            of(
              AuthActions.getCountriesFailure({
                error: error.message || "Failed to load countries",
              })
            )
          )
        )
      )
    )
  );

  getStates$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.getStates),
      mergeMap((action) =>
        this.authService.getStates(action.countryId).pipe(
          map((response) => AuthActions.getStatesSuccess({ response })),
          catchError((error) =>
            of(AuthActions.getStatesFailure({ error: error.message || "Failed to load states" }))
          )
        )
      )
    )
  );

  getCities$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.getCities),
      mergeMap((action) =>
        this.authService.getCities(action.stateId).pipe(
          map((response) => AuthActions.getCitiesSuccess({ response })),
          catchError((error) =>
            of(AuthActions.getCitiesFailure({ error: error.message || "Failed to load cities" }))
          )
        )
      )
    )
  );

  ForrgetResetPasswordRequest$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.ForrgetResetPassword),
      mergeMap((action) =>
        this.authService.ForgotPassReset(action.password, action.token, action.isAssociate).pipe(
          map((response: any) =>
            AuthActions.ForrgetResetPasswordSuccess({ resetPassRes: response })
          ),
          catchError((error) =>
            of(
              AuthActions.ForrgetResetPasswordFailure({
                error: error.message || "Otp verification Failed",
              })
            )
          )
        )
      )
    )
  );

  //  Register Effect

  registerPatientByReceptionist$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.registerPatientAccountByReceptionist),
      mergeMap((action) =>
        this.authService.registerPatientByReceptionist(action.payload).pipe(
          map((response) => AuthActions.registerPatientAccountByReceptionistSuccess({ response })),
          catchError((error) =>
            of(
              AuthActions.registerPatientAccountByReceptionistFailure({
                error: error || "Registration Failed",
              })
            )
          )
        )
      )
    )
  );
  sendOtpAfterRegister$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.registerPatientAccountByReceptionistSuccess),
        tap(({ response }) => {
          const payload: otpRequestModel = {
            email: response.responsibleEmail ?? "",
            purpose: 2,
          };
          CommonActions.redirectToOtpVerificationPage();
          AuthActions.requestOTP({ payload });
        })
      ),
    { dispatch: false }
  );
}
