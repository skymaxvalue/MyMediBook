import { createReducer, on } from '@ngrx/store';

import * as PaymentActions from './payment.actions';
import { initialPaymentState } from './payment.state';

export const paymentReducer = createReducer(
    initialPaymentState,

    on(PaymentActions.searchPatients, (state, { payload }) => ({
        ...state,
        loading: true,
        error: null,
        searchRequest: payload,
        patients: []
    })),

    on(PaymentActions.searchPatientsSuccess, (state, { patients }) => ({
        ...state,
        patients,
        loading: false,
        error: null
    })),

    on(PaymentActions.searchPatientsFailure, (state, { error }) => ({
        ...state,
        patients: [],
        loading: false,
        error
    })),

    on(PaymentActions.getPaymentListByPatientId, (state, { patientId }) => ({
        ...state,
        loading: true,
        error: null,
        paymentList: []
    })),

    on(PaymentActions.getPaymentListByPatientIdSuccess, (state, { paymentList }) => ({
        ...state,
        paymentList,
        loading: false,
        error: null
    })),

    on(PaymentActions.getPaymentListByPatientIdFailure, (state, { error }) => ({
        ...state,
        paymentList: [],
        loading: false,
        error
    })),

    on(PaymentActions.savePayment, (state) => ({
        ...state,
        saving: true,
        saveResult: null,
        saveError: null
    })),

    on(PaymentActions.savePaymentSuccess, (state, { result }) => ({
        ...state,
        saving: false,
        saveResult: result,
        saveError: null
    })),

    on(PaymentActions.savePaymentFailure, (state, { error }) => ({
        ...state,
        saving: false,
        saveResult: null,
        saveError: error
    })),

    on(PaymentActions.clearSavePaymentResult, (state) => ({
        ...state,
        saving: false,
        saveResult: null,
        saveError: null
    }))
);