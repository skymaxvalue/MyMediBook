using Dapper;
using System.Text.Json;
using Medicare.DAL.Persistence.Dapper;
using Medicare.Application.Interfaces.IErrorLog;
using Medicare.Application.Models.FollowUpVisit;
using Medicare.Application.Interfaces.IFollowUpVisit;
using Medicare.Application.Models.CommonModels.ErrorLog;

namespace Medicare.DAL.Persistence.Repositories
{
    public class FollowUpVisitRepository : IFollowUpVisitRepository
    {
        private readonly IDapperContext _context;
        private readonly IErrorLogRepository _errorLog;

        public FollowUpVisitRepository(IDapperContext context, IErrorLogRepository errorLog)
        {
            _context = context;
            _errorLog = errorLog;
        }

        public async Task<CreateFollowUpVisitResponseModel> CreateFollowUpVisitAsync(CreateFollowUpVisitRequestModel model)
        {
            string procName = "USP_CreateFollowUpVisit";
            var returnData = new CreateFollowUpVisitResponseModel
            {
                IsSuccess = 0,
                Status = 0,
                ResponseMessage = "Unable To Save Follow-Up Visit"
            };
            try
            {
                var param = new DynamicParameters();
                param.Add("HospitalId", model.HospitalId);
                param.Add("CreatedBy", model.CreatedBy);
                param.Add("PatientId", model.PatientId);
                param.Add("ProfileId", model.ProfileId);
                param.Add("RequestJson", JsonSerializer.Serialize(model));

                returnData = await _context.QuerySingleStoredProcAsync<CreateFollowUpVisitResponseModel>(procName, param);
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

        public async Task<PreviousFollowUpVisitModel> GetPreviousVisitAsync(int profileId, int hospitalId)
        {
            string procName = "USP_GetPreviousFollowUpVisit";
            var returnData = new PreviousFollowUpVisitModel
            {
                IsSuccess = 0,
                Status = 0,
                ResponseMessage = "Unable To Fetch Previous Visit"
            };
            try
            {
                var param = new DynamicParameters();
                param.Add("HospitalId", hospitalId);
                param.Add("ProfileId", profileId);

                returnData = await _context.QuerySingleStoredProcAsync<PreviousFollowUpVisitModel>(procName, param);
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
