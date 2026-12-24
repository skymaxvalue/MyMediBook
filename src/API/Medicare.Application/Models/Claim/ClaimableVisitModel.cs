using Medicare.Application.Interfaces.IErrorHandling;

namespace Medicare.Application.Models.Claim
{
    /// <summary>A checked-in visit that has no claim yet, from USP_GetClaimableVisits.</summary>
    public class ClaimableVisitModel : IErrorHandling
    {
        public int AppointmentId { get; set; }
        public int PatientId { get; set; }
        public int ProfileId { get; set; }
        public string? PatientName { get; set; }
        public string? PatientRefNo { get; set; }
        /// <summary>yyyy-MM-dd</summary>
        public string? VisitDate { get; set; }
        public string? VisitType { get; set; }
        public string? DoctorName { get; set; }
        public string? VisitStatus { get; set; }
        public string? InsuranceProvider { get; set; }
        public string? PolicyNumber { get; set; }
        public int IsSuccess { get; set; }
        public int Status { get; set; }
        public string ResponseMessage { get; set; } = string.Empty;
    }
}
