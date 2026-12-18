using MediatR;
using Medicare.Application.Models.Payments;

namespace Medicare.Application.Features.Commands.Payment
{
    public record SaveFrontDeskPaymentCommand(SavePaymentRequestModel model) : IRequest<PaymentTransactionResponseModel>;
}
