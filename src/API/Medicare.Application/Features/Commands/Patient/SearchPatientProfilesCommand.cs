using MediatR;
using Medicare.Application.Models.Patient;

namespace Medicare.Application.Features.Commands.Patient
{
    public record SearchPatientProfilesCommand(SearchPatientProfileRequestModel model) : IRequest<List<SearchPatientResponseModel>>;
}
