import { Injectable } from "@angular/core";
import * as A from "./common.actions";
import { Dialog } from "@angular/cdk/dialog";
import { switchMap, map, catchError, of, tap, filter, exhaustMap } from "rxjs";
import { Actions, createEffect, ofType } from "@ngrx/effects";
import { CommonService } from "../../core/Services/common/common.service";
import { PatientSelectionDialogComponent } from "../../shared/Components/shared-patient-search/patient-selection-dialog/patient-selection-dialog.component";
import { ISearchPatientResponseModel } from "../../core/Models/common/search-patient.model";
import { Router } from "@angular/router";

@Injectable()
export class CommonEffects {
  constructor(
    private actions$: Actions,
    private commonService: CommonService,
    private dialog: Dialog,
    private router: Router
  ) {}

  SearchPatients$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.searchPatients),
      switchMap(({ payload }) =>
        this.commonService.searchPatients(payload).pipe(
          map((response) => A.searchPatientsSuccess({ response })),
          catchError((error) => of(A.searchPatientsFailure({ error })))
        )
      )
    )
  );

  search$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.searchPatientProfiles),
      switchMap(({ payload }) =>
        this.commonService.searchPatientProfiles(payload).pipe(
          map((response) => A.searchPatientProfilesSuccess({ response })),
          catchError((err) =>
            of(A.searchPatientProfilesFailure({ error: err?.message ?? "Search failed." }))
          )
        )
      )
    )
  );

  openPatientSwitchDialog$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.openPatientSwitchDialog),
      exhaustMap(
        () =>
          this.dialog.open<ISearchPatientResponseModel | null>(PatientSelectionDialogComponent, {
            width: "600px",
            maxWidth: "95vw",
            height: "auto",
            maxHeight: "85vh",
            // no `data`: the dialog reads the store itself
          }).closed
      ),
      filter((patient): patient is ISearchPatientResponseModel => !!patient),
      map((patient) => A.patientSelectedFromSearch({ patient }))
    )
  );

  patientSelectedFromSearch$ = this.actions$.pipe(
    ofType(A.patientSelectedFromSearch),
    map((a) => a.patient)
  );

  redirectToOtpVerificationPage$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(A.redirectToOtpVerificationPage),
        tap(() => {
          this.router.navigate(["/front-office/patient-booking-info"]);
        })
      ),
    { dispatch: false }
  );

  redirectToBookingInfoPage$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(A.redirectToBookingInfoPage),
        tap(() => {
          this.router.navigate(["/front-office/patient-booking-info"]);
        })
      ),
    { dispatch: false }
  );

  redirectToPatientRegistration$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(A.redirectToPatientRegistration),
        tap(() => {
          this.router.navigate(["/front-office/patient-registration"]);
        })
      ),
    { dispatch: false }
  );

  searchPatientAccount$ = createEffect(() =>
    this.actions$.pipe(
      ofType(A.searchPatientAccount),
      switchMap(({ payload }) =>
        this.commonService.searchPatientAccount(payload).pipe(
          map((response) => A.searchPatientAccountSuccess({ response })),
          catchError((error) => of(A.searchPatientsFailure({ error })))
        )
      )
    )
  );
}
