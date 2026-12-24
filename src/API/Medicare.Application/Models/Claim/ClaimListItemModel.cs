using Medicare.Application.Interfaces.IErrorHandling;

namespace Medicare.Application.Models.Claim
{
    /// <summary>One row of the claims list, from USP_GetClaimList.</summary>
    public class ClaimListItemModel : IErrorHandling
    {
        public int ClaimId { get; set; }
        public int AppointmentId { get; set; }
        public string? PatientName { get; set; }
        public string? PatientRefNo { get; set; }
        public string? InsuranceProvider { get; set; }
        public string? PolicyNumber { get; set; }
        public string? Notes { get; set; }
        public DateTime? DateOfService { get; set; }
        public DateTime? ClaimDate { get; set; }
        public DateTime? SubmittedDate { get; set; }
        public DateTime? LastUpdatedDate { get; set; }
        public decimal TotalChargeAmount { get; set; }
        public decimal TotalAllowedAmount { get; set; }
        public decimal TotalPaidAmount { get; set; }
        public string? ClaimStatus { get; set; }
        public int IsSuccess { get; set; }
        public int Status { get; set; }
        public string ResponseMessage { get; set; } = string.Empty;
    }
}
