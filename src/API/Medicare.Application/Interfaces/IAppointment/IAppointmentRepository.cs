using Medicare.Application.Models.Appointment;
using Medicare.Application.Models.Claim;
using Medicare.Application.Models.CommonModels.Request;
using Medicare.Application.Models.CommonModels.ResponseModel;
using Medicare.Application.Models.Patient;

namespace Medicare.Application.Interfaces.IAppointment
{
    public interface IAppointmentRepository
    {
        Task<List<PatientAppointmentModel>> GetMyAppointmentListByPatientIdAsync(int patientId, int hospitalId);
        Task<List<PatientProfileModel>> GetMyAppointmentListByAssociateIdAsync(DataRequestModel model);
        Task<List<AvailableAppointmentModel>> GetAvailableAppointmentsAsync(int associateId);
        Task<SlotDoctorModel?> GetSlotDoctorAsync(int slotId);
        Task<HospitalPatientProfileModel?> GetHospitalPatientProfileAsync(int patientId, int profileId, int hospitalId);
        Task<AppointmentOtpTargetModel?> GetAppointmentOtpTargetAsync(int appointmentId);
        /// <summary>The account holder's email for a profile; the booking OTP goes there.</summary>
        Task<string?> GetProfileAccountEmailAsync(int profileId);
        Task<List<AppointmentDetailModel>> GetFrontOfficeAppointmentsList(DataRequestFilterModel model);
        Task<List<AppointmentDetailModelDto>> GetFrontOfficeCheckInAppointmentsList(DataRequestModel model);
        Task<List<AppointmentDetailModelDto>> GetDoctorAppointmentQueueList(DataRequestModel model);
        Task<AppointmentDetailModelDto> GetAppointmentById(int appointmentId);
        Task<ResponseModel> CreateAppointmentAsync(AppointmentMasterModel model);
        Task<ResponseModel> UpdateAppointmentScheduleAsync(UpdateAppointmentScheduleRequestModel model);
        Task<ResponseModel> CancelAppointmentByIdAsync(CancelAppointmentScheduleRequestModel model);
        Task<ResponseModel> ConfirmAppointmentStatusAsync(int appointmentId);
        Task<ClaimAuditResponse> GetClaimAuditAsync(int claimId);
        Task<ResponseModel> UpdateConsultationStatusAsync(UpdateConsultationStatusRequestModel model);
        Task<CollectCopayResponse> CollectCopayAsync(CollectCopayRequest model);
        Task<AppointmentDetailModelDto> UpdateAppointmentCheckedInStatusAsync(UpdateCheckedInStatusRequestModel model);
    }
}
