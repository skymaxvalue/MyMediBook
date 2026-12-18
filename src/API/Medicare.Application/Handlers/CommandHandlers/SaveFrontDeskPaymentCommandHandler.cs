using MediatR;
using Medicare.Application.Features.Commands.Payment;
using Medicare.Application.Interfaces.IPayments;
using Medicare.Application.Models.Payments;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class SaveFrontDeskPaymentCommandHandler : IRequestHandler<SaveFrontDeskPaymentCommand, PaymentTransactionResponseModel>
    {
        private readonly IPaymentRepository _paymentRepository;

        public SaveFrontDeskPaymentCommandHandler(IPaymentRepository paymentRepository)
        {
            _paymentRepository = paymentRepository;
        }

        public async Task<PaymentTransactionResponseModel> Handle(SaveFrontDeskPaymentCommand request, CancellationToken cancellationToken)
        {
            return await _paymentRepository.SavePaymentAsync(request.model);
        }
    }
}
