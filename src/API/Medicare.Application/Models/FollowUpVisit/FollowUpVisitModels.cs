using System.Text.Json;
using Medicare.Application.Interfaces.IErrorHandling;

namespace Medicare.Application.Models.FollowUpVisit
{
    // ---------- Create: request ----------
    public class CreateFollowUpVisitRequestModel
    {
        public int PatientId { get; set; }
        public int ProfileId { get; set; }
        public int? PreviousAppointmentId { get; set; }

        // Step 1
        public DateTime? VisitDate { get; set; }
        public string? VisitType { get; set; }
        public string? ContactMethod { get; set; }
        public string? Companion { get; set; }
        public string? Referrer { get; set; }
        public string? Insurance { get; set; }
        public string? SinceEvents { get; set; }
        public string? NewEvents { get; set; }

        // Step 2
        public string? Condition { get; set; }
        public string? Improvement { get; set; }
        public string? TreatmentAdherence { get; set; }

        // Step 3
        public bool NoMedications { get; set; }
        public List<FollowUpMedicationModel> Medications { get; set; } = new();
        public string? MedicationAdherence { get; set; }
        public string? Refills { get; set; }

        // Step 4
        public FollowUpVitalsModel Vitals { get; set; } = new();

        // Step 5
        public FollowUpNextVisitModel NextVisit { get; set; } = new();

        /// <summary>The rest of the form (symptoms, exam, labs, planned tests, lifestyle, notes), stored as JSON.</summary>
        public JsonElement? Details { get; set; }

        public bool ConsentAccurate { get; set; }
        public bool ConsentSubmit { get; set; }

        // Set by the controller from the JWT, never trusted from the client
        public int HospitalId { get; set; }
        public string CreatedBy { get; set; } = string.Empty;
    }

    public class FollowUpMedicationModel
    {
        public string Name { get; set; } = string.Empty;
        public string Dose { get; set; } = string.Empty;
        public string Frequency { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;   // Continuing | New | Dose changed | Stopped
        public string? Note { get; set; }
    }

    public class FollowUpVitalsModel
    {
        public int? BpSystolic { get; set; }
        public int? BpDiastolic { get; set; }
        public decimal? HeartRate { get; set; }
        public decimal? Temperature { get; set; }
        public string? TemperatureUnit { get; set; }          // F | C
        public decimal? RespiratoryRate { get; set; }
        public decimal? HeightCm { get; set; }
        public decimal? WeightKg { get; set; }
        public decimal? SpO2 { get; set; }
    }

    public class FollowUpNextVisitModel
    {
        public string? Interval { get; set; }                  // w1 | w2 | m1 | m3 | m6 | m12 | asneeded
        public DateTime? Date { get; set; }
        public string? PreferredTime { get; set; }
        public string? VisitType { get; set; }
        public int? AssociateId { get; set; }
        public string? Reason { get; set; }
    }

    // ---------- Create: response ----------
    public class CreateFollowUpVisitResponseModel : IErrorHandling
    {
        public int IsSuccess { get; set; }
        public int Status { get; set; }
        public string ResponseMessage { get; set; } = string.Empty;
        public int? FollowUpVisitId { get; set; }
        public string? FollowUpRefNo { get; set; }
    }

    // ---------- Previous visit ----------
    public class PreviousFollowUpVisitModel : IErrorHandling
    {
        public int IsSuccess { get; set; }
        public int Status { get; set; }
        public string ResponseMessage { get; set; } = string.Empty;
        public int? AppointmentId { get; set; }
        public string? VisitDate { get; set; }                 // yyyy-MM-dd
        public int? AssociateId { get; set; }
        public string? ProviderName { get; set; }
        public string? AppointmentStatus { get; set; }
        public string? Reason { get; set; }
    }
}
