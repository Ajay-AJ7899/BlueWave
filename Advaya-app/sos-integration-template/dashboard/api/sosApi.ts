import { SosAlert } from '../types/sos';

const API_BASE_URL = 'https://YOUR_MERN_BACKEND_URL/api/sos';

export const sosApi = {
  async list() {
    const response = await fetch(`${API_BASE_URL}/list`, {
      credentials: 'include',
    });
    const data = await response.json();
    return data.alerts as SosAlert[];
  },
  async acknowledge(alertId: string) {
    const response = await fetch(`${API_BASE_URL}/${alertId}/acknowledge`, {
      method: 'PATCH',
      credentials: 'include',
    });
    const data = await response.json();
    return data.alert as SosAlert;
  },
  async resolve(alertId: string) {
    const response = await fetch(`${API_BASE_URL}/${alertId}/resolve`, {
      method: 'PATCH',
      credentials: 'include',
    });
    const data = await response.json();
    return data.alert as SosAlert;
  },
};
