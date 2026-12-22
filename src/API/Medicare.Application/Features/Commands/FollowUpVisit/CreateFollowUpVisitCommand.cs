using MediatR;
using Medicare.Application.Models.FollowUpVisit;

namespace Medicare.Application.Features.Commands.FollowUpVisit
{
    public record CreateFollowUpVisitCommand(CreateFollowUpVisitRequestModel model) : IRequest<CreateFollowUpVisitResponseModel>;
}
