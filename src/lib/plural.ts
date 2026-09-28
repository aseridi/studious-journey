export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
    return `${count} ${Math.abs(count) === 1 ? singular : plural}`;
}
export function daysUntilPhrase(days: number): string {
    if (days < 0)
        return `${pluralise(-days, 'day')} overdue`;
    if (days === 0)
        return 'today';
    if (days === 1)
        return 'tomorrow';
    return `in ${pluralise(days, 'day')}`;
}
