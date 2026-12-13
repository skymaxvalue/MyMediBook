using MediatR;
using Medicare.Application.Features.Commands.Authentication;
using Medicare.Application.Interfaces.IAppointment;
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
        private readonly IAppointmentRepository _appointmentRepository;
        public RequestOtpCommandHandler(
            IAuthRepository authRepository,
            IEmailJobService emailJobService,
            IUserRepository userRepository,
            PasswordHelper passwordHelper,
            IAppointmentRepository appointmentRepository)
        {
            _authRepository = authRepository;
            _emailJobService = emailJobService;
            _userRepository = userRepository;
            _passwordHelper = passwordHelper;
            _appointmentRepository = appointmentRepository;
        }
        public async Task<ResponseModel> Handle(RequestOtpCommand request, CancellationToken ct)
        {
            var model = request.model;
            var policy = OtpPurposePolicy.For(model.Purpose);
            if (policy is null)
                return Fail("Unsupported OTP purpose.");
            if (policy.RequiresSignedInCaller && !request.CallerSignedIn)
                return Fail("Please sign in to request this OTP.");

            // Booking OTP: the code goes to the account holder of the appointment, never to an address from the request
            // Booking OTP: ReferenceId is the patient profile; the code goes to its account holder's email,
            // never to an address from the request
            if (policy.Purpose == OtpPurpose.Appointment && model.ReferenceId is > 0)
            {
                var accountEmail = (await _appointmentRepository.GetProfileAccountEmailAsync(model.ReferenceId.Value))?.Trim();
                if (string.IsNullOrWhiteSpace(accountEmail))
                    return Fail("The patient's account has no email address.");
                return await HandleEmailOtp(accountEmail, policy.Purpose);
            }

            var email = model.Email?.Trim();
            if (string.IsNullOrWhiteSpace(email))
                return Fail("Email is required.");

            UserDetailModel? user = null;
            var exists = false;
            if (policy.AccountRule != OtpAccountRule.Any)
            {
                user = await _userRepository.GetUserByEmailAsync(email);
                exists = user != null && user.Status == 1;
            }

            if (policy.AccountRule == OtpAccountRule.MustExist && !exists)
                return Fail("Invalid Email Address.");
            if (policy.AccountRule == OtpAccountRule.MustNotExist && exists)
                return Fail("An account with this email already exists.");

            return policy.UsesAccountOtp
                ? await HandleLogin(email, user!)
                : await HandleEmailOtp(email, policy.Purpose);
        }

        // Code stored on the user's account (login style)
        private async Task<ResponseModel> HandleLogin(string email, UserDetailModel user)
        {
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

        // Code stored per email and purpose (sign-up, appointment and any future email verification)
        private async Task<ResponseModel> HandleEmailOtp(string email, OtpPurpose purpose)
        {
            var rawOtp = GenerateOtp();
            var saved = await _authRepository.SaveRegistrationOtpAsync(
                email, _passwordHelper.HashPassword(rawOtp), DateTime.UtcNow.AddMinutes(5), purpose);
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
