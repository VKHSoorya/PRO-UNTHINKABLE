export interface SmsProvider { name: string; send(input: { to: string; body: string }): Promise<void> }
class MockSms implements SmsProvider { name="mock-sms"; async send(input:{to:string;body:string}) { console.info(`[mock-sms] ${input.to}: ${input.body}`); } }
class TwilioSms implements SmsProvider { name="twilio"; async send(input:{to:string;body:string}) { const twilio = (await import("twilio")).default; await twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN).messages.create({ to: input.to, from: process.env.TWILIO_PHONE_NUMBER, body: input.body }); } }
export function smsProvider(): SmsProvider { return process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER ? new TwilioSms() : new MockSms(); }
