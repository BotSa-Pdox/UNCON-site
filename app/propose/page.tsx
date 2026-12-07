import { PublicShell } from '@/components/site-shell'
import { ProposalForm } from '@/components/proposal-form'

export const metadata = { title: 'Submit a Project Proposal', description: 'Have a vision for your community? Share your project idea with UNCON.', alternates: { canonical: '/propose' } }

export default function ProposePage() {
  return <PublicShell><main id="main">
    <section className="page-hero"><div className="wrap"><p className="eyebrow">Share your vision</p><h1>Submit a project proposal</h1><p>Have an idea that could help a community in Nepal? Tell us about it. Every proposal is read by our team.</p></div></section>
    <section className="section"><div className="wrap proposal-layout">
      <aside className="proposal-aside"><h2>What happens next</h2>
        <ol><li><strong>You send your idea.</strong> Fill in the form; only the basics are required.</li><li><strong>We review it.</strong> Our team reads every proposal and may reach out with questions.</li><li><strong>We get back to you.</strong> If it fits our work, we will talk about how to move forward together.</li></ol>
        <p className="proposal-note">Anyone with a vision is welcome to submit, whether you are an individual, a student group or an organization.</p></aside>
      <ProposalForm />
    </div></section>
  </main></PublicShell>
}
