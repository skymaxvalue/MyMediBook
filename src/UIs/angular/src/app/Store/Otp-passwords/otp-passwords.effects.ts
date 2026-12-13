import { Observable, of } from "rxjs";
import * as A from "./otp-passwords.actions";
import { Injectable, inject } from "@angular/core";
import { catchError, exhaustMap, map, mergeMap } from "rxjs/operators";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { OtpPurpose, OtpResponse } from "../../core/Models/common/otp.model";
import { OtpPasswordsService } from "../../core/Services/otp-passwords/otp-passwords.service";

@Injectable()
export class OtpPasswordEffects {
  private actions$ = inject(Actions);
  private otpPasswordsService = inject(OtpPasswordsService);

  private handle(
    call: Observable<OtpResponse>,
    ok: (r: OtpResponse) => any,
    fail: (m: string) => any
  ) {
    return call.pipe(
      map((res) =>
        res?.isSuccess === 1 ? ok(res) : fail(res?.responseMessage ?? "Something went wrong.")
      ),
      catchError((err) =>
        // Failures come back as 400 with the reason in statusMessage (BaseApiController.HandleResponse)
        of(
          fail(
            err?.error?.statusMessage ??
              err?.error?.data?.responseMessage ??
              err?.error?.responseMessage ??
              err?.message ??
              "Something went wrong."
          )
        )
      )
    );
  }

  // LOGIN
  loginRequest$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.loginRequestOtp),
      exhaustMap(({ payload }) =>
        this.handle(
          this.otpPasswordsService.requestOTP({ ...payload, purpose: OtpPurpose.Login }),
          (response) => A.loginRequestOtpSuccess({ response }),
          (error) => A.loginRequestOtpFailure({ error })
        )
      )
    )
  );

  loginVerify$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.loginVerifyOtp),
      exhaustMap(({ payload }) =>
        this.handle(
          this.otpPasswordsService.verifyOTP({ ...payload, purpose: OtpPurpose.Login }),
          (response) => A.loginVerifyOtpSuccess({ response }),
          (error) => A.loginVerifyOtpFailure({ error })
        )
      )
    )
  );

  // REGISTER
  registerRequest$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.registerRequestOtp),
      exhaustMap(({ payload }) =>
        this.handle(
          this.otpPasswordsService.requestOTP({ ...payload, purpose: OtpPurpose.Register }),
          (response) => A.registerRequestOtpSuccess({ response }),
          (error) => A.registerRequestOtpFailure({ error })
        )
      )
    )
  );

  registerVerify$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.registerVerifyOtp),
      exhaustMap(({ payload }) =>
        this.handle(
          this.otpPasswordsService.verifyOTP({ ...payload, purpose: OtpPurpose.Register }),
          (response) => A.registerVerifyOtpSuccess({ response }),
          (error) => A.registerVerifyOtpFailure({ error })
        )
      )
    )
  );

  // ANY PURPOSE (mergeMap: flows for different purposes may run at the same time)
  request$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.requestOtp),
      mergeMap(({ email, purpose, referenceId }) =>
        this.handle(
          this.otpPasswordsService.requestOTP({ email, purpose, referenceId }),
          (response) => A.requestOtpSuccess({ purpose, response }),
          (error) => A.requestOtpFailure({ purpose, error })
        )
      )
    )
  );

  verify$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.verifyOtp),
      mergeMap(({ email, otpCode, purpose, referenceId }) =>
        this.handle(
          this.otpPasswordsService.verifyOTP({ email, otpCode, purpose, referenceId }),
          (response) => A.verifyOtpSuccess({ purpose, response }),
          (error) => A.verifyOtpFailure({ purpose, error })
        )
      )
    )
  );
}
