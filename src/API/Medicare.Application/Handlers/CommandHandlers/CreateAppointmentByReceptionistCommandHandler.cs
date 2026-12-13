using MediatR;
using Medicare.Application.Features.Commands.Appointment;
using Medicare.Application.Interfaces.IAppointment;
using Medicare.Application.Interfaces.IAuthRepository;
using Medicare.Application.Models.Appointment;
using Medicare.Application.Models.Authentication;
using Medicare.Application.Models.CommonModels.ResponseModel;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class CreateAppointmentByReceptionistCommandHandler
        : IRequestHandler<CreateAppointmentByReceptionistCommand, ResponseModel>
    {
        private readonly IAppointmentRepository _appointmentRepository;
        private readonly IAuthRepository _authRepository;

        public CreateAppointmentByReceptionistCommandHandler(
            IAppointmentRepository appointmentRepository,
            IAuthRepository authRepository)
        {
            _appointmentRepository = appointmentRepository;
            _authRepository = authRepository;
        }

        public async Task<ResponseModel> Handle(CreateAppointmentByReceptionistCommand request, CancellationToken cancellationToken)
        {
            var model = request.model;

            if (model.HospitalId <= 0)
                return Fail("No active hospital is selected for this account.");
            if (model.UserId == Guid.Empty)
                return Fail("Your session is missing the user id. Please sign in again.");
            if (model.PatientId <= 0 || model.ProfileId <= 0)
                return Fail("Please select a patient profile.");
            if (model.SlotId <= 0)
                return Fail("Please select a doctor and a time slot.");

            var slot = await _appointmentRepository.GetSlotDoctorAsync(model.SlotId);
            if (slot is null)
                return Fail("The selected time slot does not exist.");
            if (slot.HospitalId != model.HospitalId)
                return Fail("The selected doctor does not belong to your hospital.");

            var profile = await _appointmentRepository.GetHospitalPatientProfileAsync(
                model.PatientId, model.ProfileId, model.HospitalId);
            if (profile is null)
                return Fail("This patient profile is not enrolled in your hospital.");

            var otpMethod = (model.OtpMethod ?? "").Trim().ToLowerInvariant();
            if (otpMethod == "email")
            {
                // The account holder's email must have been verified (Auth/RequestOtp + Auth/VerifyOtp,
                // purpose Appointment, ReferenceId = profile id); booking uses that verification up
                if (string.IsNullOrWhiteSpace(profile.AccountEmail))
                    return Fail("The patient's account has no email address. Choose None for OTP verification.");

                var policy = OtpPurposePolicy.Appointment;
                var verified = await _authRepository.ConsumeVerifiedRegistrationAsync(
                    profile.AccountEmail.Trim(), policy.ConsumeWithinMinutes, policy.Purpose);
                if (!verified)
                    return Fail("The OTP has not been verified or has expired. Please verify the OTP again.");
            }
            else if (otpMethod != "none")
            {
                return Fail("Mobile OTP is not available yet. Please choose Email Address or None.");
            }

            var appointment = new AppointmentMasterModel
            {
                PatientId = model.PatientId,
                ProfileId = model.ProfileId,
                // 1 = the profile already exists, so CreateAppointmentAsync must not create a new one
                RelationTypeId = 1,
                AssociateId = slot.AssociateId,
                SlotId = model.SlotId,
                VisitPurposeId = model.VisitPurposeId,
                VisitTypeId = model.VisitTypeId,
                OtpMethod = otpMethod,
                // Email: the OTP was verified above; "none" needs no OTP
                OtpStatus = otpMethod == "email" ? "Verified" : "NotRequired",
                Insurance = model.Insurance,
                // Only the data for the chosen option is sent; the repository passes NULLs for the other
                InsuranceData = (model.Insurance ? Clean(model.InsuranceData) : null)!,
                PaymentData = (model.Insurance ? null : Clean(model.PaymentData))!,
                CreatedBy = model.UserId.ToString(),
                AssociateRole = "Receptionist",
            };

            return await _appointmentRepository.CreateAppointmentAsync(appointment);
        }

        private static InsuranceData? Clean(InsuranceData? data) => data is null ? null : new InsuranceData
        {
            Provider = Trim(data.Provider),
            Policy = Trim(data.Policy),
            GroupId = Trim(data.GroupId),
            HolderName = Trim(data.HolderName),
            Address = Trim(data.Address),
        };

        private static PaymentData? Clean(PaymentData? data) => data is null ? null : new PaymentData
        {
            PaymentType = Trim(data.PaymentType),
            CardHolder = Trim(data.CardHolder),
            CardNumber = Trim(data.CardNumber)?.Replace(" ", ""),
            Expiry = Trim(data.Expiry),
        };

        // Empty strings become NULL so the procedure's "required" checks still apply
        private static string? Trim(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

        private static ResponseModel Fail(string message) =>
            new() { Status = 0, IsSuccess = 0, ResponseId = 0, ResponseMessage = message };
    }
}
