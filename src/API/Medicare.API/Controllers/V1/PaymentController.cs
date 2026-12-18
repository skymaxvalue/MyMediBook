using MediatR;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Medicare.Application.Models.Payments;
using Medicare.Application.Features.Queries.Payment;
using Medicare.Application.Features.Commands.Payment;

namespace Medicare.API.Controllers.V1
{
    [ApiVersion("1.0")]
    [Route("api/v{version:apiVersion}/[controller]")]
    [ApiController]
    [Authorize]
    public class PaymentController : BaseApiController
    {
        private readonly IMediator _mediator;
        public PaymentController(IMediator mediator)
        {
            _mediator = mediator;
        }

        [HttpPost]
        [Route("GetPaymentRecordsByPatientId/{patientId}")]
        public async Task<IActionResult> GetPaymentRecordsByPatientId(GetPaymentRecordsRequestModel model)
        {
            model.HospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            List<PaymentRecordModel> response = new List<PaymentRecordModel>();
            response = await _mediator.Send(new GetPaymentRecordsByPatientIdQuery(model));
            return HandleListResponse(response);
        }

        [HttpGet]
        [Route("GetPaymentRecordById/{paymentRecordId}")]
        public async Task<IActionResult> GetPaymentRecordById(int paymentRecordId)
        {
            int hospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            PaymentRecordModel response = new PaymentRecordModel();
            response = await _mediator.Send(new GetPaymentRecordByIdQuery(paymentRecordId, hospitalId));
            return HandleResponse(response);
        }

        [HttpPost]
        [Route("SavePayment")]
        public async Task<IActionResult> SavePayment(SavePaymentRequestModel model)
        {
            model.HospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            model.CreatedBy = int.Parse(User.FindFirst("RefId")!.Value);
            PaymentTransactionResponseModel response = await _mediator.Send(new SaveFrontDeskPaymentCommand(model));
            return HandleResponse(response);
        }

        [HttpPut]
        [Route("UpdatePayment")]
        public async Task<IActionResult> UpdatePayment(UpdatePaymentRequestModel model)
        {
            model.HospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            model.UpdatedBy = int.Parse(User.FindFirst("RefId")!.Value);
            PaymentTransactionResponseModel response = await _mediator.Send(new UpdateFrontDeskPaymentCommand(model));
            return HandleResponse(response);
        }

        [HttpPost]
        [Route("VoidPayment")]
        public async Task<IActionResult> VoidPayment(VoidPaymentRequestModel model)
        {
            model.HospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            model.VoidedBy = int.Parse(User.FindFirst("RefId")!.Value);
            PaymentTransactionResponseModel response = await _mediator.Send(new VoidFrontDeskPaymentCommand(model));
            return HandleResponse(response);
        }

        [HttpGet]
        [Route("GetPaymentTransactions/{paymentRecordId}")]
        public async Task<IActionResult> GetPaymentTransactions(int paymentRecordId)
        {
            int hospitalId = int.Parse(User.FindFirst("ActiveHospitalId")!.Value);
            List<PaymentTransactionModel> response = await _mediator.Send(new GetPaymentTransactionsByRecordIdQuery(paymentRecordId, hospitalId));
            return HandleListResponse(response);
        }
    }
}  