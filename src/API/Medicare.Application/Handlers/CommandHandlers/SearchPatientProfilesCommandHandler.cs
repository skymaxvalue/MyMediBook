using MediatR;
using Medicare.Application.Models.Patient;
using Medicare.Application.Interfaces.IPatient;
using Medicare.Application.Features.Commands.Patient;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class SearchPatientProfilesCommandHandler : IRequestHandler<SearchPatientProfilesCommand, List<SearchPatientResponseModel>>
    {
        private readonly IPatientRepository _patientRepository;
        public SearchPatientProfilesCommandHandler(IPatientRepository patientRepository)
        {
            _patientRepository = patientRepository;
        }
        public async Task<List<SearchPatientResponseModel>> Handle(SearchPatientProfilesCommand request, CancellationToken cancellationToken)
        {
            return await _patientRepository.SearchPatientProfilesAsync(request.model);
        }
    }
}
