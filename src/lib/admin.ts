function parse(raw: string | undefined): string[] {
    return (raw ?? '').split(',').map(email => email.trim().toLowerCase()).filter(Boolean);
}
export function adminEmails(): string[] {
    return parse(process.env.ADMIN_EMAILS);
}
export function isAdminEmail(email: string | null | undefined): boolean {
    return Boolean(email && adminEmails().includes(email.toLowerCase()));
}
