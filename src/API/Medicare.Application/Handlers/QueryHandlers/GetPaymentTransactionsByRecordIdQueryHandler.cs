using MediatR;
using Medicare.Application.Features.Queries.Payment;
using Medicare.Application.Interfaces.IPayments;
using Medicare.Application.Models.Payments;

namespace Medicare.Application.Handlers.QueryHandlers
{
    public class GetPaymentTransactionsByRecordIdQueryHandler : IRequestHandler<GetPaymentTransactionsByRecordIdQuery, List<PaymentTransactionModel>>
    {
        private readonly IPaymentRepository _paymentRepository;

        public GetPaymentTransactionsByRecordIdQueryHandler(IPaymentRepository paymentRepository)
        {
            _paymentRepository = paymentRepository;
        }

        public async Task<List<PaymentTransactionModel>> Handle(GetPaymentTransactionsByRecordIdQuery request, CancellationToken cancellationToken)
        {
            return await _paymentRepository.GetPaymentTransactionsByRecordIdAsync(request.paymentRecordId, request.hospitalId);
        }
    }
}
