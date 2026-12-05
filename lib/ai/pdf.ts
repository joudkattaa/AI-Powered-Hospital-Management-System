import 'server-only';
import { SecurityError } from '@/lib/security/config';

export const MAX_PDF_BYTES = 3_000_000;
export async function validatePdf(file: File) {
  if (file.size > MAX_PDF_BYTES) throw new SecurityError(413, 'PDF en fazla 3 MB olabilir.');
  const bytes = Buffer.from(await file.arrayBuffer());
  if (file.type !== 'application/pdf' || !bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) ||
      !bytes.subarray(Math.max(0, bytes.length - 1024)).includes(Buffer.from('%%EOF'))) throw new SecurityError(400, 'Geçerli bir PDF seçiniz.');
  return bytes;
}
