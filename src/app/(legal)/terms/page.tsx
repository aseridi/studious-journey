import type { Metadata } from 'next';
import { LAST_UPDATED, OPERATOR_NAME } from '@/lib/legal';
import { Section, ContactDetails, DeploymentNotice } from '../_components';
export const metadata: Metadata = {
    title: 'Terms of Use', description: 'Usage information for this StudyBuddy deployment.',
    alternates: { canonical: '/terms' },
};
export default function TermsPage() {
    return <article>
    <h1 className="text-3xl font-bold text-gray-900">Terms of Use</h1>
    <p className="mt-2 text-gray-500">Last updated {LAST_UPDATED}</p>
    <DeploymentNotice />
    <Section id="service" title="About this deployment">
      <p>StudyBuddy is an open-source study planner with AI-assisted chat, document analysis, and coursework reminders. This instance is managed by {OPERATOR_NAME}. Deployment-specific account, availability, and service policies are set by that operator.</p>
    </Section>
    <Section id="academic" title="Academic responsibility">
      <p>AI output may be inaccurate. Verify dates, explanations, and feedback against your course materials. You remain responsible for your work, deadlines, and compliance with your institution&apos;s rules on AI assistance.</p>
      <p>Upload only content you have permission to use and share with the configured external services. Do not attempt to access other users&apos; data, send abusive messages, or overwhelm paid services with automated requests.</p>
    </Section>
    <Section id="software" title="Software license and availability">
      <p>The source code is available under the MIT license. The software is provided as is, without warranty. Hosting, service costs, availability, and account access depend on the operator of this instance.</p>
      <p>The software license does not grant rights to course materials or content uploaded by users. Keep independent copies of important work.</p>
    </Section>
    <Section id="contact" title="Contact">
      <p><ContactDetails /></p>
    </Section>
  </article>;
}
