using Dapper;
using Medicare.Application.Interfaces.IErrorLog;
using Medicare.Application.Interfaces.IPatient;
using Medicare.Application.Models.Appointment;
using Medicare.Application.Models.CommonModels.ErrorLog;
using Medicare.Application.Models.CommonModels.ResponseModel;
using Medicare.Application.Models.Hospital;
using Medicare.Application.Models.Patient;
using Medicare.DAL.Persistence.Dapper;
using System.Data;
namespace Medicare.DAL.Persistence.Repositories
{
    public class PatientRepository : IPatientRepository
    {
        private readonly IDapperContext _context;
        private readonly IErrorLogRepository _errorLog;
        public PatientRepository(IDapperContext context, IErrorLogRepository errorLog)
        {
            _context = context;
            _errorLog = errorLog;
        }
        public async Task<ResponseModel> UpdatePatientDetails(UpdatePatientRequestModel model)
        {
            string procName = "USP_UpdatePatientAccount";
            ResponseModel returnData = new ResponseModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("PatientId", model.PatientId);
                param.Add("FirstName", model.FirstName);
                param.Add("MiddleName", model.MiddleName);
                param.Add("LastName", model.LastName);
                param.Add("DateOfBirth", model.DateOfBirth);
                param.Add("PhoneCountryCode", model.PhoneCountryCode);
                param.Add("PhoneNumber", model.PhoneNumber);
                param.Add("Email", model.Email);
                param.Add("Gender", model.Gender);
                param.Add("AddressLine1", model.AddressLine1);
                param.Add("AddressLine2", model.AddressLine2);
                param.Add("CityId", model.CityId);
                param.Add("ZipCode", model.ZipCode);
                param.Add("StateId", model.StateId);
                param.Add("CountryId", model.CountryId);
                param.Add("IsActive", model.IsActive);
                param.Add("UpdatedBy", model.UpdatedBy);
                returnData = await _context.QuerySingleStoredProcAsync<ResponseModel>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }

            return returnData;
        }
        public async Task<PatientMasterModel> GetPatientByContact(string contactNo)
        {
            string procName = "USP_GetPatientByContactNo";
            PatientMasterModel returnData = new PatientMasterModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("PhoneNumber", contactNo);
                returnData = await _context.QuerySingleStoredProcAsync<PatientMasterModel>(procName, param);

            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }

            return returnData;
        }
        public async Task<PatientDetailModel> GetPatientById(int patientId)
        {
            string procName = "USP_GetPatientAccountById";
            PatientDetailModel returnData = new PatientDetailModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("PatientId", patientId);
                returnData = await _context.QuerySingleStoredProcAsync<PatientDetailModel>(procName, param);

            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }

            return returnData;
        }
        public async Task<PatientDetailModel> GetPatientInfoByUsername(string Username)
        {
            string procName = "USP_GetPatientAccountByUsername";
            PatientDetailModel returnData = new PatientDetailModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("Username", Username);

                returnData = await _context.QuerySingleStoredProcAsync<PatientDetailModel>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }

            return returnData;
        }
        public async Task<List<PatientProfileModel>> GetPatientProfileListByIdAsync(int enrollmentId)
        {
            string procName = "USP_GetPatientProfileListByEnrollment";
            List<PatientProfileModel> returnData = new List<PatientProfileModel>();
            try
            {
                var param = new DynamicParameters();
                param.Add("EnrollmentId", enrollmentId);

                returnData = await _context.QueryStoredProcListAsync<PatientProfileModel>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }
        public async Task<PatientProfileModel> GetPatientProfileByProfileIdAsync(int profileId)
        {
            string procName = "USP_GetPatientProfileByProfileId";
            PatientProfileModel returnData = new PatientProfileModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("ProfileId", profileId);

                returnData = await _context.QueryMultipleAsync(procName, param, async multi =>
                {
                    var profile = (await multi.ReadFirstOrDefaultAsync<PatientProfileModel>());
                    profile.InsuranceData = (await multi.ReadAsync<InsuranceData>()).ToList();
                    profile.PaymentData = (await multi.ReadAsync<PaymentData>()).ToList();

                    return profile;
                });
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }
        public async Task<List<SearchPatientResponseModel>> SearchPatientInAppointmentsAsync(SearchPatientProfileRequestModel model)
        {
            string procName = "USP_SearchPatientInAppointments";
            List<SearchPatientResponseModel> returnData = new List<SearchPatientResponseModel>();
            try
            {
                var param = new DynamicParameters();
                param.Add("AssociateId", model.AssociateId);
                param.Add("Name", model.Name);
                param.Add("DOB", model.DOB);
                param.Add("MobileNo", model.MobileNo);
                param.Add("FromDate", model.FromDate?.Date);
                param.Add("ToDate", model.ToDate?.Date);

                returnData = await _context.QueryStoredProcListAsync<SearchPatientResponseModel>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }
        public async Task<List<PatientAccountSearchResult>> SearchPatientAccountAsync(SearchPatientAccountRequestModel model)
        {
            string procName = "USP_SearchPatientAccount";
            List<PatientAccountSearchResult> returnData = new List<PatientAccountSearchResult>();
            try
            {
                var param = new DynamicParameters();
                param.Add("AssociateId", model.AssociateId);
                param.Add("Name", model.Name);
                param.Add("DateOfBirth", model.DOB);
                param.Add("MobileNo", model.MobileNo);

                returnData = await _context.QueryStoredProcListAsync<PatientAccountSearchResult>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }

        public async Task<List<PatientListResponseModel>> GetPatientListByReceptionsistIdAsync(int receptionistId)
        {
            string procName = "USP_GetPatientListByReceptionistId";
            List<PatientListResponseModel> returnData = new List<PatientListResponseModel>();

            try
            {
                var param = new DynamicParameters();
                param.Add("ReceptionistId", receptionistId);

                returnData = (await _context.QueryStoredProcListAsync<PatientListResponseModel>(procName,param));
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }

            return returnData;
        }

        public async Task<List<PatientEnrollmentModel>> GetEnrollmentsAsync(Guid userId)
        {
            string procName = "USP_GetPatientEnrollments";
            List<PatientEnrollmentModel> returnData = new List<PatientEnrollmentModel>();
            try
            {
                var param = new DynamicParameters();
                param.Add("UserId", userId);

                returnData = await _context.QueryStoredProcListAsync<PatientEnrollmentModel>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }

        public async Task<EnrollPatientResponse> EnrollPatientInHospital(int hospitalId, string userId)
        {
            string procName = "USP_EnrollPatientInHospital";
            EnrollPatientResponse returnData = new EnrollPatientResponse();
            try
            {
                var param = new DynamicParameters();
                param.Add("UserId", userId);
                param.Add("HospitalId", hospitalId);

                returnData = await _context.QuerySingleStoredProcAsync<EnrollPatientResponse>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }

        public async Task<SwitchHospitalResponse> SwitchHospitalAsync(int hospitalId, string userId)
        {
            string procName = "USP_SwitchActiveHospital";
            SwitchHospitalResponse returnData = new SwitchHospitalResponse();
            try
            {
                var param = new DynamicParameters();
                param.Add("UserId", userId);
                param.Add("HospitalId", hospitalId);

                returnData = await _context.QuerySingleStoredProcAsync<SwitchHospitalResponse>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }

        public async Task<List<SearchPatientResponseModel>> SearchPatientProfilesAsync(SearchPatientProfileRequestModel model)
        {
            string procName = "USP_SearchPatientProfiles";
            List<SearchPatientResponseModel> returnData = new List<SearchPatientResponseModel>();
            try
            {
                var param = new DynamicParameters();
                param.Add("AssociateId", model.AssociateId);
                param.Add("MobileNo", model.MobileNo);
                param.Add("Name", model.Name);
                param.Add("DOB", model.DOB?.Date);

                returnData = await _context.QueryStoredProcListAsync<SearchPatientResponseModel>(procName, param);
            }
            catch (Exception ex)
            {
                await _errorLog.InsertErrorLog(new ErrorLogModel()
                {
                    IsDBError = false,
                    Error_Message = ex.Message,
                    Error_Procedure = procName,
                    Error_Trace = ex.StackTrace
                });
            }
            return returnData;
        }
    }
}
