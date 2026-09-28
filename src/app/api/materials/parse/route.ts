import { withAuth } from '@/lib/auth/getUser';
import { handleParseMaterial } from '@/lib/api/handlers/parse-material';
export const dynamic = 'force-dynamic';
export const POST = withAuth(handleParseMaterial);
