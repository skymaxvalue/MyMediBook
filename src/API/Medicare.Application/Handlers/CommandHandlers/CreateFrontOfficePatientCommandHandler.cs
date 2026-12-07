using MediatR;
using Medicare.Application.Features.Commands.Authentication;
using Medicare.Application.Interfaces.IAuthRepository;
using Medicare.Application.Models.Patient;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class CreateFrontOfficePatientCommandHandler : IRequestHandler<CreateFrontOfficePatientCommand, CreateFrontOfficePatientResponseModel>
    {
        private readonly IAuthRepository _authRepository;
        private readonly PasswordHelper _passwordHelper;
        public CreateFrontOfficePatientCommandHandler(IAuthRepository authRepository, PasswordHelper passwordHelper)
        {
            _authRepository = authRepository;
            _passwordHelper = passwordHelper;
        }
        public async Task<CreateFrontOfficePatientResponseModel> Handle(CreateFrontOfficePatientCommand request, CancellationToken cancellationToken)
        {
            if(request.model.ResponsiblePatientId > 0 && request.model.RelationTypeId > 0)
            {
                return await _authRepository.CreateFrontOfficePatientProfileAccount(request.model);
            }
            request.model.RelationTypeId = null;
            request.model.ResponsiblePatientId = null;
                
            // Generate Temporary Password 
            var passwordHash = _passwordHelper.HashPassword(_passwordHelper.GenerateTempPassword());
            request.model.PasswordHash = passwordHash;
            
            return await _authRepository.CreateFrontOfficePatientAccount(request.model);
        }
    }
}
