using Medicare.Application.Interfaces.IErrorHandling;
using System.Text.Json.Serialization;

namespace Medicare.Application.Models.Payments
{
    public class GetPaymentRecordsRequestModel
    {
        public int PatientId { get; set; }
        [JsonIgnore]
        public int HospitalId { get; set; }   // set from JWT, never from the client
        public string? Status { get; set; }   // optional filter
    }

    public class PaymentRecordModel : IErrorHandling
    {
        public int PaymentRecordId { get; set; }
        public string PatientName { get; set; } = string.Empty;
        public DateTime? DOB { get; set; }
        public string? Address { get; set; }
        public string? PhoneNumber { get; set; }
        /// <summary>MRN of the person the appointment is for (PatientProfile.MRN).</summary>
        public string? MRN { get; set; }
        public int? DoctorId { get; set; }
        public string? DoctorName { get; set; }
        public string? FeeType { get; set; }
        public decimal Fee { get; set; }
        public decimal AmountPaid { get; set; }
        public decimal BalanceDue { get; set; }
        public string Status { get; set; } = string.Empty;
        public bool IsPayable => Status != "Paid" && BalanceDue > 0;
        public string ResponseMessage { get; set; }
        public int IsSuccess { get; set; }
    }

    /// <summary>A payment taken at the front desk against a payment record (appointment).</summary>
    public class SavePaymentRequestModel
    {
        public int PaymentRecordId { get; set; }
        public decimal AmountPaid { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;   // UPI | Card | Cash
        public string? ReferenceNo { get; set; }                      // UPI: 12-digit UTR. Card: 6-character approval code.
        public string? CardType { get; set; }                         // Card: Debit | Credit
        public string? CardLast4 { get; set; }
        public string? PayerUpiId { get; set; }
        [JsonIgnore]
        public int HospitalId { get; set; }   // set from JWT, never from the client
        [JsonIgnore]
        public int CreatedBy { get; set; }    // set from JWT
    }

    /// <summary>Corrects the reference details of a front-desk payment; the amount and method never change.</summary>
    public class UpdatePaymentRequestModel
    {
        public int TransactionId { get; set; }
        public string? ReferenceNo { get; set; }
        public string? CardType { get; set; }
        public string? CardLast4 { get; set; }
        public string? PayerUpiId { get; set; }
        [JsonIgnore]
        public int HospitalId { get; set; }
        [JsonIgnore]
        public int UpdatedBy { get; set; }
    }

    public class VoidPaymentRequestModel
    {
        public int TransactionId { get; set; }
        public string VoidReason { get; set; } = string.Empty;
        [JsonIgnore]
        public int HospitalId { get; set; }
        [JsonIgnore]
        public int VoidedBy { get; set; }
    }

    /// <summary>Result of saving, correcting or voiding a payment.</summary>
    public class PaymentTransactionResponseModel : IErrorHandling
    {
        public int Status { get; set; }
        public int ResponseId { get; set; }
        public int TransactionId { get; set; }
        public string? ReceiptNo { get; set; }
        public int PaymentRecordId { get; set; }
        public decimal AmountPaid { get; set; }
        public decimal? BalanceDue { get; set; }
        public string? RecordStatus { get; set; }   // Paid | PartiallyPaid | Unpaid (save and void only)
        public string ResponseMessage { get; set; } = string.Empty;
        public int IsSuccess { get; set; }
    }

    /// <summary>One payment of a payment record, front-desk or claim.</summary>
    public class PaymentTransactionModel
    {
        public int TransactionId { get; set; }
        public int PaymentRecordId { get; set; }
        public string? ReceiptNo { get; set; }
        public decimal AmountPaid { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public string? ReferenceNo { get; set; }
        public string? CardType { get; set; }
        public string? CardLast4 { get; set; }
        public string? PayerUpiId { get; set; }
        public string PaymentStatus { get; set; } = string.Empty;   // Completed | Voided
        public string? VoidReason { get; set; }
        public DateTime? VoidedDate { get; set; }
        public DateTime TransactionDate { get; set; }
        public bool IsFrontDesk { get; set; }   // only these can be corrected or voided
    }
}