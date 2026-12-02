import Link from 'next/link'
import { backendFetch } from '@/lib/observatory/backend'

const sections = {
  companies: 'Companies', fundingEvents: 'Funding', ideas: 'Ideas & experiments',
  patternReports: 'Patterns', briefs: 'Briefs', decisions: 'Decisions',
  documents: 'Documents', runs: 'Collection history', profile: 'Research profile',
}
type Group = keyof typeof sections
const recordKinds: Record<Exclude<Group, 'documents'>, string> = {
  companies: 'company', fundingEvents: 'funding-event', ideas: 'idea', patternReports: 'pattern-report',
  briefs: 'brief', decisions: 'decision', runs: 'run', profile: 'profile',
}
type Value = string | number | boolean | null | Value[] | { [key: string]: Value }
type Row = { [key: string]: Value }
type Query = Record<string, string | string[] | undefined>
const pageSize = 25

function label(key: string) {
  const words = key.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

function Fields({ value }: { value: Value }) {
  if (value === null || value === '') return <span>Unrecorded</span>
  if (typeof value === 'string' && /^https?:\/\//i.test(value)) {
    return <a href={value} rel="noreferrer" target="_blank">{value}</a>
  }
  if (Array.isArray(value)) return value.length ? <ul>{value.map((item, i) =>
    <li key={i}><Fields value={item}/></li>)}</ul> : <span>None recorded</span>
  if (typeof value === 'object') return <dl>{Object.entries(value).map(([field, item]) =>
    <div key={field}><dt>{label(field)}</dt><dd><Fields value={item}/></dd></div>)}</dl>
  return <>{String(value)}</>
}

function libraryUrl(group: Group, q = '', page = 1, record?: string) {
  const params = new URLSearchParams({ group })
  if (q) params.set('q', q)
  if (page > 1) params.set('page', String(page))
  if (record) params.set('record', record)
  return '/observatory/library?' + params
}

async function getRows(group: Group, q: string, page: number) {
  const offset = (page - 1) * pageSize
  const params = new URLSearchParams({
    kind: group === 'documents' ? 'document' : recordKinds[group], q, offset: String(offset), limit: String(pageSize),
  })
  const records = await backendFetch((group === 'documents' ? '/v1/records?' : '/v1/library?') + params)
  if (records.ok) {
    const result: { total: number; records: Row[] } = await records.json()
    return { total: result.total, rows: result.records }
  }
  // The read-only October deployment predates the paginated library endpoint.
  if (group === 'documents' || records.status !== 404) throw new Error('Library unavailable')
  const response = await backendFetch('/v1/state')
  if (!response.ok) throw new Error('Library unavailable')
  const state = await response.json()
  const section: Row[] = group === 'profile' ? [state.profile] : state[group]
  const matches = section.filter(row => !q || JSON.stringify(row).toLowerCase().includes(q.toLowerCase()))
  return { total: matches.length, rows: matches.slice(offset, offset + pageSize) }
}

async function DocumentDetails({ id }: { id: string }) {
  const response = await backendFetch('/v1/action', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'get_pipeline_record', args: { id } }),
  })
  if (!response.ok) return <p role="status">This document could not be loaded.</p>
  const record: Row = await response.json()
  return <article className="research-library-record"><h3>{String(record.title ?? 'Document')}</h3>
    <Fields value={record}/></article>
}

export default async function Library({ query }: { query: Query }) {
  const group: Group = typeof query.group === 'string' && Object.hasOwn(sections, query.group)
    ? query.group as Group : 'companies'
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 200) : ''
  const page = Math.min(4000, Math.max(1, parseInt(String(query.page), 10) || 1))
  const record = group === 'documents' && typeof query.record === 'string' ? query.record : ''
  let results
  try { results = await getRows(group, q, page) } catch {
    return <p role="status">The research library is temporarily unavailable.</p>
  }
  const { rows, total } = results
  return <div className="research-library">
    <h2>Research library</h2>
    <nav className="research-library-groups" aria-label="Library collections">
      {Object.entries(sections).map(([key, name]) => <Link key={key} href={libraryUrl(key as Group)}
        aria-current={key === group ? 'page' : undefined}>{name}</Link>)}
    </nav>
    <form className="observatory-filters" action="/observatory/library">
      <input type="hidden" name="group" value={group}/>
      <label>Search {sections[group].toLowerCase()}<input type="search" name="q" defaultValue={q}/></label>
      <button type="submit" className="observatory-button">Search</button>
    </form>
    {record && <><Link href={libraryUrl(group, q, page)}>Back to document list</Link><DocumentDetails id={record}/></>}
    {!record && <><p>{rows.length ? `${(page-1)*pageSize+1}–${Math.min(page*pageSize,total)} of ${total}` : total ? 'No records on this page' : 'No matching records'}</p>
      {rows.map((row, i) => {
        const title = String(row.title || row.name || row.companyName || row.ideaId || row.startedAt || (group === 'profile' ? 'Owner preferences' : row.id))
        const summary = row.summary || row.thesis || row.amount || row.status
        if (group === 'documents') return <article className="research-library-record" key={String(row.id)}>
          <Link href={libraryUrl(group, q, page, String(row.id))}>{title}</Link></article>
        return <details className="research-library-record" key={String(row.id ?? i)}>
          <summary><strong>{title}</strong>{typeof summary === 'string' && <span>{summary}</span>}</summary>
          <Fields value={row}/>
        </details>
      })}
      <nav aria-label="Library pages" className="research-library-groups">
        {page > 1 && <Link href={libraryUrl(group, q, page-1)}>Previous</Link>}
        {page * pageSize < total && <Link href={libraryUrl(group, q, page+1)}>Next</Link>}
      </nav></>}
  </div>
}
