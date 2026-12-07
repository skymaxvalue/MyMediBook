using MediatR;
using Medicare.Application.Features.Queries.PrescriptionRefill;
using Medicare.Application.Interfaces.IPrescriptionRefill;

namespace Medicare.Application.Handlers.QueryHandlers
{
    public class GetPrescriptionRefillMedicationsQueryHandler
    : IRequestHandler<GetRefillMedicationsQuery, List<RefillMedicationModel>>
    {
        private readonly IPrescriptionRefillRepository _repository;
        public GetPrescriptionRefillMedicationsQueryHandler(IPrescriptionRefillRepository repository)
        {
            _repository = repository;
        }

        public async Task<List<RefillMedicationModel>> Handle(GetRefillMedicationsQuery request, CancellationToken ct)
        {
            return await _repository.GetRefillMedicationsAsync(request.model);

        }
    }
}
