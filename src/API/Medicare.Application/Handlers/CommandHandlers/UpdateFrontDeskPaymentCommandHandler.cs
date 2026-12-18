using MediatR;
using Medicare.Application.Features.Commands.Payment;
using Medicare.Application.Interfaces.IPayments;
using Medicare.Application.Models.Payments;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class UpdateFrontDeskPaymentCommandHandler : IRequestHandler<UpdateFrontDeskPaymentCommand, PaymentTransactionResponseModel>
    {
        private readonly IPaymentRepository _paymentRepository;

        public UpdateFrontDeskPaymentCommandHandler(IPaymentRepository paymentRepository)
        {
            _paymentRepository = paymentRepository;
        }

        public async Task<PaymentTransactionResponseModel> Handle(UpdateFrontDeskPaymentCommand request, CancellationToken cancellationToken)
        {
            return await _paymentRepository.UpdatePaymentAsync(request.model);
        }
    }
}
