import { withAuth } from '@/lib/auth/getUser';
import { handleChat } from '@/lib/api/handlers/chat';
export const dynamic = 'force-dynamic';
export const POST = withAuth(handleChat);
