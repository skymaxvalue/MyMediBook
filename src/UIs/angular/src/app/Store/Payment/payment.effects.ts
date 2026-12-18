import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';

import {
    catchError,
    exhaustMap,
    map,
    of,
    switchMap
} from 'rxjs';

import * as PaymentActions from './payment.actions';

import { PaymentService } from
    'src/app/core/Services/payment/payment.service';

@Injectable()
export class PaymentEffects {

    private actions$ = inject(Actions);

    private paymentService = inject(PaymentService);

    searchPatients$ = createEffect(() =>
        this.actions$.pipe(
            ofType(PaymentActions.searchPatients),

            switchMap(({ payload }) =>
                this.paymentService.searchPatients(payload).pipe(

                    map((patients) =>
                        PaymentActions.searchPatientsSuccess({
                            patients: patients || []
                        })
                    ),

                    catchError((error) =>
                        of(
                            PaymentActions.searchPatientsFailure({
                                error:
                                    error?.error?.message ||
                                    error?.message ||
                                    'Unable to search patients.'
                            })
                        )
                    )

                )
            )
        )
    );

    getPaymentListByPatientId$ = createEffect(() =>
        this.actions$.pipe(
            ofType(PaymentActions.getPaymentListByPatientId),
            switchMap(({ patientId }) =>
                this.paymentService.getPaymentListByPatientId(patientId).pipe(
                    map((paymentList) =>
                        PaymentActions.getPaymentListByPatientIdSuccess({ paymentList })
                    ),
                    catchError((error) =>
                        of(
                            PaymentActions.getPaymentListByPatientIdFailure({
                                error:
                                    error?.error?.message ||
                                    error?.message ||
                                    'Unable to get payment list.'
                            })
                        )
                    )
                )
            )
        )
    );

    // exhaustMap: a second click on Confirm Payment while saving is ignored.
    savePayment$ = createEffect(() =>
        this.actions$.pipe(
            ofType(PaymentActions.savePayment),
            exhaustMap(({ payload }) =>
                this.paymentService.savePayment(payload).pipe(
                    map((result) =>
                        PaymentActions.savePaymentSuccess({ result })
                    ),
                    catchError((error) =>
                        of(
                            PaymentActions.savePaymentFailure({
                                error:
                                    error?.error?.statusMessage ||
                                    error?.error?.message ||
                                    'The payment could not be saved. Please try again.'
                            })
                        )
                    )
                )
            )
        )
    );
}