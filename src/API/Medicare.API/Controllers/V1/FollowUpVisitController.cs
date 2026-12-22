using MediatR;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Medicare.Application.Models.FollowUpVisit;
using Medicare.Application.Features.Queries.FollowUpVisit;
using Medicare.Application.Features.Commands.FollowUpVisit;

namespace Medicare.API.Controllers.V1
{
    [ApiVersion("1.0")]
    [Route("api/v{version:apiVersion}/[controller]")]
    [ApiController]
    [Authorize]
    public class FollowUpVisitController : BaseApiController
    {
        private readonly IMediator _mediator;
        public FollowUpVisitController(IMediator mediator) => _mediator = mediator;

        [HttpPost]
        [Route("CreateFollowUpVisit")]
        public async Task<IActionResult> CreateFollowUpVisit(CreateFollowUpVisitRequestModel model)
        {
            model.HospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            model.CreatedBy = User.FindFirst("RefId")?.Value ?? string.Empty;

            CreateFollowUpVisitResponseModel response = await _mediator.Send(new CreateFollowUpVisitCommand(model));
            return HandleResponse(response);
        }

        [HttpGet]
        [Route("GetPreviousVisit/{profileId}")]
        public async Task<IActionResult> GetPreviousVisit(int profileId)
        {
            int hospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);

            PreviousFollowUpVisitModel response = await _mediator.Send(new GetPreviousFollowUpVisitQuery(profileId, hospitalId));
            return HandleResponse(response);
        }
    }
}
