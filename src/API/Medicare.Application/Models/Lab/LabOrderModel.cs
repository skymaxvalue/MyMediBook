using System.Text.Json.Serialization;

namespace Medicare.Application.Models.Lab
{
    public class LabOrderRequestModel
    {
        public int DoctorId { get; set; }
        public int PatientId { get; set; }
        public int ProfileId { get; set; }
        public string Priority { get; set; }
        public string? Notes { get; set; }
        public string TestList { get; set; }
        public int? SpecimenTypeId { get; set; }
        public DateTime? CollectionDate { get; set; }
        public string? CollectedBy { get; set; }
        public string? CustomTests { get; set; }
        public string? FacilityLocation { get; set; }
        public string? Department { get; set; }
        public string? ContactPhone { get; set; }
        public string? ResultDelivery { get; set; }
        [JsonIgnore]
        public int HospitalId { get; set; }
        [JsonIgnore]
        public int CreatedBy { get; set; }
    }
}
