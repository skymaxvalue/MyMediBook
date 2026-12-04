using MediatR;
using Medicare.Application.Features.Queries.PrescriptionRefill;
using Medicare.Application.Interfaces.IPrescriptionRefill;
using Medicare.Application.Models.Prescription;

namespace Medicare.Application.Handlers.QueryHandlers
{
    public class GetRefillPharmaciesQueryHandler : IRequestHandler<GetRefillPharmaciesQuery, List<RefillPharmacyModel>>
    {
        private readonly IPrescriptionRefillRepository _repository;
        public GetRefillPharmaciesQueryHandler(IPrescriptionRefillRepository repository) 
        {
            _repository = repository;
        }
        public async Task<List<RefillPharmacyModel>> Handle(GetRefillPharmaciesQuery request, CancellationToken ct)
        {
            return await _repository.GetRefillPharmaciesAsync(request.profileId, request.hospitalId);
        }
    }
}
