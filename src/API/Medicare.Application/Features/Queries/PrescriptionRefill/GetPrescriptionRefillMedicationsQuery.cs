using MediatR;

namespace Medicare.Application.Features.Queries.PrescriptionRefill
{
    public record GetRefillMedicationsQuery(RefillMedicationsRequestModel model) : IRequest<List<RefillMedicationModel>>;
}
