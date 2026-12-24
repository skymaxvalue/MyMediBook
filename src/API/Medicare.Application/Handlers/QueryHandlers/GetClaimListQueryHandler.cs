using MediatR;
using Medicare.Application.Features.Queries.Claim;
using Medicare.Application.Interfaces.IClaim;
using Medicare.Application.Models.Claim;

namespace Medicare.Application.Handlers.QueryHandlers
{
    public class GetClaimListQueryHandler : IRequestHandler<GetClaimListQuery, List<ClaimListItemModel>>
    {
        private readonly IClaimRepostitory _claimRepostitory;
        public GetClaimListQueryHandler(IClaimRepostitory claimRepostitory)
        {
            _claimRepostitory = claimRepostitory;
        }
        public async Task<List<ClaimListItemModel>> Handle(GetClaimListQuery request, CancellationToken cancellationToken)
        {
            return await _claimRepostitory.GetClaimListAsync(request.hospitalId);
        }
    }
}
