import { protectPage } from '@/lib/security/pages';

export default async function Layout({ children }: { children: React.ReactNode }) {
  await protectPage('ADMIN');
  return children;
}
