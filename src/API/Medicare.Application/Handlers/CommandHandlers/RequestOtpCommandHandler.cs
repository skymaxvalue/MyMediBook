using MediatR;
using Medicare.Application.Features.Commands.Authentication;
using Medicare.Application.Interfaces.IAuthRepository;
using Medicare.Application.Interfaces.IEmail;
using Medicare.Application.Interfaces.UserRepository;
using Medicare.Application.Models.Authentication;
using Medicare.Application.Models.CommonModels.ResponseModel;
using Medicare.Application.Models.User;
using System.Security.Cryptography;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class RequestOtpCommandHandler : IRequestHandler<RequestOtpCommand, ResponseModel>
    {
        private readonly IAuthRepository _authRepository;
        private readonly IEmailJobService _emailJobService;
        private readonly IUserRepository _userRepository;
        private readonly PasswordHelper _passwordHelper;
        public RequestOtpCommandHandler(IAuthRepository authRepository, IEmailJobService emailJobService, IUserRepository userRepository, PasswordHelper passwordHelper)
        {
            _authRepository = authRepository;
            _emailJobService = emailJobService;
            _userRepository = userRepository;
            _passwordHelper = passwordHelper;
        }
        public async Task<ResponseModel> Handle(RequestOtpCommand request, CancellationToken ct)
        {
            var model = request.model;
            var email = model.Email?.Trim();
            if (string.IsNullOrWhiteSpace(email))
                return Fail("Email is required.");

            var user = await _userRepository.GetUserByEmailAsync(email);
            var exists = user != null && user.Status == 1;

            return model.Purpose == OtpPurpose.Register
                ? await HandleRegister(email, exists)
                : await HandleLogin(email, user, exists);
        }

        private async Task<ResponseModel> HandleLogin(string email, UserDetailModel user, bool exists)
        {
            if (!exists) return Fail("Invalid Email Address.");

            var rawOtp = GenerateOtp();
            await _authRepository.SaveOtpAsync(new OtpDetailModel
            {
                UserId = user.UserId,
                UserType = user.UserType,
                OtpHash = _passwordHelper.HashPassword(rawOtp),
                OtpExpiry = DateTime.UtcNow.AddMinutes(5),
                OtpAttempts = 0
            });

            _emailJobService.QueueOtpEmail(toEmail: email, toName: email, otpCode: rawOtp);
            return Ok($"OTP has been sent to {email}.");
        }

        private async Task<ResponseModel> HandleRegister(string email, bool exists)
        {
            if (exists) return Fail("An account with this email already exists.");

            var rawOtp = GenerateOtp();
            var saved = await _authRepository.SaveRegistrationOtpAsync(
                email, _passwordHelper.HashPassword(rawOtp), DateTime.UtcNow.AddMinutes(5));
            if (saved.Status != 1) return saved;  

            _emailJobService.QueueOtpEmail(toEmail: email, toName: email, otpCode: rawOtp);
            return Ok($"OTP has been sent to {email}.");
        }

        private static ResponseModel Fail(string msg) =>
            new() { Status = 0, IsSuccess = 0, ResponseId = 0, ResponseMessage = msg };

        private static ResponseModel Ok(string msg) =>
            new() { Status = 1, IsSuccess = 1, ResponseId = 0, ResponseMessage = msg };

        private static string GenerateOtp() =>
            RandomNumberGenerator.GetInt32(0, 10_000).ToString("D4");
    }
}
