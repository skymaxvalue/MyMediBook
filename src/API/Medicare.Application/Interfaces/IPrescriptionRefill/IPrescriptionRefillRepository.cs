using Medicare.Application.Models.Prescription;

namespace Medicare.Application.Interfaces.IPrescriptionRefill
{
    public interface IPrescriptionRefillRepository
    {
        Task<List<RefillMedicationModel>> GetRefillMedicationsAsync(RefillMedicationsRequestModel model);
        Task<List<RefillPharmacyModel>> GetRefillPharmaciesAsync(int? profileId, int hospitalId);
        Task<RefillPatientProfileModel> GetRefillPatientProfileAsync(int profileId, int hospitalId);
        Task<SaveRefillRequestResponseModel> SaveRefillRequestAsync(SaveRefillRequestModel model);
    }
}
