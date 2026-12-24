import { ClaimListItem } from "src/app/core/Models/claims/claims.interface";
import { toClaim, toClaimStatus } from "./claims.api.service";

const claimRow = (over: Partial<ClaimListItem> = {}): ClaimListItem => ({
  claimId: 71,
  appointmentId: 2192,
  patientName: "Pallavi Khairnar",
  patientRefNo: "MED-0007",
  insuranceProvider: "Care Health Insurance",
  policyNumber: null,
  notes: null,
  dateOfService: "2026-08-17T16:27:01.993",
  claimDate: "2026-08-19T16:27:01.993",
  submittedDate: "2026-08-19T16:27:01.993",
  lastUpdatedDate: "2026-08-25T16:27:01.993",
  totalChargeAmount: 31000,
  totalAllowedAmount: 27000,
  totalPaidAmount: 18000,
  claimStatus: "Pending Secondary",
  ...over,
});

describe("claims mapping", () => {
  it.each([
    ["Pending", "Pending"],
    ["Submitted", "Pending"],
    ["Forwarded", "Pending"],
    ["Paid", "Approved"],
    ["Closed", "Approved"],
    ["Denied", "Denied"],
    ["Partially Paid", "Needs Action"],
    ["PartiallyPaid", "Needs Action"],
    ["Pending Secondary", "Needs Action"],
    [null, "Needs Action"],
  ])("shows %s as %s", (recorded, shown) => {
    expect(toClaimStatus(recorded)).toBe(shown);
  });

  it("builds the claim number and calendar dates", () => {
    const claim = toClaim(claimRow());

    expect(claim.id).toBe("CLM-2026-00071");
    expect(claim.serviceDate).toBe("2026-08-17");
    expect(claim.recordedStatus).toBe("Pending Secondary");
  });
});
