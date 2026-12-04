using MediatR;
using System.Text.RegularExpressions;
using Medicare.Application.Models.Prescription;
using Medicare.Application.Interfaces.IPrescriptionRefill;
using Medicare.Application.Features.Commands.PrescriptionRefill;

namespace Medicare.Application.Handlers.CommandHandlers
{
    public class SaveRefillRequestCommandHandler : IRequestHandler<SaveRefillRequestCommand, SaveRefillRequestResponseModel>
    {
        private static readonly string[] Reasons =
        {
            "Refill remaining medication", "No refills remaining",
            "Medication lost / damaged", "Pharmacy change", "Other"
        };
        private const string PngPrefix = "data:image/png;base64,";
        private const int MaxSignatureChars = 750_000;

        private readonly IPrescriptionRefillRepository _repository;
        public SaveRefillRequestCommandHandler(IPrescriptionRefillRepository repository)
        {
            _repository = repository;
        }

        public async Task<SaveRefillRequestResponseModel> Handle(SaveRefillRequestCommand request, CancellationToken ct)
        {
            var m = request.model;
            Trim(m);

            var error = Validate(m);
            if (error != null)
                return new SaveRefillRequestResponseModel
                { IsSuccess = 0, Status = 0, ResponseMessage = error };

            return await _repository.SaveRefillRequestAsync(m);
        }

        private static void Trim(SaveRefillRequestModel m)
        {
            m.Reason = (m.Reason ?? "").Trim();
            m.Notes = m.Notes?.Trim();
            m.PhysicianPhone = m.PhysicianPhone?.Trim();
            m.Contact.Phone = m.Contact.Phone?.Trim();
            m.Contact.Email = m.Contact.Email?.Trim();
            m.Contact.Address1 = m.Contact.Address1?.Trim();
            m.Contact.Address2 = m.Contact.Address2?.Trim();
            m.Contact.City = m.Contact.City?.Trim();
            m.Contact.State = m.Contact.State?.Trim();
            m.Contact.Postal = m.Contact.Postal?.Trim();
            m.Pharmacy.Name = m.Pharmacy.Name?.Trim();
            m.Pharmacy.Phone = m.Pharmacy.Phone?.Trim();
            m.Pharmacy.Address = m.Pharmacy.Address?.Trim();
        }

        private static string? Validate(SaveRefillRequestModel m)
        {
            if (m.ProfileId <= 0) return "Patient Is Required";
            if (m.PhysicianId <= 0) return "Prescribing Physician Is Required";

            if (m.Medications == null || m.Medications.Count == 0) return "Select At Least One Medication";
            if (m.Medications.Count > 20) return "Too Many Medications Selected";
            if (m.Medications.Any(x => x.ItemId <= 0)) return "Invalid Medication";
            if (m.Medications.Select(x => x.ItemId).Distinct().Count() != m.Medications.Count)
                return "Duplicate Medication Selected";

            if (!Reasons.Contains(m.Reason)) return "Select A Valid Reason For The Refill";
            if (m.Reason == "Other" && string.IsNullOrWhiteSpace(m.Notes))
                return "Please Describe The Reason In Additional Information";
            if (m.Notes?.Length > 500) return "Additional Information Cannot Exceed 500 Characters";

            var phoneDigits = new string((m.Contact.Phone ?? "").Where(char.IsDigit).ToArray());
            if (string.IsNullOrEmpty(m.Contact.Phone) || phoneDigits.Length < 7 || phoneDigits.Length > 15
                || m.Contact.Phone.Length > 20)
                return "Enter A Valid Phone Number";

            if (!string.IsNullOrEmpty(m.Contact.Email) &&
                (m.Contact.Email.Length > 200 || !Regex.IsMatch(m.Contact.Email, @"^[^\s@]+@[^\s@]+\.[^\s@]+$")))
                return "Enter A Valid Email Address";

            if (string.IsNullOrEmpty(m.Contact.Address1) || m.Contact.Address1.Length > 200) return "Address Line 1 Is Required";
            if (m.Contact.Address2?.Length > 200) return "Address Line 2 Is Too Long";
            if (string.IsNullOrEmpty(m.Contact.City) || m.Contact.City.Length > 100) return "City Is Required";
            if (m.Contact.State?.Length > 100) return "State Is Too Long";
            if (!string.IsNullOrEmpty(m.Contact.Postal) && !Regex.IsMatch(m.Contact.Postal, @"^[A-Za-z0-9\- ]{3,10}$"))
                return "Enter A Valid Postal / Zip Code";

            if (m.PhysicianPhone?.Length > 30) return "Physician Phone Number Is Too Long";

            if (m.Pharmacy.PharmacyId is null or <= 0)
            {
                if (string.IsNullOrEmpty(m.Pharmacy.Name) || m.Pharmacy.Name.Length > 200)
                    return "Pharmacy Name Is Required";
                if (string.IsNullOrEmpty(m.Pharmacy.Phone) && string.IsNullOrEmpty(m.Pharmacy.Address))
                    return "Enter The Pharmacy Phone Number Or Address";
                if (m.Pharmacy.Phone?.Length > 30 || m.Pharmacy.Address?.Length > 500)
                    return "Pharmacy Details Are Too Long";
            }

            if (string.IsNullOrEmpty(m.Signature)) return "Physician Signature Is Required";
            if (!m.Signature.StartsWith(PngPrefix, StringComparison.Ordinal)) return "Invalid Signature Format";
            if (m.Signature.Length > MaxSignatureChars) return "Signature Image Is Too Large";

            if (m.SignedOn is null) return "Date Signed Is Required";
            if (m.SignedOn.Value.Date > DateTime.Today) return "Date Signed Cannot Be In The Future";

            return null;
        }
    }
}
