public class RefillMedicationsRequestModel
{
    public int ProfileId { get; set; }
    public bool IncludeInactive { get; set; }
    public int HospitalId { get; set; }            // set by the controller from the JWT
}

public class RefillMedicationModel
{
    public string Id { get; set; } = string.Empty;
    public int PrescriptionId { get; set; }
    public string? Name { get; set; }
    public string? DrugClass { get; set; }
    public string? Strength { get; set; }
    public string? Form { get; set; }
    public string? Directions { get; set; }
    public string? LastFilled { get; set; }
    public string? PrescribedOn { get; set; }
    public string? EndDate { get; set; }
    public int RefillsRemaining { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? StatusDetail { get; set; }
    public string? Pharmacy { get; set; }
    public int? PrescriberDoctorId { get; set; }
    public string? PrescriberName { get; set; }
    public bool IsControlled { get; set; }
    public bool RequiresPriorAuth { get; set; }
}