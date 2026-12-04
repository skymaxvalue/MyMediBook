using MediatR;
using Medicare.Application.Models.Prescription;

namespace Medicare.Application.Features.Queries.PrescriptionRefill
{
    public record GetRefillPharmaciesQuery(int? profileId, int hospitalId) : IRequest<List<RefillPharmacyModel>>;
}
