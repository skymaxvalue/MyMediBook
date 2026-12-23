using MediatR;
using Medicare.Application.Models.FollowUpVisit;

namespace Medicare.Application.Features.Queries.FollowUpVisit
{
    public record GetPreviousFollowUpVisitQuery(int profileId, int hospitalId) : IRequest<PreviousFollowUpVisitModel>;
}
