using MediatR;
using Medicare.Application.Models.Appointment;
using Medicare.Application.Models.CommonModels.ResponseModel;

namespace Medicare.Application.Features.Commands.Appointment
{
    public record CreateAppointmentByReceptionistCommand(ReceptionistAppointmentRequestModel model) : IRequest<ResponseModel>;
}
