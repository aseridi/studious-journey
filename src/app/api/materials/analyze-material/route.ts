import { withAuth } from '@/lib/auth/getUser';
import { handleAnalyzeMaterial } from '@/lib/api/handlers/analyze-material';
export const dynamic = 'force-dynamic';
export const POST = withAuth(handleAnalyzeMaterial);
