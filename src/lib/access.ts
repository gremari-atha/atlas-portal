import { z } from "zod";
export const Window = z.object({
  id: z.string(),
  server_time: z.string(),
  access_expires_at: z.string(),
});
export const ProfileMetadataEntry = z.object({
  title: z.string(),
  value: z.string(),
});
export type ProfileMetadataEntryView = z.infer<typeof ProfileMetadataEntry>;
export const Account = Window.extend({
  login: z.string(),
  password: z.string(),
  profile: z.string(),
  profile_metadata: z.array(ProfileMetadataEntry).default([]),
  enable_inbox: z.boolean(),
  enable_otp: z.boolean(),
  login_steps: z
    .array(
      z.object({
        image_url: z.string().optional(),
        title: z.string(),
        description: z.string(),
      }),
    )
    .default([]),
});
export type AccountView = z.infer<typeof Account>;
export const Inbox = Window.extend({
  messages: z.array(
    z.object({
      id: z.string(),
      subject: z.string(),
      received_at: z.string(),
      extract_method: z.string(),
      value: z.string().optional(),
    }),
  ),
});
export type InboxView = z.infer<typeof Inbox>;
export const OTP = Window.extend({
  otp_type: z.string(),
  code: z.string(),
  period_end: z.string().optional(),
});
export type OTPView = z.infer<typeof OTP>;
