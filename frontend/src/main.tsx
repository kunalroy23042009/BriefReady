import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AlertTriangle, ArrowRight, CheckCircle2, Clipboard, FileText, Layers3, ShieldCheck, Sparkles } from 'lucide-react';
import './style.css';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import type { User } from '@supabase/supabase-js';

type Finding = { category:string; status:string; detail:string; evidence:string|null; reason:string; priority?:string; finding_id?:string; evidence_start?:number|null; evidence_end?:number|null };
type Question = { question:string; priority:string; reason:string; source?:string|null };
type Risk = { risk:string; severity:string; impact:string; recommendation:string; source:string|null; finding_id:string };
type Task = { task:string; status:string; source:string|null; finding_id:string; acceptance_criteria:string[]; completed:boolean };
type Result = { original_request:string; items:Finding[]; confirmed:Finding[]; unclear:Finding[]; missing:Finding[]; contradictions:{category:string;detail:string;evidence:string[];reason:string;priority:string}[]; questions:string[]; prioritized_questions:Question[]; deliverables_checklist:Task[]; project_blueprint:{tasks:Task[];milestones:{name:string;exit_criteria:string}[];unresolved_decisions:{decision:string;status:string;question:string}[]}; draft_brief:string; evidence_coverage:number; method:string; ai_provider?:string; ai_status?:string; scope_risks:{level:string;score:number;items:Risk[]} };
type Compare = { added:{requirement:string;evidence:string}[]; retained:{requirement:string;evidence:string}[]; not_repeated_in_new_request:{requirement:string;evidence:string}[]; change_risk:string; recommendation:string; notice:string };
const sample='Build a modern website for our fitness studio with three pages: Home, Classes and Contact. Add a class booking form and make it mobile-friendly. We need it ASAP. We will provide the logo, but the website content is not decided yet.';
const API=import.meta.env.VITE_API_URL||'';
const GOOGLE_OAUTH_ENABLED=import.meta.env.VITE_GOOGLE_OAUTH_ENABLED==='true';
const AUTH_REDIRECT_URL=new URL('/',window.location.origin).toString();
function validateNewPassword(value:string){if(value.length<12)return 'Use at least 12 characters for a stronger password.';if(!/[a-z]/.test(value)||!/[A-Z]/.test(value)||!/[0-9]/.test(value))return 'Include an uppercase letter, a lowercase letter and a number.';return '';}
function authErrorMessage(value:string){const normalized=value.toLowerCase().replace(/[_-]/g,' ');if(normalized.includes('invalid login credentials')||normalized.includes('invalid credentials'))return 'Email or password is incorrect. If you forgot your password, use Forgot password to reset it.';if(normalized.includes('email not confirmed'))return 'Please verify your email address using the latest confirmation email before signing in.';if(normalized.includes('user already registered')||normalized.includes('already exists'))return 'An account already exists for this email. Sign in or reset your password.';if(normalized.includes('oauth state parameter missing'))return 'The Google sign-in session expired before it could finish. Please try again in the same browser.';if(normalized.includes('access denied'))return 'Google sign-in was cancelled or denied. Please try again.';return value.replace(/[_-]/g,' ');}

function AppContent({ user, accessToken }: { user: User; accessToken: string }){
 const [request,setRequest]=useState(''); const [result,setResult]=useState<Result|null>(null);
 const [brief,setBrief]=useState(''); const [tab,setTab]=useState('all'); const [error,setError]=useState(''); const [selectedEvidence,setSelectedEvidence]=useState<string|null>(null); const [clarificationMessage,setClarificationMessage]=useState('');
 const [approved,setApproved]=useState(''); const [approvedAt,setApprovedAt]=useState(''); const [change,setChange]=useState(''); const [comparison,setComparison]=useState<Compare|null>(null);
 const [loading,setLoading]=useState(false); const [completed,setCompleted]=useState<number[]>([]);
 const [answers,setAnswers]=useState<Record<number,string>>({});
 const [versions,setVersions]=useState<{label:string;brief:string;time:string}[]>([]);
 const [projectId,setProjectId]=useState<string|null>(null); const [workspaceName,setWorkspaceName]=useState('My BriefReady Workspace'); const [briefId,setBriefId]=useState<string|null>(null); const [approvalId,setApprovalId]=useState<string|null>(null); const [versionNumber,setVersionNumber]=useState(1); const [questionIds,setQuestionIds]=useState<string[]>([]); const [taskIds,setTaskIds]=useState<string[]>([]);
 useEffect(() => {
  let active=true;
  async function restoreWorkspace(){
   const {data:project,error:projectError}=await supabase.from('projects').select('id,name').order('created_at',{ascending:true}).limit(1).maybeSingle();
   if(!active||projectError||!project?.id) return;
   const id=project.id; setProjectId(id); setWorkspaceName(project.name||'My BriefReady Workspace');
   const [analysisResult,briefResult,requestResult,comparisonResult]=await Promise.all([
    supabase.from('analyses').select('result').eq('project_id',id).order('created_at',{ascending:false}).limit(1).maybeSingle(),
    supabase.from('briefs').select('id,content,current_version').eq('project_id',id).order('updated_at',{ascending:false}).limit(1).maybeSingle(),
    supabase.from('client_requests').select('source_text').eq('project_id',id).eq('title','Client request').order('created_at',{ascending:false}).limit(1).maybeSingle(),
    supabase.from('scope_comparisons').select('result').eq('project_id',id).order('created_at',{ascending:false}).limit(1).maybeSingle()
   ]);
   if(!active) return;
   const latestBriefId=briefResult.data?.id;
   const [taskResult,questionResult]=latestBriefId?await Promise.all([
    supabase.from('project_tasks').select('id,position,status').eq('project_id',id).eq('brief_id',latestBriefId).order('position'),
    supabase.from('clarification_questions').select('id').eq('project_id',id).eq('brief_id',latestBriefId).order('created_at')
   ]):[{data:[]},{data:[]}];
   const latestQuestionIds=(questionResult.data||[]).map((q:any)=>q.id);
   const answerResult=latestQuestionIds.length?await supabase.from('clarification_answers').select('question_id,answer').eq('project_id',id).in('question_id',latestQuestionIds).order('created_at'):{data:[]};
   if(analysisResult.data?.result){const restored=analysisResult.data.result as Result;setResult(restored);setClarificationMessage('Hi! Before I begin, could you please clarify the following points?\n\n'+(restored.prioritized_questions||[]).map((q,i)=>(i+1)+'. '+q.question).join('\n')+'\n\nThanks!');}
   if(briefResult.data){setBriefId(briefResult.data.id);setBrief(briefResult.data.content);setVersionNumber(briefResult.data.current_version||1);}
   if(requestResult.data?.source_text) setRequest(requestResult.data.source_text);
   if(taskResult.data){const rows=[...taskResult.data].sort((a:any,b:any)=>a.position-b.position);setTaskIds(rows.map((x:any)=>x.id));setCompleted(rows.map((x:any,i:number)=>x.status==='done'?i:-1).filter((i:number)=>i>=0));}
   if(questionResult.data){setQuestionIds(questionResult.data.map((x:any)=>x.id));if(answerResult.data){const restored:Record<number,string>={};questionResult.data.forEach((q:any,i:number)=>{const answer=[...answerResult.data].reverse().find((a:any)=>a.question_id===q.id);if(answer) restored[i]=answer.answer;});setAnswers(restored);}}
   if(comparisonResult.data?.result) setComparison(comparisonResult.data.result as Compare);
   if(briefResult.data?.id){
    const {data:versionsData}=await supabase.from('brief_versions').select('version_number,content,created_at').eq('brief_id',briefResult.data.id).order('version_number');
    if(active&&versionsData) setVersions(versionsData.map((v:any)=>({label:'Version '+v.version_number,brief:v.content,time:new Date(v.created_at).toLocaleString()})));
    const {data:approval}=await supabase.from('scope_approvals').select('id,version_number,approved_at').eq('brief_id',briefResult.data.id).order('approved_at',{ascending:false}).limit(1).maybeSingle();
    if(active&&approval){
     setApprovalId(approval.id);setApprovedAt(new Date(approval.approved_at).toLocaleString());
     const {data:approvedVersion}=await supabase.from('brief_versions').select('content').eq('brief_id',briefResult.data.id).eq('version_number',approval.version_number).maybeSingle();
     if(active&&approvedVersion) setApproved(approvedVersion.content);
    }
   }
  }
  restoreWorkspace();
  return ()=>{active=false;};
 }, [user.id]);
 async function analyze(){
  setError('');setLoading(true);
  try{const response=await fetch(API+'/api/analyze',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${accessToken}`},body:JSON.stringify({request})});const data=await response.json();if(!response.ok)throw new Error(typeof data.detail==='string'?data.detail:'Analysis failed');if(!data.project_blueprint||!data.scope_risks||!Array.isArray(data.scope_risks.items)||!Array.isArray(data.contradictions))throw new Error('The backend is still updating to the latest BriefReady version. Please retry shortly.');let activeProjectId=projectId;
   if(!activeProjectId){
    const {data:project,error:projectError}=await supabase.from('projects').insert({owner_id:user.id,name:'My BriefReady Workspace',description:'Personal workspace for client requests, evidence-backed briefs and scope reviews.'}).select('id').single();
    if(projectError) throw projectError;
    activeProjectId=project.id; setProjectId(project.id);
   }
   const {data:requestRow,error:requestError}=await supabase.from('client_requests').insert({project_id:activeProjectId,created_by:user.id,title:'Client request',source_text:request,source_type:'pasted_text'}).select('id').single();
   if(requestError) throw requestError;
   const {error:analysisError}=await supabase.from('analyses').insert({project_id:activeProjectId,request_id:requestRow.id,created_by:user.id,analyzer_version:'1.1.0',result:data});
   if(analysisError) throw analysisError;
   const {data:briefRow,error:briefError}=await supabase.from('briefs').insert({project_id:activeProjectId,request_id:requestRow.id,created_by:user.id,title:'Project brief',content:data.draft_brief,status:'draft'}).select('id').single();
   if(briefError) throw briefError;
   setBriefId(briefRow.id); setVersionNumber(1); setApprovalId(null);
   const {error:initialVersionError}=await supabase.from('brief_versions').insert({project_id:activeProjectId,brief_id:briefRow.id,version_number:1,content:data.draft_brief,change_note:'Initial generated brief',created_by:user.id});
   if(initialVersionError) throw initialVersionError;
   const questionRows=(data.prioritized_questions||[]).map((q:any)=>({project_id:activeProjectId,brief_id:briefRow.id,question:q.question,priority:q.priority||'medium',reason:q.reason||null,created_by:user.id}));
   if(questionRows.length){const {data:storedQuestions,error:questionError}=await supabase.from('clarification_questions').insert(questionRows).select('id');if(questionError) throw questionError;setQuestionIds((storedQuestions||[]).map((x:any)=>x.id));}else setQuestionIds([]);
   const taskRows=(data.project_blueprint.tasks||[]).map((task:any,index:number)=>({project_id:activeProjectId,brief_id:briefRow.id,title:task.task,status:'todo',source_evidence:task.source||null,acceptance_criteria:task.acceptance_criteria||[],position:index,created_by:user.id}));
   if(taskRows.length){const {data:storedTasks,error:taskError}=await supabase.from('project_tasks').insert(taskRows).select('id,position');if(taskError) throw taskError;setTaskIds((storedTasks||[]).sort((a:any,b:any)=>a.position-b.position).map((x:any)=>x.id));}else setTaskIds([]);
   setResult(data);setSelectedEvidence(null);setClarificationMessage('Hi! Before I begin, could you please clarify the following points?\n\n'+(data.prioritized_questions||[]).map((q:any,i:number)=>(i+1)+'. '+q.question).join('\n')+'\n\nThanks!');setBrief(data.draft_brief);setCompleted([]);setAnswers({});setVersions([]);setApproved('');setApprovedAt('');setComparison(null);}
  catch(e){setError((e as {message?:string})?.message||'Could not reach API.');}finally{setLoading(false);}
 }
 async function compare(){
  setError('');setLoading(true);
  try{const response=await fetch(API+'/api/compare-scope',{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${accessToken}`},body:JSON.stringify({approved_brief:approved,new_request:change})});const data=await response.json();if(!response.ok)throw new Error(typeof data.detail==='string'?data.detail:'Scope comparison failed. Check the text length.');if(projectId){
    const {data:requestRow,error:requestError}=await supabase.from('client_requests').insert({project_id:projectId,created_by:user.id,title:'Scope change request',source_text:change,source_type:'pasted_text'}).select('id').single();
    if(requestError) throw requestError;
    const {error:saveError}=await supabase.from('scope_comparisons').insert({project_id:projectId,approval_id:approvalId,new_request_id:requestRow.id,created_by:user.id,result:data});
    if(saveError) throw saveError;
   }
   setComparison(data);}
  catch(e){setError((e as {message?:string})?.message||'Could not compare scope.');}finally{setLoading(false);}
 }
 async function saveVersion(){
  const next=versionNumber+1;
  if(briefId&&projectId){
   const {error}=await supabase.from('brief_versions').insert({project_id:projectId,brief_id:briefId,version_number:next,content:brief,change_note:'Manual save',created_by:user.id});
   if(error){setError(error.message);return;}
   const {error:updateError}=await supabase.from('briefs').update({content:brief,current_version:next,updated_at:new Date().toISOString()}).eq('id',briefId);
   if(updateError){setError(updateError.message);return;}
  }
  setVersionNumber(next);setVersions(v=>[...v,{label:'Version '+next,brief,time:new Date().toLocaleString()}]);
 }
 async function approveBaseline(){
  if(!briefId||!projectId){setError('Analyze a request and save its brief before approving a baseline.');return;}
  const next=versionNumber+1;
  const {error:versionError}=await supabase.from('brief_versions').insert({project_id:projectId,brief_id:briefId,version_number:next,content:brief,change_note:'Approved scope baseline',created_by:user.id});
  if(versionError){setError(versionError.message);return;}
  const {error:updateError}=await supabase.from('briefs').update({content:brief,status:'approved',current_version:next,updated_at:new Date().toISOString()}).eq('id',briefId);
  if(updateError){setError(updateError.message);return;}
  const {data,error}=await supabase.from('scope_approvals').insert({project_id:projectId,brief_id:briefId,version_number:next,approved_by:user.id,approval_note:'Approved in BriefReady'}).select('id').single();
  if(error){setError(error.message);return;}
  setVersionNumber(next);setVersions(v=>[...v,{label:'Version '+next,brief,time:new Date().toLocaleString()}]);
  setApprovalId(data.id);setApproved(brief);setApprovedAt(new Date().toLocaleString());setComparison(null);
 }
  async function copy(value:string){try{await navigator.clipboard.writeText(value);}catch{setError('Clipboard unavailable; select and copy manually.');}}
 function download(){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([brief],{type:'text/markdown'}));a.href=url;a.download='briefready-project-brief.md';a.click();URL.revokeObjectURL(url);}
 const shown=result?result.items.filter(x=>tab==='all'||x.status===tab):[];
 return <>
 <header><a className="brand"><span><Layers3/></span>briefready</a><small><ShieldCheck size={14}/> {workspaceName} · cloud workspace</small></header>
 <main>
  <section className="hero"><label><Sparkles size={14}/> PROJECT CLARITY WORKSPACE</label><h1>Good projects start<br/><em>with clear briefs.</em></h1><p>Turn messy client requests into traceable requirements, scope risks, project plans and change reviews.</p></section>
  <section className="card"><div className="head"><div><small>STEP 01</small><h2>Start with the request</h2><p>Paste the client's message exactly as received.</p></div><button onClick={()=>setRequest(sample)}>Use sample <ArrowRight size={14}/></button></div>
   <textarea value={request} onChange={e=>setRequest(e.target.value)} placeholder="Paste the project request here..." maxLength={12000}/><div className="foot"><span>{request.length.toLocaleString()} / 12,000 characters</span><button className="primary" disabled={request.trim().length<12||loading} onClick={analyze}>{loading?'Analyzing...':'Analyze request'} <ArrowRight size={15}/></button></div>{error&&<p className="error">{error}</p>}
  </section>
  {result&&<>
   <section className="results">
    <div className="head"><div><small>STEP 02</small><h2>Evidence and scope analysis</h2><p>Confirmed facts remain source-backed. Unknowns stay unresolved.</p></div><strong className="score">{result.evidence_coverage}%<small>evidence coverage</small></strong></div>
    <div className="stats"><div><CheckCircle2/><b>{result.confirmed.length}</b><span>Confirmed</span></div><div><AlertTriangle/><b>{result.unclear.length}</b><span>Unclear</span></div><div><Clipboard/><b>{result.missing.length}</b><span>Missing</span></div></div>
    <div className="note"><ShieldCheck/><span>{result.method} {result.ai_provider?' · AI: '+result.ai_provider:''} {result.ai_status||''}</span></div>
    <div className="risk-summary"><b>Scope risk: {result.scope_risks.level.toUpperCase()}</b><span>Risk points: {result.scope_risks.score}</span></div><div className="uncertainty-radar card"><small>UNCERTAINTY RADAR</small><h3>What still needs a decision?</h3><div className="radar-bars"><p>Unclear wording <b>{result.unclear.length}</b></p><p>Missing decisions <b>{result.missing.length}</b></p><p>Potential conflicts <b>{result.contradictions.length}</b></p></div><small>Counts are unresolved signals, not a probability score.</small></div>
    {result.scope_risks.items.map((risk,i)=><div className="risk" key={i}><span className={'status '+risk.severity}>{risk.severity}</span><b>{risk.risk}</b><p>{risk.impact}</p><small>Action: {risk.recommendation}</small>{risk.source&&<blockquote>“{risk.source}”</blockquote>}</div>)}
    {result.contradictions.length>0&&<div className="card conflict"><h3><AlertTriangle size={16}/> Potential contradictions</h3>{result.contradictions.map((x,i)=><p key={i}><b>{x.category}:</b> {x.detail}<small>Ask: {x.reason}</small></p>)}</div>}
    <div className="grid">
     <article className="card"><h3>Findings</h3><div className="tabs">{['all','confirmed','unclear','missing'].map(t=><button className={tab===t?'active':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
      {shown.map((item,i)=><div className={'finding '+(selectedEvidence===item.finding_id?'finding-selected':'')} key={item.finding_id||i} onClick={()=>setSelectedEvidence(item.finding_id||null)} role="button" tabIndex={0}><span className={'status '+item.status}>{item.status}</span><small>{item.category}</small><p>{item.detail}</p>{item.evidence?<><blockquote>“{item.evidence}”</blockquote><small>Source span: {item.evidence_start??'—'}–{item.evidence_end??'—'} · {item.finding_id}</small></>:<small>No supporting phrase in request</small>}<p className="reason">{item.reason}</p></div>)}
     </article>
     <article className="card"><h3>Original request</h3><p className="source">{(()=>{const item=result.items.find(x=>x.finding_id===selectedEvidence);const start=item?.evidence_start;const end=item?.evidence_end;if(start==null||end==null||end<=start)return <>{result.original_request}</>;return <>{result.original_request.slice(0,start)}<mark className="evidence-highlight">{result.original_request.slice(start,end)}</mark>{result.original_request.slice(end)}</>;})()}</p><div className="note"><ShieldCheck/><span>{selectedEvidence?'Selected finding evidence is highlighted.':'Select a finding to highlight its exact source phrase.'}</span></div></article>
    </div>
   </section>
   <section className="card brief"><div className="head"><div><small>STEP 03</small><h2>Project blueprint</h2><p>Source-backed work plus unresolved decisions.</p></div><strong>{completed.length}/{result.project_blueprint.tasks.length} done</strong></div>
    {result.project_blueprint.tasks.map((task,i)=><label className="question" key={task.finding_id}><input type="checkbox" checked={completed.includes(i)} onChange={async e=>{setCompleted(old=>e.target.checked?[...old,i]:old.filter(n=>n!==i));const id=taskIds[i];if(id) await supabase.from('project_tasks').update({status:e.target.checked?'done':'todo',updated_at:new Date().toISOString()}).eq('id',id);}}/><span>{task.task}<small>{task.status.toUpperCase()} · {task.source?'Evidence: “'+task.source+'”':'To be confirmed'}</small>{task.acceptance_criteria.map((x,j)=><small key={j}>Acceptance: {x}</small>)}</span></label>)}
    <h3>Milestones</h3>{result.project_blueprint.milestones.map((m,i)=><div className="milestone" key={m.name}><b>{i+1}. {m.name}</b><p>{m.exit_criteria}</p></div>)}
    <h3>Unresolved decisions</h3>{result.project_blueprint.unresolved_decisions.map((d,i)=><div className="question" key={i}><span><b>TO BE CONFIRMED · {d.decision}</b><small>{d.question}</small></span></div>)}
   </section>
   <section className="card brief"><div className="head"><div><small>STEP 04</small><h2>Editable project brief</h2><p>Review, edit, copy or export before sharing.</p></div><div><button onClick={saveVersion}><FileText size={14}/> Save version</button> <button onClick={()=>copy(brief)}><Clipboard size={14}/> Copy</button> <button className="primary" onClick={download}><FileText size={14}/> Export .md</button> <button onClick={()=>window.print()}><FileText size={14}/> Print / Save PDF</button></div></div>
    <div className="grid"><textarea value={brief} onChange={e=>setBrief(e.target.value)}/><div><h3>Prioritized client questions</h3><label className="field-label">Editable clarification message</label><textarea value={clarificationMessage} onChange={e=>setClarificationMessage(e.target.value)} rows={6}/><button onClick={()=>copy(clarificationMessage)}><Clipboard size={14}/> Copy client message</button>{result.prioritized_questions.map((q,i)=><div className="question" key={i}><span><b>{({high:'CRITICAL',medium:'IMPORTANT',low:'OPTIONAL'} as Record<string,string>)[q.priority]||q.priority.toUpperCase()}</b> · {q.question}<small>{q.reason}</small><textarea className="answer-input" value={answers[i]||''} onChange={e=>setAnswers(old=>({...old,[i]:e.target.value}))} onBlur={async e=>{const questionId=questionIds[i];const answer=e.target.value.trim();if(questionId&&answer) await supabase.from('clarification_answers').insert({project_id:projectId,question_id:questionId,answer,answered_by:user.id});}} placeholder="Record the client's answer (optional)..."/></span></div>)}<button onClick={()=>copy(result.prioritized_questions.map((q,i)=>(i+1)+'. ['+q.priority.toUpperCase()+'] '+q.question+(answers[i]?.trim()?'\nAnswer: '+answers[i].trim():'')).join('\n\n'))}>Copy questions + answers</button>{versions.length>0&&<div className="version-history"><h3>Brief versions</h3>{versions.map((v,i)=><div className="question" key={i}><span><b>{v.label}</b><small>{v.time}</small></span><button onClick={()=>setBrief(v.brief)}>Restore</button></div>)}</div>}</div></div>
   </section>
   <section className="card brief"><div><small>STEP 05</small><h2>Scope change radar</h2><p>Compare a later client message with the approved brief before accepting new work.</p></div>
    <div className="approval-bar"><b>{approvedAt?'Approved baseline captured':'No approved baseline yet'}</b><span>{approvedAt||'Review the editable brief above, then explicitly approve it here.'}</span></div><button onClick={()=>{setApproved(brief);setApprovedAt('');setComparison(null);}}>Use current draft as baseline text</button> <button className="primary" disabled={approved.trim().length<12} onClick={approveBaseline}>Confirm baseline approval</button><label className="field-label">Approved baseline brief</label><textarea value={approved} onChange={e=>{setApproved(e.target.value);setApprovedAt('');setComparison(null);}} placeholder="Approve the reviewed brief above, or paste an existing approved scope..."/>
    <label className="field-label">New client request / change</label><textarea value={change} onChange={e=>setChange(e.target.value)} placeholder="Paste the new request or change..."/>
    <button className="primary" disabled={!approvedAt||approved.trim().length<12||change.trim().length<12||loading} onClick={compare}>{loading?'Comparing...':'Compare against approved scope'}</button>
    {comparison&&<div className="comparison"><div className="risk-summary"><b>Change risk: {comparison.change_risk.toUpperCase()}</b></div><h3>Newly detected items ({comparison.added.length})</h3>{comparison.added.map((x,i)=><p key={i}>+ {x.requirement}<small>Evidence: “{x.evidence}”</small></p>)}<h3>Retained items ({comparison.retained.length})</h3>{comparison.retained.map((x,i)=><p key={i}>✓ {x.requirement}</p>)}<h3>Not repeated in new message ({comparison.not_repeated_in_new_request.length})</h3>{comparison.not_repeated_in_new_request.map((x,i)=><p key={i}>? {x.requirement}</p>)}<div className="note">{comparison.recommendation} {comparison.notice}</div></div>}
   </section>
  </>}
  <section className="how"><small>THE WORKFLOW</small><h2>Clarity before commitment.</h2><div className="grid"><div><b>01</b><h3>Extract what is said</h3><p>Each finding is linked to exact source wording.</p></div><div><b>02</b><h3>Find risk and conflict</h3><p>Vague terms, missing decisions and contradictions become visible.</p></div><div><b>03</b><h3>Protect approved scope</h3><p>Build a project blueprint and compare later changes.</p></div></div></section>
  <footer>briefready · Evidence-first project planning · Human review required</footer>
 </main></>;
}
function AuthGate(){
 const [session,setSession]=useState<any>(null);
 const [sessionLoading,setSessionLoading]=useState(true);
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [mode,setMode]=useState<'signin'|'signup'|'reset'|'recovery'>('signin');
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [notice,setNotice]=useState('');
 const [showPassword,setShowPassword]=useState(false);
 const [authEvent,setAuthEvent]=useState('');

 useEffect(()=>{
  let alive=true;
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,next)=>{
   if(!alive)return;
   setSession(next);
   if(event==='PASSWORD_RECOVERY'){setMode('recovery');setPassword('');setNotice('Choose a new password for your account.');}
   if(event==='SIGNED_IN'){setMessage('');setNotice('You are securely signed in.');}
   if(event==='TOKEN_REFRESHED'){setAuthEvent('Your secure session was refreshed.');}
   if(event==='SIGNED_OUT'){setAuthEvent('');}
   if(event==='USER_UPDATED'){setNotice('Your account details were updated.');}
  });
  supabase.auth.getSession().then(({data,error})=>{
   if(!alive)return;
   if(error)setMessage(error.message);
   setSession(data.session);
   setSessionLoading(false);
  }).catch(err=>{
   if(!alive)return;
   setMessage(err instanceof Error?err.message:'Could not restore your session.');
   setSessionLoading(false);
  });
  const params=new URLSearchParams(window.location.hash.replace(/^#/,''));
  const queryParams=new URLSearchParams(window.location.search);
  const rawError=params.get('error_description')||params.get('error')||queryParams.get('error_description')||queryParams.get('error');
  if(rawError){setMessage(authErrorMessage(rawError));}
  if(params.get('type')==='recovery'){setMode('recovery');setNotice('Choose a new password for your account.');}
  // Keep the PKCE `code` query parameter until supabase-js exchanges it.
  return ()=>{alive=false;subscription.unsubscribe();};
 },[]);

 async function submit(e:React.FormEvent){
  e.preventDefault();if(mode==='reset'){await sendReset();return;}setBusy(true);setMessage('');setNotice('');
  try{
   if(!isSupabaseConfigured)throw new Error('Authentication is not configured. Check the frontend Supabase environment variables.');
   if(mode==='signup'){
    const passwordIssue=validateNewPassword(password);if(passwordIssue)throw new Error(passwordIssue);
    const {data,error}=await supabase.auth.signUp({email:email.trim().toLowerCase(),password,options:{data:{full_name:email.trim().split('@')[0]},emailRedirectTo:AUTH_REDIRECT_URL}});
    if(error)throw error;
    if(data.session){setNotice('Your account is ready. Welcome to BriefReady.');}
    else{setNotice('Verify your email address to finish setting up your account.');}
   }else if(mode==='recovery'){
    const passwordIssue=validateNewPassword(password);if(passwordIssue)throw new Error(passwordIssue);
    const {error}=await supabase.auth.updateUser({password});
    if(error)throw error;
    setNotice('Password updated successfully. You can continue to your workspace.');
    setMode('signin');setPassword('');
   }else{
    const {data,error}=await supabase.auth.signInWithPassword({email:email.trim().toLowerCase(),password});
    if(error)throw new Error(authErrorMessage(error.message));
    if(!data.session)throw new Error('Sign-in did not return a session. Confirm your email and try again.');
    setSession(data.session);
   }
  }catch(err){setMessage(err instanceof Error?err.message:'Authentication failed. Please try again.');}
  finally{setBusy(false);}
 }
 async function signInWithGoogle(){
  setBusy(true);setMessage('');setNotice('');
  try{
   if(!isSupabaseConfigured)throw new Error('Authentication is not configured.');
   const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:AUTH_REDIRECT_URL,queryParams:{access_type:'offline',prompt:'select_account'}}});
   if(error)throw error;
  }catch(err){setMessage(err instanceof Error?err.message:'Google sign-in failed.');setBusy(false);}
 }
 async function sendReset(){
  setBusy(true);setMessage('');setNotice('');
  try{
   if(!email.trim())throw new Error('Enter your email address first.');
   const {error}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:AUTH_REDIRECT_URL});
   if(error)throw error;
   setNotice('Password reset link sent. Check your email inbox.');
  }catch(err){setMessage(err instanceof Error?err.message:'Could not send reset email.');}
  finally{setBusy(false);}
 }
 async function resendConfirmation(){
  setBusy(true);setMessage('');setNotice('');
  try{
   if(!email.trim())throw new Error('Enter your email address first.');
   const {error}=await supabase.auth.resend({type:'signup',email:email.trim().toLowerCase(),options:{emailRedirectTo:AUTH_REDIRECT_URL}});
   if(error)throw error;
   setNotice('A fresh confirmation email has been sent.');
  }catch(err){setMessage(err instanceof Error?err.message:'Could not resend confirmation email.');}
  finally{setBusy(false);}
 }
 async function signOut(){
  setBusy(true);
  const {error}=await supabase.auth.signOut();
  if(error){setMessage(error.message);setBusy(false);return;}
  setSession(null);setBusy(false);
 }
 if(!isSupabaseConfigured)return <main className="auth-shell"><section className="auth-card auth-card-wide"><Brand/><h1>Connect your workspace.</h1><p>Supabase environment settings are missing from the frontend deployment. Add the project URL and publishable key in Render, then redeploy.</p><div className="auth-alert">Authentication is unavailable until the environment is configured.</div></section></main>;
 if(sessionLoading)return <main className="auth-shell"><div className="auth-loading"><span className="loader-orbit"/><p>Preparing your secure workspace…</p></div></main>;
 if(!session)return <main className="auth-shell">
  <section className="auth-layout">
   <div className="auth-story">
    <Brand/>
    <div className="story-kicker"><Sparkles size={14}/> THE CLARITY STUDIO</div>
    <h1>Make space for<br/><span>brilliant work.</span></h1>
    <p>Turn scattered conversations into thoughtful briefs, aligned teams and projects that move with purpose.</p>
    <div className="story-proof"><div className="proof-icon"><ShieldCheck size={18}/></div><div><b>Your work stays yours.</b><small>Private workspace · Secure sign-in · Saved as you build</small></div></div>

   </div>
   <section className="auth-card">
    <div className="auth-card-top"><span className="eyebrow">{mode==='signup'?'START SOMETHING GREAT':mode==='reset'?'ACCOUNT RECOVERY':'YOUR WORKSPACE AWAITS'}</span><span className="secure-label"><ShieldCheck size={13}/> Secure access</span></div>
    <h2>{mode==='signin'?'Welcome back.':mode==='signup'?'Create your space.':mode==='recovery'?'Choose a new password.':'Reset your password.'}</h2>
    <p className="auth-intro">{mode==='signin'?'Pick up where your best thinking left off.':mode==='signup'?'A calmer, clearer way to take every project forward.':mode==='recovery'?'Set a new password to secure your account.':'We’ll send a secure link to your inbox.'}</p>
    {mode==='signin'&&<button type="button" className="oauth-button" onClick={signInWithGoogle} disabled={busy}><span className="google-mark">G</span><span>Continue with Google</span></button>}
    
    {mode==='signin'&&<div className="auth-divider"><span>OR CONTINUE WITH EMAIL</span></div>}
    <form onSubmit={submit}>
     {mode!=='recovery'&&<><label className="field-label" htmlFor="auth-email">Email address</label>
     <input id="auth-email" type="email" required autoComplete="email" placeholder="you@company.com" value={email} onChange={e=>setEmail(e.target.value)}/></>}
     {(mode==='signin'||mode==='signup')&&<><div className="password-label"><label className="field-label" htmlFor="auth-password">Password</label>{mode==='signin'&&<button type="button" className="text-action" onClick={()=>{setMode('reset');setMessage('');setNotice('');}}>Forgot password?</button>}</div><div className="password-wrap"><input id="auth-password" type={showPassword?'text':'password'} required minLength={mode==="signup"?12:8} autoComplete={mode==='signin'?'current-password':'new-password'} placeholder="At least 12 characters" value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="password-toggle" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(v=>!v)}>{showPassword?'Hide':'Show'}</button></div></>}
     {mode==='recovery'&&<><label className="field-label" htmlFor="new-password">New password</label><input id="new-password" type="password" required minLength={12} autoComplete="new-password" placeholder="At least 12 characters" value={password} onChange={e=>setPassword(e.target.value)}/></>}
     {mode!=='reset'&&<button className="primary auth-submit" disabled={busy}>{busy?'Please wait…':mode==='signin'?'Sign in to BriefReady':mode==='signup'?'Create my account':'Save new password'}<ArrowRight size={16}/></button>}
    </form>
    {mode==='reset'&&<button className="primary auth-submit" type="button" disabled={busy} onClick={sendReset}>{busy?'Sending…':'Email me a password reset link'}<ArrowRight size={16}/></button>}
    {message&&<div className="auth-alert" role="alert">{message}</div>}
    {authEvent&&<div className="auth-foot" role="status"><ShieldCheck size={12}/>{authEvent}</div>}
    {notice&&<div className="auth-success" role="status">{notice}</div>}
    <div className="auth-switch">{mode==='signin'?"New to BriefReady?":mode==='signup'?"Already have an account?":"Back to sign in?"}<button type="button" onClick={()=>{setMode(mode==='signin'?'signup':'signin');setMessage('');setNotice('');setPassword('');}}>{mode==='signin'?'Create an account':'Sign in'}</button></div>
    <div className="auth-foot"><ShieldCheck size={14}/> Protected by Supabase authentication and row-level security.</div>
   </section>
  </section>
  <footer className="auth-footer">BRIEFREADY <span>·</span> CLARITY IS A CREATIVE ADVANTAGE</footer>
 </main>;
 return <><div className="account-bar"><span className="account-identity"><span className="account-avatar">{(session.user.email||'U').slice(0,1).toUpperCase()}</span><span><b>{session.user.email}</b><small>Personal workspace</small></span></span><button onClick={signOut} disabled={busy}>Sign out</button></div><AppContent user={session.user} accessToken={session.access_token}/></>;
}
function Brand(){return <a className="brand" aria-label="BriefReady home"><span className="brand-mark"><Layers3 size={19}/></span><span>brief<span className="brand-accent">ready</span></span></a>}


createRoot(document.getElementById('root')!).render(<React.StrictMode><AuthGate/></React.StrictMode>);