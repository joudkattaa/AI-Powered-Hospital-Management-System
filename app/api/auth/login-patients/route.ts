import { secureRoute } from '@/lib/security/api';
import { login } from '@/lib/security/login';

export const POST = secureRoute('/api/auth/login-patients', 'POST', request => login(request, 'PATIENT'));
