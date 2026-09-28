import type { Metadata } from 'next';
import { LAST_UPDATED, OPERATOR_NAME } from '@/lib/legal';
import { Section, ContactDetails, DeploymentNotice } from '../_components';
export const metadata: Metadata = {
    title: 'Privacy Policy', description: 'Privacy information for this StudyBuddy deployment.',
    alternates: { canonical: '/privacy' },
};
export default function PrivacyPage() {
    return <article>
    <h1 className="text-3xl font-bold text-gray-900">Privacy Policy</h1>
    <p className="mt-2 text-gray-500">Last updated {LAST_UPDATED}</p>
    <DeploymentNotice />
    <Section id="operator" title="Who operates this instance">
      <p>This instance is managed by {OPERATOR_NAME}. Each self-hosted deployment has its own accounts, credentials, storage, and policies.</p>
      <p><ContactDetails /></p>
    </Section>
    <Section id="data" title="Data used by the application">
      <p>StudyBuddy stores account details, courses, assignments, calendar events, uploaded materials, coursework submissions, chat history, notification preferences, and submitted feedback or screenshots. Password authentication is handled by Supabase Auth.</p>
      <p>AI diagnostics can include full prompts, course context, and responses in database logs, local files, and hosting logs. Operators should restrict access and set an appropriate retention period.</p>
    </Section>
    <Section id="providers" title="External services">
      <p>Supabase handles authentication, database records, and file storage. AI features send relevant documents, messages, submissions, and context to Google Gemini and DeepSeek. Resend processes email addresses and reminder content when email delivery is configured. The hosting provider processes incoming requests and may retain logs.</p>
      <p>The operator must describe the providers, data locations, retention rules, and any additional services actually used by this deployment. Do not submit sensitive or third-party information unless you are permitted to share it with these services.</p>
    </Section>
    <Section id="deletion" title="Access and deletion">
      <p>Settings provides options to clear account content or delete the account. These operations remove the associated application database records and uploaded files. Local diagnostic logs, hosting logs, backups, and data previously sent to external providers require separate retention and deletion handling by the operator or provider.</p>
      <p>Contact the operator for data access, correction, export, or other privacy requests. <ContactDetails /></p>
    </Section>
  </article>;
}
