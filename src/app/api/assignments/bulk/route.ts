import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { bulkAssignmentSchema } from '@/lib/validations/assignment';
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const body = await request.json();
        const validationResult = bulkAssignmentSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Validation failed', details: validationResult.error.flatten() }, { status: 400 });
        }
        const { ids, action } = validationResult.data;
        const { data: assignments, error: fetchError } = await supabase
            .from('assignments')
            .select('id')
            .eq('user_id', user.id)
            .in('id', ids);
        if (fetchError) {
            return NextResponse.json({ error: 'Failed to verify assignments' }, { status: 500 });
        }
        const validIds = assignments?.map((a) => a.id) || [];
        const invalidIds = ids.filter((id) => !validIds.includes(id));
        if (invalidIds.length > 0) {
            return NextResponse.json({ error: 'Some assignments not found or unauthorized', invalidIds }, { status: 404 });
        }
        let result;
        switch (action) {
            case 'complete':
                const { error: completeError } = await supabase
                    .from('assignments')
                    .update({
                    status: 'completed',
                    completed_at: new Date().toISOString(),
                })
                    .in('id', ids);
                if (completeError) {
                    return NextResponse.json({ error: 'Failed to complete assignments' }, { status: 500 });
                }
                result = { message: `${ids.length} assignments marked as complete` };
                break;
            case 'delete':
                const { error: deleteError } = await supabase
                    .from('assignments')
                    .delete()
                    .in('id', ids);
                if (deleteError) {
                    return NextResponse.json({ error: 'Failed to delete assignments' }, { status: 500 });
                }
                result = { message: `${ids.length} assignments deleted` };
                break;
            case 'archive':
                const { error: archiveError } = await supabase
                    .from('assignments')
                    .update({ status: 'completed' })
                    .in('id', ids);
                if (archiveError) {
                    return NextResponse.json({ error: 'Failed to archive assignments' }, { status: 500 });
                }
                result = { message: `${ids.length} assignments archived` };
                break;
            default:
                return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
        }
        return NextResponse.json(result);
    }
    catch (error) {
        console.error('Assignments bulk error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
