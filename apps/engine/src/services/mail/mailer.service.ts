import { Resend } from "resend";
import { ApiError } from "@repo/shared";
import { envConfig } from "../../config/env.config.js";

export interface SendVerificationResult {
  deliveredViaSmtp: boolean;
}

class MailerService {
  public async sendVerificationCode(
    toEmail: string,
    code: string,
  ): Promise<SendVerificationResult> {
    const apiKey = envConfig.RESEND_API_KEY || process.env.RESEND_API_KEY;
    if (!apiKey) {
      if (process.env.NODE_ENV === "production") {
        throw new ApiError(
          503,
          "Email verification is unavailable because RESEND_API_KEY is not configured.",
        );
      }
      console.log(`[Portal Mailer] Verification code for ${toEmail}: ${code}`);
      return { deliveredViaSmtp: false };
    }

    const resend = new Resend(apiKey);
    const from = envConfig.RESEND_FROM || "onboarding@resend.dev";

    const { error } = await resend.emails.send({
      from,
      to: toEmail,
      subject: "Verify your Portal workspace email",
      html: `<div style="font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#0b1424;color:#ffffff;border-radius:18px;">
        <div style="font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:rgba(255,255,255,0.6);">Portal Verification</div>
        <h2 style="margin:10px 0 8px;font-size:22px;font-weight:600;letter-spacing:-0.02em;color:#ffffff;">Confirm your email address</h2>
        <p style="margin:0 0 22px;font-size:14px;line-height:1.55;color:rgba(255,255,255,0.72);">Enter the 6-digit verification code below to verify your email and open your private Portal workspace.</p>
        <div style="display:inline-block;padding:14px 22px;border-radius:12px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);font-size:26px;font-weight:700;letter-spacing:0.24em;color:#ffffff;font-variant-numeric:tabular-nums;">${code}</div>
        <p style="margin:22px 0 0;font-size:12px;color:rgba(255,255,255,0.5);">This code expires in 10 minutes. If you didn&apos;t request this, you can safely ignore this email.</p>
      </div>`,
    });

    if (error) {
      throw new ApiError(
        502,
        error.message || "Failed to send verification email via Resend",
      );
    }

    return { deliveredViaSmtp: true };
  }
}

export const mailerService = new MailerService();
