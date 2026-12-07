using MediatR;
using Medicare.Application.Models.Authentication;
using Medicare.Application.Interfaces.IAuthRepository;
using Medicare.Application.Features.Commands.Authentication;
using Medicare.Application.Models.CommonModels.ResponseModel;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class VerifyOtpCommandHandler : IRequestHandler<VerifyOtpCommand, ResponseModel>
    {
        private const int MaxAttempts = 3;
        private readonly IAuthRepository _authRepository;
        private readonly PasswordHelper _passwordHelper;
        public VerifyOtpCommandHandler(IAuthRepository authRepository, PasswordHelper passwordHelper)
        {
            _authRepository = authRepository;
            _passwordHelper = passwordHelper;
        }
        public async Task<ResponseModel> Handle(VerifyOtpCommand request, CancellationToken ct)
        {
            var email = request.model.Email?.Trim();
            var code = request.model.OtpCode;
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(code))
                return Fail("Email and OTP are required.");

            return request.model.Purpose == OtpPurpose.Register
                ? await VerifyRegister(email, code)
                : await VerifyLogin(email, code);
        }

        private async Task<ResponseModel> VerifyRegister(string email, string code)
        {
            // Counts the attempt atomically; returns Status 0 if missing, expired, locked or already verified
            var row = await _authRepository.ConsumeRegistrationOtpAttemptAsync(email, MaxAttempts);
            if (row.Status != 1 || row.Id == null)
                return Fail("OTP is invalid, expired or locked. Please request a new one.");

            if (!_passwordHelper.VerifyPassword(code, row.OtpHash))
                return Fail("Invalid OTP.");

            if (!await _authRepository.MarkRegistrationOtpVerifiedAsync(row.Id.Value))
                return Fail("OTP is invalid or expired. Please request a new one.");

            return Ok("Email verified. Please complete your registration.");
        }

        private async Task<ResponseModel> VerifyLogin(string email, string code)
        {
            var otpDetail = await _authRepository.GetOtpDetailAsync(email);

            if (otpDetail is null)
                return Fail("No OTP request found for this email.");

            if (otpDetail.Status != 1)
                return Fail(otpDetail.ResponseMessage ?? "OTP has expired. Please request a new one.");

            if (otpDetail.OtpAttempts >= MaxAttempts)
                return Fail("OTP locked. Please request a new one.");

            if (otpDetail.IsUsed == 1)
                return Fail("OTP is invalid or already used. Please request a new one.");

            if (!_passwordHelper.VerifyPassword(code, otpDetail.OtpHash)) 
            {
                await _authRepository.IncrementLoginOtpAttemptsAsync(email);
                return Fail("Invalid OTP.");
            }

            await _authRepository.ClearOtpAsync(email);
            await _authRepository.ResetFailedAttemptsAsync(email);
            return Ok("OTP Verified Successfully");
        }

        private static ResponseModel Fail(string msg) =>
            new() { Status = 0, IsSuccess = 0, ResponseId = 0, ResponseMessage = msg };
        private static ResponseModel Ok(string msg) =>
            new() { Status = 1, IsSuccess = 1, ResponseId = 0, ResponseMessage = msg };
    }
}
