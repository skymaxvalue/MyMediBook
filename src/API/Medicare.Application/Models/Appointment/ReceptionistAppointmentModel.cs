using System.Text.Json.Serialization;

namespace Medicare.Application.Models.Appointment
{
    public class ReceptionistAppointmentRequestModel
    {
        [JsonIgnore]
        public int HospitalId { get; set; }
        [JsonIgnore]
        public Guid UserId { get; set; }
        public int PatientId { get; set; }
        public int ProfileId { get; set; }
        public int SlotId { get; set; }
        public int? VisitPurposeId { get; set; }
        public int? VisitTypeId { get; set; }
        
        public string OtpMethod { get; set; } = "none";

        public bool Insurance { get; set; }
        public InsuranceData? InsuranceData { get; set; }
        public PaymentData? PaymentData { get; set; }
    }

    /// <summary>
    /// An appointment with both addresses it concerns: the account holder (PatientAccountMaster),
    /// who receives the booking OTP, and the profile it was booked for (PatientProfile).
    /// </summary>
    public class AppointmentOtpTargetModel
    {
        public int AppointmentId { get; set; }
        public int HospitalId { get; set; }
        public string? OtpMethod { get; set; }
        public string? OtpStatus { get; set; }
        public string? AccountEmail { get; set; }
        public string? AccountName { get; set; }
        public string? ProfileEmail { get; set; }
        public string? ProfileName { get; set; }
    }

    /// <summary>A slot with the doctor and hospital it belongs to.</summary>
    public class SlotDoctorModel
    {
        public int SlotId { get; set; }
        public int AssociateId { get; set; }
        public int HospitalId { get; set; }
    }

    /// <summary>A patient profile that is enrolled in a given hospital.</summary>
    public class HospitalPatientProfileModel
    {
        public int PatientId { get; set; }
        public int ProfileId { get; set; }
        public string? FirstName { get; set; }
        public string? LastName { get; set; }
        public string? Email { get; set; }
        /// <summary>The account holder's email (PatientAccountMaster); the booking OTP goes here.</summary>
        public string? AccountEmail { get; set; }
    }
}
