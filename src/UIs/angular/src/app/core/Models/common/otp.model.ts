export enum OtpPurpose {
  Login = 1,
  Register = 2,
}

export interface otpRequestModel {
  email: string;
  purpose?: number; // new, optional
}

export interface otpVerifyModel {
  email: string;
  otpCode: string;
  purpose?: number; // new, optional
}

export interface OtpResponse {
  // new
  status: number;
  isSuccess: number;
  responseMessage: string;
  responseId: number;
}
