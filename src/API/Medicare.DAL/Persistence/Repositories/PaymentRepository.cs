using Dapper;
using Medicare.Application.Interfaces.IErrorLog;
using Medicare.Application.Interfaces.IPayments;
using Medicare.Application.Models.CommonModels.ErrorLog;
using Medicare.Application.Models.Payments;
using Medicare.DAL.Persistence.Dapper;

namespace Medicare.DAL.Persistence.Repositories
{
    public class PaymentRepository : IPaymentRepository
    {
        private readonly IDapperContext _context;
        private readonly IErrorLogRepository _errorLog;

        public PaymentRepository(IDapperContext context, IErrorLogRepository errorLog)
        {
            _context = context;
            _errorLog = errorLog;
        }

        public async Task<List<PaymentRecordModel>> GetPaymentRecordsByPatientIdAsync(GetPaymentRecordsRequestModel model)
        {
            string procName = "USP_GetPaymentRecordsByPatientId";
            List<PaymentRecordModel> returnData = new List<PaymentRecordModel>();
            try
            {
                var param = new DynamicParameters();
                param.Add("PatientId", model.PatientId);
                param.Add("HospitalId", model.HospitalId);
                param.Add("Status", model.Status);

                returnData = await _context.QueryStoredProcListAsync<PaymentRecordModel>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }
        public async Task<PaymentRecordModel?> GetPaymentRecordByIdAsync(int paymentRecordId, int hospitalId)
        {
            string procName = "USP_GetPaymentRecordById";
            PaymentRecordModel? returnData = null;
            try
            {
                var param = new DynamicParameters();
                param.Add("PaymentRecordId", paymentRecordId);
                param.Add("HospitalId", hospitalId);

                returnData = await _context.QuerySingleStoredProcAsync<PaymentRecordModel>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }

        public async Task<PaymentTransactionResponseModel> SavePaymentAsync(SavePaymentRequestModel model)
        {
            string procName = "USP_SaveFrontDeskPayment";
            PaymentTransactionResponseModel returnData = new PaymentTransactionResponseModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("PaymentRecordId", model.PaymentRecordId);
                param.Add("HospitalId", model.HospitalId);
                param.Add("AmountPaid", model.AmountPaid);
                param.Add("PaymentMethod", model.PaymentMethod);
                param.Add("ReferenceNo", model.ReferenceNo);
                param.Add("CardType", model.CardType);
                param.Add("CardLast4", model.CardLast4);
                param.Add("PayerUpiId", model.PayerUpiId);
                param.Add("CreatedBy", model.CreatedBy);

                returnData = await _context.QuerySingleStoredProcAsync<PaymentTransactionResponseModel>(procName, param);
            }
            catch (Exception ex)
            {
                await LogError(procName, ex);
                returnData.ResponseMessage = "The payment could not be saved.";
            }
            return returnData;
        }

        public async Task<PaymentTransactionResponseModel> UpdatePaymentAsync(UpdatePaymentRequestModel model)
        {
            string procName = "USP_UpdateFrontDeskPayment";
            PaymentTransactionResponseModel returnData = new PaymentTransactionResponseModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("TransactionId", model.TransactionId);
                param.Add("HospitalId", model.HospitalId);
                param.Add("ReferenceNo", model.ReferenceNo);
                param.Add("CardType", model.CardType);
                param.Add("CardLast4", model.CardLast4);
                param.Add("PayerUpiId", model.PayerUpiId);
                param.Add("UpdatedBy", model.UpdatedBy);

                returnData = await _context.QuerySingleStoredProcAsync<PaymentTransactionResponseModel>(procName, param);
            }
            catch (Exception ex)
            {
                await LogError(procName, ex);
                returnData.ResponseMessage = "The payment could not be updated.";
            }
            return returnData;
        }

        public async Task<PaymentTransactionResponseModel> VoidPaymentAsync(VoidPaymentRequestModel model)
        {
            string procName = "USP_VoidFrontDeskPayment";
            PaymentTransactionResponseModel returnData = new PaymentTransactionResponseModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("TransactionId", model.TransactionId);
                param.Add("HospitalId", model.HospitalId);
                param.Add("VoidReason", model.VoidReason);
                param.Add("VoidedBy", model.VoidedBy);

                returnData = await _context.QuerySingleStoredProcAsync<PaymentTransactionResponseModel>(procName, param);
            }
            catch (Exception ex)
            {
                await LogError(procName, ex);
                returnData.ResponseMessage = "The payment could not be voided.";
            }
            return returnData;
        }

        public async Task<List<PaymentTransactionModel>> GetPaymentTransactionsByRecordIdAsync(int paymentRecordId, int hospitalId)
        {
            string procName = "USP_GetPaymentTransactionsByRecordId";
            List<PaymentTransactionModel> returnData = new List<PaymentTransactionModel>();
            try
            {
                var param = new DynamicParameters();
                param.Add("PaymentRecordId", paymentRecordId);
                param.Add("HospitalId", hospitalId);

                returnData = await _context.QueryStoredProcListAsync<PaymentTransactionModel>(procName, param);
            }
            catch (Exception ex)
            {
                await LogError(procName, ex);
            }
            return returnData;
        }

        private Task LogError(string procName, Exception ex)
        {
            return _errorLog.InsertErrorLog(new ErrorLogModel()
            {
                IsDBError = false,
                Error_Message = ex.Message,
                Error_Procedure = procName,
                Error_Trace = ex.StackTrace
            });
        }
    }
}