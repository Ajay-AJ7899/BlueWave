export type SosAlert = {
  _id: string;
  userId: string;
  userName: string;
  role: string;
  vesselId?: string | null;
  vesselName?: string | null;
  latitude: number;
  longitude: number;
  message?: string | null;
  status: 'active' | 'acknowledged' | 'resolved';
  priority: 'CRITICAL';
  source: 'mobile-app';
  createdAt: string;
  updatedAt: string;
  acknowledgedBy?: string | null;
  resolvedBy?: string | null;
};
