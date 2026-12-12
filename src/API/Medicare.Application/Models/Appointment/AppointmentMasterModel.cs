using System.Text.Json.Serialization;

namespace Medicare.Application.Models.Appointment
{
    public class AppointmentMasterModel
    {
        [JsonIgnore]
        public int PatientId { get; set; }
        [JsonIgnore]
        public int EnrollmentId { get; set; }
        public int ProfileId { get; set; }
        public int AssociateId { get; set; }
        public int SlotId { get; set; }
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public int Age { get; set; }
        public int AgeTypeId { get; set; }
        public DateTime DateOfBirth { get; set; }
        public string Email { get; set; }
        public string Gender { get; set; }
        public string Phone { get; set; }
        public int RelationTypeId { get; set; }
        public int? VisitPurposeId { get; set; }
        public int? VisitTypeId { get; set; }
        public string OtpMethod { get; set; }
        public InsuranceData InsuranceData { get; set; }
        public PaymentData PaymentData { get; set; }
        public bool Insurance {  get; set; }
        public string CreatedBy { get; set; }
        public string AssociateRole { get; set; }
        [JsonIgnore]
        public string? OtpStatus { get; set; }
    }

    public class InsuranceData
    {
        public string? Provider { get; set; }
        public string? Policy { get; set; }
        public string? GroupId { get; set; }
        public string? HolderName { get; set; }
        public string? Address { get; set; }
    }

    public class PaymentData
    {
        public string? PaymentType { get; set; }
        public string? CardHolder { get; set; }
        public string? CardNumber { get; set; }
        public string? Expiry { get; set; }
    }
}