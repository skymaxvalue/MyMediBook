using MediatR;
using Medicare.Application.Models.Payments;

namespace Medicare.Application.Features.Queries.Payment
{
    public record GetPaymentTransactionsByRecordIdQuery(int paymentRecordId, int hospitalId) : IRequest<List<PaymentTransactionModel>>;
}
