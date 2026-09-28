import { withAuth } from '@/lib/auth/getUser';
import { handleValidateSubmission } from '@/lib/api/handlers/validate-submission';
export const dynamic = 'force-dynamic';
export const POST = withAuth(handleValidateSubmission);
