import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri:
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dhanashree_electromech',
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  mockOtp: process.env.MOCK_OTP !== 'false',
  mockPayments: process.env.MOCK_PAYMENTS !== 'false',
  registrationFeeInr: Number(process.env.REGISTRATION_FEE_INR || 294),
  mockWhatsapp: process.env.MOCK_WHATSAPP !== 'false',
  seedAdminEmail:
    process.env.SEED_ADMIN_EMAIL || 'admin@dhanashreeelectromech.in',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@2026!',
  seedAdminMobile: process.env.SEED_ADMIN_MOBILE || '7620260516',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  whatsappToken: process.env.WHATSAPP_TOKEN || '',
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  whatsappVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN || 'de-whatsapp-verify',
  appBaseUrl: process.env.APP_BASE_URL || 'http://localhost:5173',
  smsApiUrl: process.env.SMS_API_URL || 'https://mobicomm.dove-sms.com//submitsms.jsp',
  smsUsername: process.env.SMS_USERNAME || '',
  smsAuthKey: process.env.SMS_AUTH_KEY || '',
  smsSenderId: process.env.SMS_SENDER_ID || '',
  smsAccUsage: process.env.SMS_ACC_USAGE || '1',
};
