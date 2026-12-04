using Dapper;
using Medicare.DAL.Persistence.Dapper;
using Medicare.Application.Interfaces.IErrorLog;
using Medicare.Application.Interfaces.IPrescriptionRefill;
using Medicare.Application.Models.CommonModels.ErrorLog;
using Medicare.Application.Models.Prescription;
using System.Text.Json;

namespace Medicare.DAL.Persistence.Repositories
{
    public class PrecriptionRefillRepository : IPrescriptionRefillRepository
    {
        private readonly IDapperContext _context;
        private readonly IErrorLogRepository _errorLog;

        public PrecriptionRefillRepository(IDapperContext context, IErrorLogRepository errorLog)
        {
            _context = context;
            _errorLog = errorLog;
        }

        public async Task<List<RefillMedicationModel>> GetRefillMedicationsAsync(RefillMedicationsRequestModel model)
        {
            string procName = "USP_GetPatientRefillMedications";
            var returnData = new List<RefillMedicationModel>();
            try
            {
                var param = new DynamicParameters();
                param.Add("HospitalId", model.HospitalId);
                param.Add("ProfileId", model.ProfileId);
                param.Add("IncludeInactive", model.IncludeInactive);

                returnData = await _context.QueryStoredProcListAsync<RefillMedicationModel>(procName, param);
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

        public async Task<RefillPatientProfileModel> GetRefillPatientProfileAsync(int profileId, int hospitalId)
        {
            string procName = "USP_GetRefillPatientProfile";
            RefillPatientProfileModel returnData = new RefillPatientProfileModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("HospitalId", hospitalId);
                param.Add("ProfileId", profileId);

                returnData = await _context.QuerySingleStoredProcAsync<RefillPatientProfileModel>(procName, param);

                if (returnData.IsSuccess == 1)
                {
                    returnData.Diagnoses = (returnData.DiagnosesText ?? "")
                        .Split(new[] { ',', ';', '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries)
                        .Select(x => x.Trim())
                        .Where(x => x.Length > 0)
                        .Distinct(StringComparer.OrdinalIgnoreCase)
                        .Take(6)
                        .ToList();

                    string When(string? d) =>
                        DateTime.TryParse(d, out var dt) ? $" ({dt:MMM d, yyyy})" : "";

                    var monitoring = new List<string>();
                    if (!string.IsNullOrWhiteSpace(returnData.BloodPressure))
                        monitoring.Add($"BP: {returnData.BloodPressure} mmHg{When(returnData.VitalsDate)}");
                    if (returnData.HeartRate.HasValue)
                        monitoring.Add($"Heart rate: {returnData.HeartRate:0.#} bpm{When(returnData.VitalsDate)}");
                    if (returnData.SpO2.HasValue)
                        monitoring.Add($"SpO2: {returnData.SpO2:0.#}%{When(returnData.VitalsDate)}");
                    if (returnData.Temperature.HasValue)
                        monitoring.Add($"Temperature: {returnData.Temperature:0.#} °C{When(returnData.VitalsDate)}");
                    returnData.Monitoring = monitoring;
                }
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

        public async Task<List<RefillPharmacyModel>> GetRefillPharmaciesAsync(int? profileId, int hospitalId)
        {
            string procName = "USP_GetRefillPharmacies";
            List<RefillPharmacyModel> returnData = new List<RefillPharmacyModel>();
            try
            {
                var param = new DynamicParameters();
                param.Add("HospitalId", hospitalId);
                param.Add("ProfileId", profileId);

                returnData = await _context.QueryStoredProcListAsync<RefillPharmacyModel>(procName, param);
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

        public async Task<SaveRefillRequestResponseModel> SaveRefillRequestAsync(SaveRefillRequestModel model)
        {
            string procName = "USP_SaveRefillRequest";
            SaveRefillRequestResponseModel returnData = new SaveRefillRequestResponseModel();
            try
            {
                var param = new DynamicParameters();
                param.Add("HospitalId", model.HospitalId);
                param.Add("CreatedBy", model.CreatedBy);
                param.Add("RequestJson", JsonSerializer.Serialize(model));  

                returnData = await _context.QuerySingleStoredProcAsync<SaveRefillRequestResponseModel>(procName, param);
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
