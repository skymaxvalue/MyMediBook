namespace Medicare.Application.Models.Patient
{
    public class PatientAccountSearchResult
    {
        public int AccountId { get; set; }
        public int PatientId { get; set; }
        public int ProfileId { get; set; }
        public string FirstName { get; set; } = string.Empty;
        public string? LastName { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Email { get; set; }
    }
}
