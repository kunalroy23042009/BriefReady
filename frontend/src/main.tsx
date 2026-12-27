import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, CheckCircle2, AlertCircle, Clipboard, FileText, Layers3, Sparkles, ShieldCheck } from 'lucide-react';
import './style.css';

type Item = { category: string; status: string; detail: string; evidence: string | null; reason: string; priority?: string; finding_id?: string; evidence_start?: number | null; evidence_end?: number | null };
type ChecklistItem = { task: string; source: string | null; status: string; completed: boolean };
type PriorityQuestion = { question: string; priority: string; reason: string };
type Result = {
  original_request: string; items: Item[]; confirmed: Item[]; unclear: Item[]; missing: Item[];
  questions: string[]; prioritized_questions?: PriorityQuestion[]; deliverables_checklist?: ChecklistItem[];
  draft_brief: string; completeness_score: number; evidence_coverage?: number; method: string;
  ai_provider?: string; ai_status?: string; scope_risks?: string[];
};
const sample = 'Build a modern website for our fitness studio with three pages: Home, Classes and Contact. Add a class booking form and make it mobile-friendly. We need it ASAP. We will provide the logo, but the website content is not decided yet.';
const API = import.meta.env.VITE_API_URL || '';

function App() {
  const [request, setRequest] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [brief, setBrief] = useState('');
  const [tab, setTab] = useState('all');
  const [error, setError] = useState('');
  const [done, setDone] = useState<number[]>([]);
  const [tasksDone, setTasksDone] = useState<number[]>([]);

  async function run() {
    setError('');
    try {
      const response = await fetch(API + '/api/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ request })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Analysis failed');
      setResult(data); setBrief(data.draft_brief); setDone([]); setTasksDone([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reach API.');
    }
  }
  async function copy(value: string) {
    try { await navigator.clipboard.writeText(value); }
    catch { setError('Clipboard unavailable; select and copy manually.'); }
  }
  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([brief], { type: 'text/markdown' }));
    a.download = 'briefready-project-brief.md'; a.click(); URL.revokeObjectURL(a.href);
  }

  const shown = result ? result.items.filter(item => tab === 'all' || item.status === tab) : [];
  const checklist = result?.deliverables_checklist || [];
  const priorityQuestions = result?.prioritized_questions || (result?.questions || []).map(question => ({ question, priority: 'medium', reason: 'Clarification' }));

  return <>
    <header><a className="brand"><span><Layers3 /></span>briefready</a><small><ShieldCheck size={14} /> Not saved by this demo</small></header>
    <main>
      <section className="hero">
        <label><Sparkles size={14} /> PROJECT CLARITY WORKSPACE</label>
        <h1>Good projects start<br /><em>with clear briefs.</em></h1>
        <p>Turn rough client requests into evidence-backed briefs, practical checklists, and the right questions to ask before kickoff.</p>
      </section>
      <section className="card">
        <div className="head"><div><small>STEP 01</small><h2>Start with the request</h2><p>Paste the client's message exactly as you received it.</p></div><button onClick={() => setRequest(sample)}>Use sample <ArrowRight size={14} /></button></div>
        <textarea value={request} onChange={e => setRequest(e.target.value)} placeholder="Paste the project request here..." maxLength={12000} />
        <div className="foot"><span>{request.length.toLocaleString()} / 12,000 characters</span><button className="primary" disabled={request.trim().length < 12} onClick={run}>Analyze request <ArrowRight size={15} /></button></div>
        {error && <p className="error">{error}</p>}
      </section>
      {result && <section className="results">
        <div className="head"><div><small>STEP 02</small><h2>Request analysis</h2><p>Every finding is linked to source wording or marked missing.</p></div><strong className="score">{result.evidence_coverage ?? result.completeness_score}%<small>evidence coverage</small></strong></div>
        <div className="stats">
          <div><CheckCircle2 /><b>{result.confirmed.length}</b><span>Confirmed</span></div>
          <div><AlertCircle /><b>{result.unclear.length}</b><span>Unclear</span></div>
          <div><Clipboard /><b>{result.missing.length}</b><span>Missing</span></div>
        </div>
        <div className="note"><ShieldCheck /><span>{result.method} {result.ai_provider ? ' · AI: ' + result.ai_provider : ''}{result.ai_status ? ' · ' + result.ai_status : ''}</span></div>
        {(result.scope_risks?.length || 0) > 0 && <div className="note"><AlertCircle /><span>High-priority scope risks: {result.scope_risks?.join(', ')}</span></div>}
        <div className="grid">
          <article className="card"><h3>Findings</h3>
            <div className="tabs">{['all', 'confirmed', 'unclear', 'missing'].map(t => <button className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
            {shown.map((item, i) => <div className="finding" key={i}><span className={'status ' + item.status}>{item.status}</span><small>{item.category}</small><p>{item.detail}</p>{item.evidence ? <><blockquote>“{item.evidence}”</blockquote><small>Source span: {item.evidence_start ?? '—'}–{item.evidence_end ?? '—'} · {item.finding_id || 'Evidence linked'}</small></> : <small>No supporting phrase in request</small>}<p className="reason">{item.reason}</p></div>)}
          </article>
          <article className="card"><h3>Original request</h3><p className="source">{result.original_request}</p><div className="note"><ShieldCheck /><span>Original wording is preserved for comparison.</span></div></article>
        </div>
        <section className="card brief">
          <div className="head"><div><small>STEP 03</small><h2>Deliverables checklist</h2><p>Only source-backed confirmed requirements become checklist items.</p></div><strong>{tasksDone.length}/{checklist.length} done</strong></div>
          {checklist.map((task, i) => <label className="question" key={i}><input type="checkbox" checked={tasksDone.includes(i)} onChange={e => setTasksDone(old => e.target.checked ? [...old, i] : old.filter(n => n !== i))} /><span>{task.task}{task.source && <small>Evidence: “{task.source}”</small>}{task.status === 'to_confirm' && <small>To be confirmed with client</small>}</span></label>)}
        </section>
        <section className="card brief">
          <div className="head"><div><small>STEP 04</small><h2>Build your project brief</h2><p>Edit the draft before sharing it.</p></div><div><button onClick={() => copy(brief)}><Clipboard size={14} /> Copy</button> <button className="primary" onClick={download}><FileText size={14} /> Export .md</button></div></div>
          <div className="grid">
            <textarea value={brief} onChange={e => setBrief(e.target.value)} />
            <div><h3>Prioritized client questions</h3><p>Resolve high-priority decisions before estimating or starting.</p>
              {priorityQuestions.map((item, i) => <label className="question" key={i}><input type="checkbox" checked={done.includes(i)} onChange={e => setDone(old => e.target.checked ? [...old, i] : old.filter(n => n !== i))} /><span><b>{item.priority.toUpperCase()}</b> · {item.question}<small>{item.reason}</small></span></label>)}
              <button onClick={() => copy(priorityQuestions.map((item, i) => (i + 1) + '. [' + item.priority.toUpperCase() + '] ' + item.question).join('\n'))}>Copy questions</button>
            </div>
          </div>
        </section>
      </section>}
      <section className="how"><small>THE WORKFLOW</small><h2>Clarity before commitment.</h2><div className="grid"><div><b>01</b><h3>Extract what is said</h3><p>Explicit features, platforms, dates, and constraints stay linked to source wording.</p></div><div><b>02</b><h3>Spot what is unclear</h3><p>Vague terms become decisions, not silent assumptions.</p></div><div><b>03</b><h3>Ask before you build</h3><p>Missing details become prioritized questions and an editable brief.</p></div></div></section>
      <footer>briefready · Evidence-first project planning · Human review required</footer>
    </main>
  </>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
