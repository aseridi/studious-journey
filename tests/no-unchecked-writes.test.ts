import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
const BUDGET: Record<string, number> = {
    'src/app/(dashboard)/courses/[id]/page.tsx': 1,
    'src/app/api/assignments/[id]/route.ts': 1,
    'src/app/api/context/route.ts': 1,
    'src/app/api/courses/route.ts': 1,
    'src/app/api/materials/[id]/analysis/route.ts': 1,
    'src/app/api/materials/[id]/route.ts': 1,
    'src/app/api/materials/analyze/route.ts': 1,
    'src/app/api/submissions/[id]/route.ts': 1,
    'src/app/api/submissions/route.ts': 1,
    'src/lib/ai/services.ts': 5,
    'src/lib/api/handlers/analyze-material.ts': 1,
    'src/lib/api/handlers/attach-assignment-doc.ts': 2,
    'src/lib/api/handlers/parse-material.ts': 1,
    'src/lib/api/handlers/validate-submission.ts': 1,
};
function walk(dir: string, out: string[] = []): string[] {
    for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory())
            walk(full, out);
        else if (/\.tsx?$/.test(entry) && !full.endsWith('database.ts'))
            out.push(full);
    }
    return out;
}
function uncheckedWrites(source: string): number {
    const pattern = /^[ \t]*await\s+(supabase|client|admin)[\s\S]{0,240}?\.(insert|update|delete|upsert)\(/gm;
    return [...source.matchAll(pattern)].length;
}
describe('database writes check their errors', () => {
    const files = walk('src');
    it('has no unchecked write outside the budget', () => {
        const offenders: string[] = [];
        for (const file of files) {
            const found = uncheckedWrites(readFileSync(file, 'utf8'));
            if (found === 0)
                continue;
            const allowed = BUDGET[file] ?? 0;
            if (found > allowed) {
                offenders.push(`${file}: ${found} unchecked write(s), budget ${allowed}. ` +
                    `Use orThrow or orReport from @/lib/db/checked.`);
            }
        }
        expect(offenders).toEqual([]);
    });
    it('has no stale budget entries', () => {
        const stale: string[] = [];
        for (const [file, allowed] of Object.entries(BUDGET)) {
            let found = 0;
            try {
                found = uncheckedWrites(readFileSync(file, 'utf8'));
            }
            catch {
                stale.push(`${file}: no longer exists, remove it from BUDGET`);
                continue;
            }
            if (found < allowed) {
                stale.push(`${file}: budget says ${allowed}, only ${found} left — lower it`);
            }
        }
        expect(stale).toEqual([]);
    });
    it('counts a real unchecked write and ignores a checked one', () => {
        expect(uncheckedWrites(`
      await supabase.from('notifications').insert({ a: 1 })
    `)).toBe(1);
        expect(uncheckedWrites(`
      const { error } = await supabase.from('notifications').insert({ a: 1 })
    `)).toBe(0);
        expect(uncheckedWrites(`
      await orThrow(supabase.from('notifications').insert({ a: 1 }), 'reminder')
    `)).toBe(0);
    });
});
