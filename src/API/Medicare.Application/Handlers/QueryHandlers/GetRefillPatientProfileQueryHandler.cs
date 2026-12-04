using MediatR;
using Medicare.Application.Features.Queries.PrescriptionRefill;
using Medicare.Application.Interfaces.IPrescriptionRefill;
using Medicare.Application.Models.Prescription;

namespace Medicare.Application.Handlers.QueryHandlers
{
    public class GetRefillPatientProfileQueryHandler : IRequestHandler<GetRefillPatientProfileQuery, RefillPatientProfileModel>
    {
        private readonly IPrescriptionRefillRepository _repository;
        public GetRefillPatientProfileQueryHandler(IPrescriptionRefillRepository repository) 
        { 
            _repository = repository;
        }
        public async Task<RefillPatientProfileModel> Handle(GetRefillPatientProfileQuery request, CancellationToken ct)
        {
            if (request.profileId <= 0)
                return new RefillPatientProfileModel
                {
                    IsSuccess = 0,
                    Status = 0,
                    ResponseMessage = "Profile Is Required"
                };

            return await _repository.GetRefillPatientProfileAsync(request.profileId, request.hospitalId);
        }
    }
}
