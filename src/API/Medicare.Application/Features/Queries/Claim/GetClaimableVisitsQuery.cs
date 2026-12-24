using MediatR;
using Medicare.Application.Models.Claim;

namespace Medicare.Application.Features.Queries.Claim
{
    public record GetClaimableVisitsQuery(int hospitalId) : IRequest<List<ClaimableVisitModel>>;
}
