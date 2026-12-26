import { NativeModules, Platform } from 'react-native';

const localLoopbackHost = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';

const extractBundleHost = () => {
  const scriptUrl = NativeModules?.SourceCode?.scriptURL as string | undefined;
  if (!scriptUrl) {
    return null;
  }

  const match = scriptUrl.match(/(?:exp|exps|http|https):\/\/([^/:]+)(?::\d+)?/);
  return match?.[1] ?? null;
};

const resolvePreferredHost = () => extractBundleHost() ?? localLoopbackHost;

const createBaseUrl = (port: number) => `http://${resolvePreferredHost()}:${port}`;
const createLoopbackBaseUrl = (port: number) => `http://${localLoopbackHost}:${port}`;

export const integrations = {
  auth: {
    enabled: true,
    baseUrl: createBaseUrl(8020),
    fallbackBaseUrls: [createBaseUrl(8020), createLoopbackBaseUrl(8020)],
    requestOtpEndpoint: '/auth/request-email-otp',
    verifyOtpEndpoint: '/auth/verify-email-otp',
    timeoutMs: 10000,
  },
  sos: {
    enabled: true,
    baseUrl: createBaseUrl(8000),
    sendEndpoint: '/api/sos/send',
    realtimeEnabled: false,
    socketUrl: '',
    socketPath: '',
    timeoutMs: 8000,
  },
};
