namespace Medicare.Application.Models.Prescription
{
    public class RefillPharmacyModel
    {
        public int PharmacyId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? Address { get; set; }
        public bool IsPreferred { get; set; }
    }
}
