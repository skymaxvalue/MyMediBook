using MediatR;
using Medicare.Application.Models.Claim;

namespace Medicare.Application.Features.Queries.Claim
{
    public record GetClaimListQuery(int hospitalId) : IRequest<List<ClaimListItemModel>>;
}
