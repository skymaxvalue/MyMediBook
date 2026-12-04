using Medicare.Application.Interfaces.IErrorHandling;
using System;
using System.Text.Json.Serialization;

namespace Medicare.Application.Models.Prescription
{
    public class RefillPatientProfileModel : IErrorHandling
    {
        public int IsSuccess { get; set; }
        public int Status { get; set; }
        public string ResponseMessage { get; set; }
        public string? LastVisit { get; set; }          
        public int? PhysicianId { get; set; }
        public string? PhysicianName { get; set; }
        public string? Department { get; set; }
        public string? PhysicianPhone { get; set; }
        public List<string> Diagnoses { get; set; } = new();
        public List<string> Monitoring { get; set; } = new();
        [JsonIgnore] 
        public string? DiagnosesText { get; set; }
        [JsonIgnore] 
        public string? BloodPressure { get; set; }
        [JsonIgnore] 
        public decimal? HeartRate { get; set; }
        [JsonIgnore] 
        public decimal? SpO2 { get; set; }
        [JsonIgnore] 
        public decimal? Temperature { get; set; }
        [JsonIgnore] 
        public string? VitalsDate { get; set; }
    }
}
