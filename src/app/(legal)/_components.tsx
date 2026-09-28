import type { ReactNode } from 'react';
import { CONTACT_EMAIL } from '@/lib/legal';
export function Section({ id, title, children }: {
    id: string;
    title: string;
    children: ReactNode;
}) {
    return <section id={id} className="scroll-mt-20 mt-10">
    <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
    <div className="mt-3 space-y-3 text-gray-700 leading-relaxed">{children}</div>
  </section>;
}
export function ContactDetails() {
    return CONTACT_EMAIL
        ? <a className="text-blue-600 hover:underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        : <span>Contact the operator of this deployment through the channel provided with your account.</span>;
}
export function DeploymentNotice() {
    return <p className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
    This page is a template for a self-hosted StudyBuddy deployment. Its operator must review and adapt it to the services, retention settings, and policies used by this instance before collecting user data.
  </p>;
}
