using MediatR;
using Medicare.Application.Models.FollowUpVisit;
using Medicare.Application.Interfaces.IFollowUpVisit;
using Medicare.Application.Features.Queries.FollowUpVisit;

namespace Medicare.Application.Handlers.QueryHandlers
{
    public class GetPreviousFollowUpVisitQueryHandler : IRequestHandler<GetPreviousFollowUpVisitQuery, PreviousFollowUpVisitModel>
    {
        private readonly IFollowUpVisitRepository _repository;

        public GetPreviousFollowUpVisitQueryHandler(IFollowUpVisitRepository repository)
        {
            _repository = repository;
        }

        public async Task<PreviousFollowUpVisitModel> Handle(GetPreviousFollowUpVisitQuery request, CancellationToken cancellationToken)
        {
            if (request.profileId <= 0)
                return new PreviousFollowUpVisitModel { IsSuccess = 0, Status = 0, ResponseMessage = "Patient Is Required" };

            return await _repository.GetPreviousVisitAsync(request.profileId, request.hospitalId);
        }
    }
}
