using MediatR;
using Medicare.Application.Models.Payments;

namespace Medicare.Application.Features.Commands.Payment
{
    public record VoidFrontDeskPaymentCommand(VoidPaymentRequestModel model) : IRequest<PaymentTransactionResponseModel>;
}
