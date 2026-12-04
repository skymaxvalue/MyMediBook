using MediatR;
using Medicare.Application.Models.Patient;

namespace Medicare.Application.Features.Commands.Patient
{
    public record SearchPatientInAppointmentsCommand(SearchPatientProfileRequestModel model) : IRequest<List<SearchPatientResponseModel>>;
}
