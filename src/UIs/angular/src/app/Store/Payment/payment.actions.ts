import { createAction, props } from '@ngrx/store';
import { ISearchPatientRequestModel, ISearchPatientResponseModel } from 'src/app/core/Models/common/search-patient.model';
import { ISavePaymentRequest, ISavePaymentResponse } from 'src/app/core/Models/payment/payment.model';

// Search Patients
export const searchPatients = createAction(
    '[Payment] Search Patients',
    props<{ payload: ISearchPatientRequestModel }>()
);

// Search Patients Success
export const searchPatientsSuccess = createAction(
    '[Payment] Search Patients Success',
    props<{ patients: ISearchPatientResponseModel[] }>()
);

// Search Patients Failure
export const searchPatientsFailure = createAction(
    '[Payment] Search Patients Failure',
    props<{ error: any }>()
);

export const getPaymentListByPatientId = createAction(
    '[Payment] Get Payment List By Patient Id',
    props<{ patientId: string }>()
);

export const getPaymentListByPatientIdSuccess = createAction(
    '[Payment] Get Payment List By Patient Id Success',
    props<{ paymentList: any[] }>()
);

export const getPaymentListByPatientIdFailure = createAction(
    '[Payment] Get Payment List By Patient Id Failure',
    props<{ error: any }>()
);

// Save Payment (front desk)
export const savePayment = createAction(
    '[Payment] Save Payment',
    props<{ payload: ISavePaymentRequest }>()
);

export const savePaymentSuccess = createAction(
    '[Payment] Save Payment Success',
    props<{ result: ISavePaymentResponse }>()
);

export const savePaymentFailure = createAction(
    '[Payment] Save Payment Failure',
    props<{ error: string }>()
);

export const clearSavePaymentResult = createAction(
    '[Payment] Clear Save Payment Result'
);