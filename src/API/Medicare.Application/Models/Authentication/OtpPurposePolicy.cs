namespace Medicare.Application.Models.Authentication
{
    /// <summary>Whether the email must (or must not) belong to an existing account.</summary>
    public enum OtpAccountRule
    {
        /// <summary>Email must belong to an active account; the code is stored on that account (login, password flows).</summary>
        MustExist,
        /// <summary>Email must not belong to an account yet (sign-up).</summary>
        MustNotExist,
        /// <summary>Any email: the OTP only proves the person can read that mailbox.</summary>
        Any,
    }

    /// <summary>
    /// How Auth/RequestOtp and Auth/VerifyOtp behave for one <see cref="OtpPurpose"/>.
    /// To support a new OTP requirement: add an OtpPurpose value and one line to <see cref="All"/>.
    /// The feature that needs the OTP then calls IAuthRepository.ConsumeVerifiedRegistrationAsync
    /// with its purpose to check, server side, that the email was verified.
    /// </summary>
    public sealed record OtpPurposePolicy(
        OtpPurpose Purpose,
        OtpAccountRule AccountRule,
        bool RequiresSignedInCaller,
        string VerifiedMessage,
        int ConsumeWithinMinutes = 10)
    {
        /// <summary>Login-style codes live on the user account; every other purpose uses the email OTP store.</summary>
        public bool UsesAccountOtp => AccountRule == OtpAccountRule.MustExist;

        public static readonly OtpPurposePolicy Login =
            new(OtpPurpose.Login, OtpAccountRule.MustExist, RequiresSignedInCaller: false,
                VerifiedMessage: "OTP Verified Successfully");

        public static readonly OtpPurposePolicy Register =
            new(OtpPurpose.Register, OtpAccountRule.MustNotExist, RequiresSignedInCaller: false,
                VerifiedMessage: "Email verified. Please complete your registration.");

        // Front office / patient confirms a booking with a code sent to the patient's email
        public static readonly OtpPurposePolicy Appointment =
            new(OtpPurpose.Appointment, OtpAccountRule.Any, RequiresSignedInCaller: true,
                VerifiedMessage: "Email verified. You can now confirm the appointment.");

        public static readonly IReadOnlyDictionary<OtpPurpose, OtpPurposePolicy> All =
            new[] { Login, Register, Appointment }.ToDictionary(p => p.Purpose);

        public static OtpPurposePolicy? For(OtpPurpose purpose) =>
            All.TryGetValue(purpose, out var policy) ? policy : null;
    }
}
