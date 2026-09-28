import { readdirSync, readFileSync, lstatSync, existsSync } from 'node:fs';
import { join, relative, basename } from 'node:path';
import { execFileSync } from 'node:child_process';
const root = process.cwd();
const ignored = new Set(['.git', 'node_modules', '.next', 'coverage', 'out', 'build', 'dist']);
const privateDirectories = new Set(['.claude', '.codex', '.agents', '.netlify', '.vercel', '.ai-logs', 'uploads', 'logs']);
const findings = [];
const patterns = [
    ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g],
    ['Google API key', /\bAIza[A-Za-z0-9_-]{35}\b/g],
    ['provider key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{28,}\b/g],
    ['Resend key', /\bre_[A-Za-z0-9_]{24,}\b/g],
    ['GitHub token', /\b(?:ghp_|github_pat_)[A-Za-z0-9_]{30,}\b/g],
    ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/g],
    ['Supabase secret', /\bsb_secret_[A-Za-z0-9_-]{20,}\b/g],
    ['JWT credential', /\beyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{25,}\b/g],
    ['local user path', /\/(?:Users|home)\/[A-Za-z0-9._-]+\//g],
];
function inspect(path) {
    const name = basename(path);
    const rel = relative(root, path);
    if (ignored.has(name) || name.endsWith('.tsbuildinfo'))
        return;
    const stat = lstatSync(path);
    if (stat.isSymbolicLink()) {
        findings.push(`${rel}: unexpected symlink`);
        return;
    }
    if (stat.isDirectory()) {
        if (ignored.has(name))
            return;
        if (privateDirectories.has(name) || name === '.temp' && rel.startsWith('supabase/')) {
            findings.push(`${rel}: local/private directory`);
            return;
        }
        for (const entry of readdirSync(path))
            inspect(join(path, entry));
        return;
    }
    if (/^\.env/.test(name) && name !== '.env.example' || /\.(?:pem|key|p12|pfx|dump|sqlite|sqlite3|sql\.gz|log|tsbuildinfo)$/i.test(name)) {
        findings.push(`${rel}: private/generated file type`);
    }
    if (name === 'AGENTS.md' || name === 'CLAUDE.md' || name === 'settings.local.json') {
        findings.push(`${rel}: local assistant instructions/settings`);
    }
    const bytes = readFileSync(path);
    if (bytes.includes(0))
        return;
    const text = bytes.toString('utf8');
    for (const [label, pattern] of patterns) {
        pattern.lastIndex = 0;
        for (const match of text.matchAll(pattern)) {
            const line = text.slice(0, match.index).split('\n').length;
            findings.push(`${rel}:${line}: possible ${label}`);
        }
    }
}
if (!existsSync(join(root, '.env.example')))
    findings.push('.env.example: missing configuration template');
if (existsSync(join(root, '.git'))) {
    const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8' });
    for (const file of new Set(files.split('\0').filter(Boolean)))
        if (existsSync(join(root, file))) inspect(join(root, file));
} else {
    for (const entry of readdirSync(root))
        inspect(join(root, entry));
}
if (findings.length) {
    console.error(findings.join('\n'));
    console.error('Potential private content found. Credential values are intentionally omitted.');
    process.exitCode = 1;
}
else {
    console.log('Public-file checks passed. Review new files and Git history separately before publishing.');
}
