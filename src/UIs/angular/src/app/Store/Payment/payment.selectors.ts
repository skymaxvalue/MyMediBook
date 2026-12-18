import {
    createFeatureSelector,
    createSelector
} from '@ngrx/store';

import { PaymentState } from './payment.state';

export const selectPaymentState =
    createFeatureSelector<PaymentState>('payment');

export const selectPatients = createSelector(
    selectPaymentState,
    state => state.patients
);

export const selectPaymentLoading = createSelector(
    selectPaymentState,
    state => state.loading
);

export const selectPaymentError = createSelector(
    selectPaymentState,
    state => state.error
);

export const selectPaymentList = createSelector(
    selectPaymentState,
    state => state.paymentList
);

export const selectPaymentSaving = createSelector(
    selectPaymentState,
    state => state.saving
);

export const selectSavePaymentResult = createSelector(
    selectPaymentState,
    state => state.saveResult
);

export const selectSavePaymentError = createSelector(
    selectPaymentState,
    state => state.saveError
);