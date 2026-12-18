/** Body of POST Payment/SavePayment (hospital and user come from the login token). */
export interface ISavePaymentRequest {
    paymentRecordId: number;
    amountPaid: number;
    paymentMethod: 'UPI' | 'Card' | 'Cash';
    /** UPI: 12-digit UTR. Card: 6-character approval code. */
    referenceNo?: string | null;
    cardType?: 'Debit' | 'Credit' | null;
    cardLast4?: string | null;
    payerUpiId?: string | null;
}

/** What SavePayment returns once the payment is saved. */
export interface ISavePaymentResponse {
    transactionId: number;
    receiptNo: string;
    paymentRecordId: number;
    amountPaid: number;
    balanceDue: number;
    recordStatus: 'Paid' | 'PartiallyPaid' | 'Unpaid';
}
