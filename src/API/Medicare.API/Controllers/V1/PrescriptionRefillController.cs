using MediatR;
using Medicare.Application.Features.Commands.PrescriptionRefill;
using Medicare.Application.Features.Queries.PrescriptionRefill;
using Medicare.Application.Models.Prescription;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Medicare.API.Controllers.V1
{
    [ApiVersion("1.0")]
    [Route("api/v{version:apiVersion}/[controller]")]
    [ApiController]
    [Authorize]
    public class PrescriptionRefillController : BaseApiController
    {
        private readonly IMediator _mediator;
        public PrescriptionRefillController(IMediator mediator) => _mediator = mediator;

        [HttpPost]
        [Route("SaveRefillRequest")]
        public async Task<IActionResult> SaveRefillRequest(SaveRefillRequestModel model)
        {
            model.HospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            var associateId = User.FindFirst("RefId")?.Value;    

            if (!int.TryParse(associateId, out _))  return Unauthorized();
            model.CreatedBy = associateId;

            SaveRefillRequestResponseModel response = new SaveRefillRequestResponseModel();
            response = await _mediator.Send(new SaveRefillRequestCommand(model));
            return HandleResponse(response);
        }

        [HttpPost]
        [Route("GetRefillMedications")]
        public async Task<IActionResult> GetRefillMedications(RefillMedicationsRequestModel model)
        {
            if (model.ProfileId <= 0) return BadRequest(new { message = "Profile Is Required" });
            model.HospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            List<RefillMedicationModel> response = new List<RefillMedicationModel>();
            response = await _mediator.Send(new GetRefillMedicationsQuery(model));
            return HandleListResponse(response);
        }

        [HttpGet]
        [Route("GetRefillPharmacies")]
        public async Task<IActionResult> GetRefillPharmacies([FromQuery] int? profileId)
        {
            int hospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            List<RefillPharmacyModel> response = new List<RefillPharmacyModel>();
            response = await _mediator.Send(new GetRefillPharmaciesQuery(profileId, hospitalId));
            return HandleListResponse(response);
        }

        [HttpGet]
        [Route("GetRefillPatientProfile/{profileId}")]
        public async Task<IActionResult> GetRefillPatientProfile(int profileId)
        {
            int hospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            RefillPatientProfileModel response = new RefillPatientProfileModel();
            response = await _mediator.Send(new GetRefillPatientProfileQuery(profileId, hospitalId));
            return HandleResponse(response);
        }
    }
}
