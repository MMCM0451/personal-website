import Link from 'next/link'
import { notFound } from 'next/navigation'
import { authenticationReady, inVisitorView, signedInOwner } from '@/lib/observatory/auth'
import { backendFetch } from '@/lib/observatory/backend'
import SignIn from '../sign-in'
import Dashboard from '../workspace'
import Library from '../library'
import '../observatory.css'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Observatory · Max Ma', robots: { index: false, follow: false } }

const views = [
  ['all', 'Overview'], ['ventures', 'Venture'], ['ai', 'AI'],
  ['timeline', 'Timeline'], ['sources', 'Sources'], ['library', 'Research library'],
]

function VisitorView({ leave = false }: { leave?: boolean }) {
  return <form action="/api/observatory/visitor-view" method="post">
    <button className="observatory-view-button" name="mode" value={leave ? 'leave' : 'enter'}>
      {leave ? 'Return to private workspace' : 'View public site'}
    </button>
  </form>
}

type PageProps = {
  params: Promise<{ view?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Observatory({ params, searchParams }: PageProps) {
  const [owner, preview, query] = await Promise.all([signedInOwner(), inVisitorView(), searchParams])
  if (!owner || preview) {
    return <section className="observatory page-wide">
      <p className="kicker">PRIVATE RESEARCH</p><h1>Observatory<span>.</span></h1>
      <p className="observatory-intro">Follow what changes in Venture, AI, and the fields that matter to you. Read the evidence, explore the history, and decide what deserves a closer look.</p>
      <div className="observatory-entry">
        <h2>Your research, in one place.</h2><p>Sign in to open your private workspace.</p>
        {query.error && !preview && <p role="alert">{query.error === 'AccessDenied'
          ? 'This Google account does not have access.' : 'Sign-in could not be completed.'}</p>}
        {authenticationReady() ? <SignIn/> : <p role="status">Owner sign-in is being configured. Research remains private.</p>}
      </div>
      <Link className="text-link" href="/">Back to Max Ma ↗</Link>
      {owner && preview && <aside className="observatory-preview"><span>Visitor preview</span><VisitorView leave/></aside>}
    </section>
  }
  const { view = [] } = await params
  const section = view[0] ?? 'all'
  if (view.length > 1 || !views.some(([key]) => key === section)) notFound()
  return <section className="observatory page-wide">
    <div className="observatory-heading">
      <div><p className="kicker">PRIVATE RESEARCH WORKSPACE</p><h1>Observatory<span>.</span></h1></div>
      <div className="observatory-controls"><VisitorView/><SignIn signedIn/></div>
    </div>
    <nav className="observatory-nav" aria-label="Observatory views">
      {views.map(([key, label]) => <Link key={key} href={key === 'all' ? '/observatory' : '/observatory/' + key}
        aria-current={section === key ? 'page' : undefined}>{label}</Link>)}
    </nav>
    {section === 'library' ? <Library query={query}/> : <ResearchView section={section} query={query}/>}
  </section>
}

async function ResearchView({ section, query }: { section: string; query: Awaited<PageProps['searchParams']> }) {
  const filters = new URLSearchParams()
  if (section === 'ventures' || section === 'ai') filters.set('topic', section)
  for (const key of ['mode', 'cutoff', 'start', 'end', 'q', 'offset', 'since']) {
    const value = query[key]
    if (typeof value === 'string') filters.set(key, value)
  }
  try {
    const responses = await Promise.all([backendFetch('/v1/observatory?' + filters), backendFetch('/v1/state')])
    if (responses.some(response => !response.ok)) throw new Error('Research unavailable')
    const [data, state] = await Promise.all(responses.map(response => response.json()))
    return <Dashboard key={section + filters.toString()} section={section} initial={data} research={state} filters={Object.fromEntries(filters)}/>
  } catch {
    return <div className="observatory-entry" role="status"><h2>Research is temporarily unavailable.</h2><p>Try again shortly.</p></div>
  }
}
