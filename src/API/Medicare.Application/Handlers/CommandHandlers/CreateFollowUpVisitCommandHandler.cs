using MediatR;
using Medicare.Application.Models.FollowUpVisit;
using Medicare.Application.Interfaces.IFollowUpVisit;
using Medicare.Application.Features.Commands.FollowUpVisit;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class CreateFollowUpVisitCommandHandler : IRequestHandler<CreateFollowUpVisitCommand, CreateFollowUpVisitResponseModel>
    {
        private static readonly string[] Improvements = { "Much Better", "Somewhat Better", "No Change", "Somewhat Worse", "Much Worse" };
        private static readonly string[] MedStatuses = { "Continuing", "New", "Dose changed", "Stopped" };
        private static readonly string[] Intervals = { "w1", "w2", "m1", "m3", "m6", "m12", "asneeded" };

        private readonly IFollowUpVisitRepository _repository;

        public CreateFollowUpVisitCommandHandler(IFollowUpVisitRepository repository)
        {
            _repository = repository;
        }

        public async Task<CreateFollowUpVisitResponseModel> Handle(CreateFollowUpVisitCommand request, CancellationToken cancellationToken)
        {
            var error = Validate(request.model);
            if (error != null)
                return new CreateFollowUpVisitResponseModel { IsSuccess = 0, Status = 0, ResponseMessage = error };

            return await _repository.CreateFollowUpVisitAsync(request.model);
        }

        private static string? Validate(CreateFollowUpVisitRequestModel m)
        {
            if (m.PatientId <= 0 || m.ProfileId <= 0)
                return "Patient Is Required";
            if (m.VisitDate is null)
                return "Visit Date Is Required";
            // One day of slack for time-zone differences between the desk and the server
            if (m.VisitDate.Value.Date > DateTime.Today.AddDays(1))
                return "Visit Date Cannot Be In The Future";

            if (string.IsNullOrWhiteSpace(m.Condition) || m.Condition.Length > 1000)
                return "Current Condition Is Required (Max 1000 Characters)";
            if (!Improvements.Contains(m.Improvement))
                return "Symptom Improvement Is Required";

            if (m.NoMedications && m.Medications.Count > 0)
                return "Medications Must Be Empty When No Current Medications Is Selected";
            if (!m.NoMedications && m.Medications.Count == 0)
                return "Add A Medication, Or Confirm The Patient Takes None";
            foreach (var med in m.Medications)
            {
                if (string.IsNullOrWhiteSpace(med.Name) || string.IsNullOrWhiteSpace(med.Dose) || string.IsNullOrWhiteSpace(med.Frequency))
                    return "Each Medication Needs A Name, Dose And Frequency";
                if (!MedStatuses.Contains(med.Status))
                    return "Invalid Medication Status";
            }

            var v = m.Vitals;
            if (v.BpSystolic is < 40 or > 300) return "Systolic Blood Pressure Is Out Of Range";
            if (v.BpDiastolic is < 20 or > 200) return "Diastolic Blood Pressure Is Out Of Range";
            if (v.BpSystolic is not null && v.BpDiastolic is not null && v.BpDiastolic >= v.BpSystolic)
                return "Diastolic Pressure Must Be Lower Than Systolic";
            if (v.HeartRate is < 20 or > 250) return "Heart Rate Is Out Of Range";
            if (v.TemperatureUnit is not null and not ("F" or "C")) return "Invalid Temperature Unit";
            if (v.Temperature is not null)
            {
                bool celsius = v.TemperatureUnit == "C";
                if (celsius ? v.Temperature is < 27 or > 46 : v.Temperature is < 80 or > 115)
                    return "Temperature Is Out Of Range";
            }
            if (v.RespiratoryRate is < 4 or > 80) return "Respiratory Rate Is Out Of Range";
            if (v.SpO2 is < 50 or > 100) return "SpO2 Is Out Of Range";
            if (v.HeightCm is < 30 or > 250) return "Height Is Out Of Range";
            if (v.WeightKg is < 1 or > 500) return "Weight Is Out Of Range";

            var n = m.NextVisit;
            if (!string.IsNullOrEmpty(n.Interval) && !Intervals.Contains(n.Interval))
                return "Invalid Follow-Up Interval";
            if (n.Interval != "asneeded" && n.Date is null)
                return "Next Visit Date Is Required";
            if (n.Date is not null && m.VisitDate is not null && n.Date.Value.Date <= m.VisitDate.Value.Date)
                return "Next Visit Date Must Be After The Visit Date";
            if (string.IsNullOrWhiteSpace(n.Reason))
                return "Reason For Next Visit Is Required";

            if (!m.ConsentAccurate || !m.ConsentSubmit)
                return "Both Confirmations Must Be Accepted";

            return null;
        }
    }
}
