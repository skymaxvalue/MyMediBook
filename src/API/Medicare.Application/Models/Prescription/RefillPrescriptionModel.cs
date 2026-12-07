using Medicare.Application.Interfaces.IErrorHandling;

namespace Medicare.Application.Models.Prescription
{
    public class SaveRefillRequestModel
    {
        public int ProfileId { get; set; }
        public int PhysicianId { get; set; }
        public string? PhysicianPhone { get; set; }
        public RefillContactModel Contact { get; set; } = new();
        public List<RefillRequestItemModel> Medications { get; set; } = new();
        public RefillPharmacyInputModel Pharmacy { get; set; } = new();
        public string Reason { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public string Signature { get; set; } = string.Empty;
        public DateTime? SignedOn { get; set; }

        public int HospitalId { get; set; }          // set by the controller from the JWT
        public string CreatedBy { get; set; } = string.Empty;
    }

    public class RefillContactModel
    {
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string? Address1 { get; set; }
        public string? Address2 { get; set; }
        public string? City { get; set; }
        public string? State { get; set; }
        public string? Postal { get; set; }
    }

    public class RefillRequestItemModel { public int ItemId { get; set; } }

    public class RefillPharmacyInputModel
    {
        public int? PharmacyId { get; set; }
        public string? Name { get; set; }
        public string? Phone { get; set; }
        public string? Address { get; set; }
        public bool IsPreferred { get; set; }
    }

    public class SaveRefillRequestResponseModel : IErrorHandling
    {
        public int IsSuccess { get; set; }
        public int Status { get; set; }
        public string? ResponseMessage { get; set; }
        public int? RefillRequestId { get; set; }
        public string? RequestNo { get; set; }
        public string? RequestStatus { get; set; }
        public string? PatientName { get; set; }
        public string? Medications { get; set; }
        public string? Pharmacy { get; set; }
    }
}
