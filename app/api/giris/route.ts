import { secureRoute } from '@/lib/security/api';
import { login } from '@/lib/security/login';

export const POST = secureRoute('/api/giris', 'POST', request => login(request, 'DOCTOR'));
