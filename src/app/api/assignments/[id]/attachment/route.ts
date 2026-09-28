import { withAuth } from '@/lib/auth/getUser';
import { handleAttachAssignmentDoc } from '@/lib/api/handlers/attach-assignment-doc';
export const dynamic = 'force-dynamic';
type Ctx = {
    params: Promise<{
        id: string;
    }>;
};
export const POST = withAuth<Ctx>(async (request, auth, context) => handleAttachAssignmentDoc(request, auth, (await context.params).id));
export const DELETE = withAuth<Ctx>(async (_request, auth, context) => {
    const { error } = await auth.supabase
        .from('assignments')
        .update({ material_id: null })
        .eq('id', (await context.params).id)
        .eq('user_id', auth.user.id);
    if (error) {
        return Response.json({ error: 'Failed to detach' }, { status: 500 });
    }
    return Response.json({ detached: true });
});
