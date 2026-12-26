import { integrations } from '../../config/integrations';
import { SosApiResponse, SosPayload } from '../../types';

const withTimeout = async <T>(promise: Promise<T>, timeoutMs: number) => {
  return await Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error('SOS request timed out')), timeoutMs);
    }),
  ]);
};

const buildUrl = () => {
  return `${integrations.sos.baseUrl}${integrations.sos.sendEndpoint}`;
};

export const sosService = {
  isConfigured() {
    return integrations.sos.enabled && !integrations.sos.baseUrl.includes('YOUR_MERN_BACKEND_URL');
  },
  async send(payload: SosPayload, authToken?: string | null) {
    if (!this.isConfigured()) {
      throw new Error('SOS backend integration is not configured yet');
    }

    const response = await withTimeout(
      fetch(buildUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify(payload),
      }),
      integrations.sos.timeoutMs
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || 'SOS send failed');
    }

    return (await response.json()) as SosApiResponse;
  },
};
