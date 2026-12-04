using MediatR;
using Medicare.Application.Models.Prescription;

namespace Medicare.Application.Features.Commands.PrescriptionRefill
{
    public record SaveRefillRequestCommand(SaveRefillRequestModel model) : IRequest<SaveRefillRequestResponseModel>;
}
