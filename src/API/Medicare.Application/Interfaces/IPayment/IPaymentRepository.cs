using Medicare.Application.Models.Payments;

namespace Medicare.Application.Interfaces.IPayments
{
    public interface IPaymentRepository
    {
        Task<List<PaymentRecordModel>> GetPaymentRecordsByPatientIdAsync(GetPaymentRecordsRequestModel model);
        Task<PaymentRecordModel?> GetPaymentRecordByIdAsync(int paymentRecordId, int hospitalId);
        Task<PaymentTransactionResponseModel> SavePaymentAsync(SavePaymentRequestModel model);
        Task<PaymentTransactionResponseModel> UpdatePaymentAsync(UpdatePaymentRequestModel model);
        Task<PaymentTransactionResponseModel> VoidPaymentAsync(VoidPaymentRequestModel model);
        Task<List<PaymentTransactionModel>> GetPaymentTransactionsByRecordIdAsync(int paymentRecordId, int hospitalId);
    }
}