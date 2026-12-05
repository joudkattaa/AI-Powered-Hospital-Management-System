import { secureRoute } from '@/lib/security/api';
import { login } from '@/lib/security/login';

export const POST = secureRoute('/api/auth/admin-login', 'POST', request => login(request, 'ADMIN'));
