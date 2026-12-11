using Medicare.Application.Interfaces.IErrorHandling;
using Medicare.Application.Models.Appointment;
using System.Text.Json.Serialization;

namespace Medicare.Application.Models.Patient
{
    public class PatientMasterModel : IErrorHandling
    {
        public int ProfileId { get; set; }
        public string FirstName { get; set; }
        public string? MiddleName { get; set; }
        public string LastName { get; set; }
        public DateTime DateOfBirth { get; set; }
        public string PhoneCountryCode { get; set; }
        public string PhoneNumber { get; set; }
        public string Email { get; set; }
        public string? Gender { get; set; }
        public string AddressLine1 { get; set; }
        public string AddressLine2 { get; set; }
        public int CityId { get; set; }
        public string ZipCode { get; set; }
        public int? StateId { get; set; }
        public int CountryId { get; set; }
        public string Username { get; set; }
        [JsonIgnore]
        public string PasswordHash { get; set; }
        public int SecurityQuestionId { get; set; }
        [JsonIgnore]
        public string SecurityAnswerHash { get; set; }
        public bool IsActive { get; set; }
        public string? CreatedBy { get; set; }
        public DateTime? CreatedDate { get; set; }
        public string? UpdatedBy { get; set; }
        public DateTime? UpdatedDate { get; set; }
        public int IsSuccess { get; set; }
        public int Status { get; set; }
        public string ResponseMessage { get; set; }
    }

    public class CreatePatientRequestModel
    {
        public string FirstName { get; set; }
        public string? MiddleName { get; set; }
        public string LastName { get; set; }
        public DateTime DateOfBirth { get; set; }
        public string PhoneCountryCode { get; set; }
        public string PhoneNumber { get; set; }
        public string Email { get; set; }
        public string? Gender { get; set; }
        public string AddressLine1 { get; set; }
        public string? AddressLine2 { get; set; }
        public int CityId { get; set; }
        public string ZipCode { get; set; }
        public int? StateId { get; set; }
        public int CountryId { get; set; }
        public string Username { get; set; }
        public string Password { get; set; }
        public string SecurityAnswer { get; set; }
        public int SecurityQuestionId { get; set; }
        public bool IsActive { get; set; }
        public string? CreatedBy { get; set; }
        public DateTime? CreatedDate { get; set; }
        public string? UpdatedBy { get; set; }
        public DateTime? UpdatedDate { get; set; }
    }

    public class UpdatePatientRequestModel
    {
        [JsonIgnore]
        public int PatientId { get; set; }
        public string FirstName { get; set; }
        public string? MiddleName { get; set; }
        public string LastName { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string PhoneCountryCode { get; set; }
        public string PhoneNumber { get; set; }
        public string Email { get; set; }
        public string? Gender { get; set; }
        public string AddressLine1 { get; set; }
        public string? AddressLine2 { get; set; }
        public int? CityId { get; set; }
        public string ZipCode { get; set; }
        public int? StateId { get; set; }
        public int? CountryId { get; set; }
        public bool IsActive { get; set; }
        public string? UpdatedBy { get; set; }
        public DateTime? UpdatedDate { get; set; }
    }

    public class CreateFrontOfficePatientRequestModel
    {
        [JsonIgnore]
        public int AssociateId { get; set; }
        public int? RelationTypeId { get; set; }
        public int? ResponsiblePatientId { get; set; }
        public string FirstName { get; set; }
        public string? MiddleName { get; set; }
        public string LastName { get; set; }
        public DateTime DateOfBirth { get; set; }
        public string PhoneCountryCode { get; set; }
        public string PhoneNumber { get; set; }
        public string Email { get; set; }
        public string? Gender { get; set; }
        public string AddressLine1 { get; set; }
        public string? AddressLine2 { get; set; }
        public int CityId { get; set; }
        public string ZipCode { get; set; }
        public int? StateId { get; set; }
        public int CountryId { get; set; }
        public string BillingAddress { get; set; }
        public int BillingCityId { get; set; }
        public string BillingZipCode { get; set; }
        public int? BillingStateId { get; set; }
        public int BillingCountryId { get; set; }
        public int Insurance { get; set; }
        public InsuranceData? InsuranceData { get; set; }
        public PaymentData? PaymentData { get; set; }
        [JsonIgnore]
        public string? PasswordHash { get; set; }
        public bool IsActive { get; set; }
        public string? CreatedBy { get; set; }
        public string? UpdatedBy { get; set; }
    }
    public class CreateFrontOfficePatientResponseModel : IErrorHandling
    {
        public Guid UserId { get; set; }
        public string PatientId { get; set; }
        public int? ProfileId { get; set; }
        public string? PatientRefNo { get; set; }
        public string? ResponsibleEmail { get; set; }
        public string? ResponsibleName { get; set; }
        public string ResponseMessage { get; set; }
        public int IsSuccess { get; set; }
        public int Status { get; set; }
        public int ResponseId { get; set; }
    }
}
