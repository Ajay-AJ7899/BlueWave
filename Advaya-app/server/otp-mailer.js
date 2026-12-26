const cors = require('cors');
const dotenv = require('dotenv');
const express = require('express');
const nodemailer = require('nodemailer');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const port = Number(process.env.OTP_SERVER_PORT || 8020);
const host = process.env.OTP_SERVER_HOST || '0.0.0.0';
const otpTtlMinutes = Number(process.env.OTP_TTL_MINUTES || 10);
const resendCooldownSeconds = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 30);
const allowMockFallback = String(process.env.OTP_ALLOW_MOCK_FALLBACK || 'true') === 'true';

const requiredEnv = ['SMTP_USER', 'SMTP_PASS', 'SMTP_FROM'];
const missingEnv = requiredEnv.filter((key) => !process.env[key]);

if (missingEnv.length) {
  console.warn(`[otp-mailer] Missing env vars: ${missingEnv.join(', ')}`);
}

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT || 465),
  secure: String(process.env.SMTP_SECURE || 'true') === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const otpStore = new Map();

const normalizePhone = (value = '') => value.replace(/\s+/g, ' ').trim();
const normalizeEmail = (value = '') => value.trim().toLowerCase();
const createKey = (phone, email) => `${normalizePhone(phone)}::${normalizeEmail(email)}`;

const maskEmail = (email) => {
  const [name = '', domain = ''] = String(email).split('@');
  if (!domain) return email;
  const visible = name.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, name.length - 2))}@${domain}`;
};

const generateOtp = () => `${Math.floor(100000 + Math.random() * 900000)}`;

const cleanupExpiredOtps = () => {
  const now = Date.now();
  for (const [key, record] of otpStore.entries()) {
    if (record.expiresAt <= now) {
      otpStore.delete(key);
    }
  }
};

setInterval(cleanupExpiredOtps, 60_000).unref();

app.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'OTP mailer running',
  });
});

app.post('/auth/request-email-otp', async (req, res) => {
  try {
    const phone = normalizePhone(req.body?.phone);
    const email = normalizeEmail(req.body?.email);
    const role = String(req.body?.role || '');

    if (!phone) {
      return res.status(400).json({ success: false, message: 'Phone number is required.' });
    }

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'A valid email address is required.' });
    }

    const key = createKey(phone, email);
    const now = Date.now();
    const existing = otpStore.get(key);

    if (existing && existing.lastSentAt + resendCooldownSeconds * 1000 > now) {
      const retryIn = Math.ceil((existing.lastSentAt + resendCooldownSeconds * 1000 - now) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${retryIn}s before requesting another OTP.`,
      });
    }

    const otp = generateOtp();
    const expiresAt = now + otpTtlMinutes * 60 * 1000;
    let deliveryMode = 'smtp';

    if (missingEnv.length) {
      if (!allowMockFallback) {
        return res.status(500).json({
          success: false,
          message: 'SMTP server is not configured. Add SMTP env values and try again.',
        });
      }

      deliveryMode = 'mock';
      console.warn(`[otp-mailer] Mock OTP for ${email}: ${otp}`);
    } else {
      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: email,
        subject: 'Your OceanMind OTP Code',
        text: [
          `Your OceanMind verification code is ${otp}.`,
          `Role: ${role || 'Marine operator'}`,
          `Phone: ${phone}`,
          `This code expires in ${otpTtlMinutes} minutes.`,
        ].join('\n'),
        html: `
          <div style="font-family: Arial, sans-serif; background: #f3f8ff; padding: 24px;">
            <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 20px; padding: 28px; box-shadow: 0 12px 40px rgba(21, 78, 163, 0.12);">
              <div style="color: #2f6fe4; font-size: 12px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 10px;">OceanMind Secure Access</div>
              <h1 style="margin: 0 0 12px; color: #173a72; font-size: 28px;">Your verification code</h1>
              <p style="margin: 0 0 20px; color: #5874a0; font-size: 15px; line-height: 1.6;">Use the code below to continue your secure login. This code expires in ${otpTtlMinutes} minutes.</p>
              <div style="font-size: 36px; font-weight: 800; letter-spacing: 8px; color: #2f6fe4; background: #f6fbff; border: 1px solid #d7e7ff; border-radius: 18px; padding: 20px 24px; text-align: center;">${otp}</div>
              <p style="margin: 20px 0 0; color: #6a7f9e; font-size: 13px; line-height: 1.6;">Requested for ${phone}${role ? ` • ${role}` : ''}</p>
            </div>
          </div>
        `,
      });
    }

    otpStore.set(key, {
      otp,
      email,
      phone,
      role,
      expiresAt,
      lastSentAt: now,
      attempts: 0,
    });

    return res.json({
      success: true,
      message: deliveryMode === 'mock' ? 'OTP generated in mock mode. Check the otp-server terminal.' : 'OTP sent successfully.',
      maskedEmail: maskEmail(email),
      expiresInMinutes: otpTtlMinutes,
      deliveryMode,
    });
  } catch (error) {
    console.error('[otp-mailer] request-email-otp failed', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to send OTP email right now.',
    });
  }
});

app.post('/auth/verify-email-otp', (req, res) => {
  const phone = normalizePhone(req.body?.phone);
  const email = normalizeEmail(req.body?.email);
  const otp = String(req.body?.otp || '').trim();

  if (!phone || !email || !otp) {
    return res.status(400).json({
      success: false,
      message: 'Phone, email, and OTP are required.',
    });
  }

  const key = createKey(phone, email);
  const record = otpStore.get(key);

  if (!record) {
    return res.status(404).json({
      success: false,
      message: 'No OTP request was found for this phone and email.',
    });
  }

  if (record.expiresAt <= Date.now()) {
    otpStore.delete(key);
    return res.status(410).json({
      success: false,
      message: 'OTP expired. Please request a new one.',
    });
  }

  record.attempts += 1;
  if (record.attempts > 5) {
    otpStore.delete(key);
    return res.status(429).json({
      success: false,
      message: 'Too many attempts. Please request a new OTP.',
    });
  }

  if (record.otp !== otp) {
    return res.status(401).json({
      success: false,
      message: 'Incorrect OTP. Please try again.',
    });
  }

  otpStore.delete(key);
  return res.json({
    success: true,
    message: 'OTP verified successfully.',
  });
});

app.listen(port, host, () => {
  console.log(`[otp-mailer] listening on http://${host}:${port}`);
});
