using MediatR;
using Medicare.Application.Models.Patient;

namespace Medicare.Application.Features.Queries.Patient
{
    public record SearchPatientAccountQuery(SearchPatientAccountRequestModel model) : IRequest<List<PatientAccountSearchResult>>;
}
