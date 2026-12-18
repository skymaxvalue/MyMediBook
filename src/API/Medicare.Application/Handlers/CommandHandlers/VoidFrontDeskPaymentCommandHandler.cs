using MediatR;
using Medicare.Application.Features.Commands.Payment;
using Medicare.Application.Interfaces.IPayments;
using Medicare.Application.Models.Payments;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class VoidFrontDeskPaymentCommandHandler : IRequestHandler<VoidFrontDeskPaymentCommand, PaymentTransactionResponseModel>
    {
        private readonly IPaymentRepository _paymentRepository;

        public VoidFrontDeskPaymentCommandHandler(IPaymentRepository paymentRepository)
        {
            _paymentRepository = paymentRepository;
        }

        public async Task<PaymentTransactionResponseModel> Handle(VoidFrontDeskPaymentCommand request, CancellationToken cancellationToken)
        {
            return await _paymentRepository.VoidPaymentAsync(request.model);
        }
    }
}
