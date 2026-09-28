export function isAdminEmailClient(email: string | null | undefined): boolean {
    if (!email)
        return false;
    const list = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? '')
        .split(',')
        .map(e => e.trim().toLowerCase())
        .filter(Boolean);
    return list.includes(email.toLowerCase());
}
