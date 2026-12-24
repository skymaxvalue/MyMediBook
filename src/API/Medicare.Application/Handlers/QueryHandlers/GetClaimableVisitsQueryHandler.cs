using MediatR;
using Medicare.Application.Features.Queries.Claim;
using Medicare.Application.Interfaces.IClaim;
using Medicare.Application.Models.Claim;

namespace Medicare.Application.Handlers.QueryHandlers
{
    public class GetClaimableVisitsQueryHandler : IRequestHandler<GetClaimableVisitsQuery, List<ClaimableVisitModel>>
    {
        private readonly IClaimRepostitory _claimRepostitory;
        public GetClaimableVisitsQueryHandler(IClaimRepostitory claimRepostitory)
        {
            _claimRepostitory = claimRepostitory;
        }
        public async Task<List<ClaimableVisitModel>> Handle(GetClaimableVisitsQuery request, CancellationToken cancellationToken)
        {
            return await _claimRepostitory.GetClaimableVisitsAsync(request.hospitalId);
        }
    }
}
