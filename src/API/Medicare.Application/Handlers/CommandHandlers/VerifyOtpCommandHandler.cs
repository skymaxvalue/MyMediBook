using MediatR;
using Medicare.Application.Models.Authentication;
using Medicare.Application.Interfaces.IAppointment;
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
        private readonly IAppointmentRepository _appointmentRepository;
        public VerifyOtpCommandHandler(
            IAuthRepository authRepository,
            PasswordHelper passwordHelper,
            IAppointmentRepository appointmentRepository)
        {
            _authRepository = authRepository;
            _passwordHelper = passwordHelper;
            _appointmentRepository = appointmentRepository;
        }
        public async Task<ResponseModel> Handle(VerifyOtpCommand request, CancellationToken ct)
        {
            var email = request.model.Email?.Trim();
            var code = request.model.OtpCode;

            var policy = OtpPurposePolicy.For(request.model.Purpose);
            if (policy is null)
                return Fail("Unsupported OTP purpose.");

            // Booking OTP: checked against the profile's account holder email, looked up here
            if (policy.Purpose == OtpPurpose.Appointment && request.model.ReferenceId is > 0)
            {
                if (string.IsNullOrWhiteSpace(code))
                    return Fail("OTP is required.");
                return await VerifyAppointmentOtp(code, policy, request.model.ReferenceId.Value);
            }

            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(code))
                return Fail("Email and OTP are required.");

            return policy.UsesAccountOtp
                ? await VerifyLogin(email, code)
                : await VerifyEmailOtp(email, code, policy);
        }
        
        /// <summary>
        /// Booking OTP: ReferenceId is the patient profile. The code is checked against its account holder's
        /// email; CreateAppointmentByReceptionist then uses up this verification when it books.
        /// </summary>
        private async Task<ResponseModel> VerifyAppointmentOtp(string code, OtpPurposePolicy policy, int profileId)
        {
            var email = (await _appointmentRepository.GetProfileAccountEmailAsync(profileId))?.Trim();
            if (string.IsNullOrWhiteSpace(email))
                return Fail("The patient's account has no email address.");

            return await VerifyEmailOtp(email, code, policy);
        }

        private async Task<ResponseModel> VerifyEmailOtp(string email, string code, OtpPurposePolicy policy)
        {
            // Counts the attempt atomically; returns Status 0 if missing, expired, locked or already verified
            var row = await _authRepository.ConsumeRegistrationOtpAttemptAsync(email, MaxAttempts, policy.Purpose);
            if (row.Status != 1 || row.Id == null)
                return Fail("OTP is invalid, expired or locked. Please request a new one.");

            if (!_passwordHelper.VerifyPassword(code, row.OtpHash))
                return Fail("Invalid OTP.");

            if (!await _authRepository.MarkRegistrationOtpVerifiedAsync(row.Id.Value))
                return Fail("OTP is invalid or expired. Please request a new one.");

            return Ok(policy.VerifiedMessage);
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
        private static ResponseModel Ok(string msg, int responseId = 0) =>
            new() { Status = 1, IsSuccess = 1, ResponseId = responseId, ResponseMessage = msg };
    }
}
