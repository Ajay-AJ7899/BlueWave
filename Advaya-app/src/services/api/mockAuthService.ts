import { Role, VesselProfile } from '../../types';
import { integrations } from '../../config/integrations';

const wait = (ms = 450) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizePhone = (value: string) => value.replace(/\s+/g, ' ').trim();

const maskEmail = (email: string) => {
  const [name, domain] = email.split('@');
  const visible = name.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, name.length - 2))}@${domain}`;
};

const requestWithTimeout = async (url: string, options: RequestInit, timeoutMs: number) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
};

const getAuthBaseUrls = () => {
  const fallbackBaseUrls = integrations.auth.fallbackBaseUrls ?? [integrations.auth.baseUrl];
  return Array.from(new Set(fallbackBaseUrls.filter(Boolean)));
};

const requestAuthJson = async (endpoint: string, body: Record<string, unknown>) => {
  let lastError: Error | null = null;

  for (const baseUrl of getAuthBaseUrls()) {
    try {
      const response = await requestWithTimeout(
        `${baseUrl}${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        },
        integrations.auth.timeoutMs
      );

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.success) {
        throw new Error(payload?.message ?? 'Unable to complete the auth request.');
      }

      return payload;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Network request failed');
    }
  }

  throw lastError ?? new Error('Network request failed');
};

export const mockAuthService = {
  async requestOtp(phone: string, email: string, role: Role) {
    const normalizedPhone = normalizePhone(phone);
    const normalizedEmail = email.trim().toLowerCase();

    if (!integrations.auth.enabled) {
      throw new Error('Email OTP is disabled in app integrations.');
    }

    const payload = await requestAuthJson(integrations.auth.requestOtpEndpoint, {
      phone: normalizedPhone,
      email: normalizedEmail,
      role,
    });

    return {
      phone: normalizedPhone,
      role,
      otpHint: '',
      emailHint: payload.maskedEmail ?? maskEmail(normalizedEmail),
      deliveryChannel: 'email',
    };
  },
  async verifyOtp(phone: string, email: string, otp: string) {
    await requestAuthJson(integrations.auth.verifyOtpEndpoint, {
      phone: normalizePhone(phone),
      email: email.trim().toLowerCase(),
      otp: otp.trim(),
    });

    return true;
  },
  async registerVessel(profile: VesselProfile) {
    await wait(520);
    return profile;
  },
};
