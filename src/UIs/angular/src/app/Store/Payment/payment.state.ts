import {
    ISearchPatientRequestModel,
    ISearchPatientResponseModel
} from 'src/app/core/Models/common/search-patient.model';
import { ISavePaymentResponse } from 'src/app/core/Models/payment/payment.model';

export interface PaymentState {
    patients: ISearchPatientResponseModel[];
    loading: boolean;
    error: string | null;
    searchRequest: ISearchPatientRequestModel | null;
    paymentList: any[];
    saving: boolean;
    saveResult: ISavePaymentResponse | null;
    saveError: string | null;
}

export const initialPaymentState: PaymentState = {
    patients: [],
    loading: false,
    error: null,
    searchRequest: null,
    paymentList: [],
    saving: false,
    saveResult: null,
    saveError: null
};
