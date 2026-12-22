using Medicare.Application.Models.FollowUpVisit;

namespace Medicare.Application.Interfaces.IFollowUpVisit
{
    public interface IFollowUpVisitRepository
    {
        Task<CreateFollowUpVisitResponseModel> CreateFollowUpVisitAsync(CreateFollowUpVisitRequestModel model);
        Task<PreviousFollowUpVisitModel> GetPreviousVisitAsync(int profileId, int hospitalId);
    }
}
