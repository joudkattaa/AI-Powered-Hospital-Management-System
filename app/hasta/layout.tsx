import { PublicDemoNotice } from '@/components/PublicDemoNotice';
import { protectPage } from '@/lib/security/pages';
import PortalLayout from './PortalLayout';

export default async function Layout({ children }: { children: React.ReactNode }) {
  await protectPage('PATIENT');
  return <PortalLayout><PublicDemoNotice />{children}</PortalLayout>;
}
