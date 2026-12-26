## SOS Integration Template

This folder contains production-style placeholder modules for connecting the OceanMind mobile SOS flow to a separate MERN backend and admin dashboard.

### Backend pieces
- `backend/models/SosAlert.js`
- `backend/controllers/sos.controller.js`
- `backend/routes/sos.routes.js`
- `backend/services/sos.service.js`
- `backend/sockets/registerSosHandlers.js`

### Dashboard pieces
- `dashboard/types/sos.ts`
- `dashboard/api/sosApi.ts`
- `dashboard/hooks/useSosAlerts.ts`
- `dashboard/components/SosEmergencyPanel.tsx`
- `dashboard/components/SosMapLayer.tsx`

### Expected final wiring details
- MERN backend base URL
- auth token extraction strategy
- current `socket.io` bootstrap location
- map library used on the admin dashboard
- alerts module structure if one already exists

### Event flow
1. Mobile app sends `POST /api/sos/send`
2. Backend validates and stores the SOS in MongoDB
3. Backend emits `sos:created`
4. Dashboard receives event and updates UI instantly
5. Admin can acknowledge or resolve through REST endpoints
