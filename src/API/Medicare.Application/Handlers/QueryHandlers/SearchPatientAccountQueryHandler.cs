using MediatR;
using Medicare.Application.Features.Queries.Patient;
using Medicare.Application.Interfaces.IPatient;
using Medicare.Application.Models.Patient;

namespace Medicare.Application.Handlers.QueryHandlers
{
    public class SearchPatientAccountQueryHandler : IRequestHandler<SearchPatientAccountQuery, List<PatientAccountSearchResult>>
    {
        private readonly IPatientRepository _patientRepository;

        public SearchPatientAccountQueryHandler(IPatientRepository patientRepository)
        {
            _patientRepository = patientRepository;
        }

        public async Task<List<PatientAccountSearchResult>> Handle(SearchPatientAccountQuery request, CancellationToken cancellationToken)
        {
            return await _patientRepository.SearchPatientAccountAsync(request.model);
        }
    }
}
