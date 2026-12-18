using MediatR;
using Medicare.Application.Models.Payments;

namespace Medicare.Application.Features.Commands.Payment
{
    public record UpdateFrontDeskPaymentCommand(UpdatePaymentRequestModel model) : IRequest<PaymentTransactionResponseModel>;
}
