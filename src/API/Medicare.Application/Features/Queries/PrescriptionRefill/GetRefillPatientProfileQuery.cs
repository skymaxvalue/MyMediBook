using MediatR;
using Medicare.Application.Models.Prescription;

namespace Medicare.Application.Features.Queries.PrescriptionRefill
{
    public record GetRefillPatientProfileQuery(int profileId, int hospitalId) : IRequest<RefillPatientProfileModel>;
}
