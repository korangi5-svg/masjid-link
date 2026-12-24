'use client'
import { useEffect,useState } from 'react'
import { getSupabase } from '@/lib/supabase'
import { primaryButton,inputClass } from '@/lib/site'

type Item={id:string;kind:string;subject:string;status:string;evidence?:string}
async function request(body?:unknown){
  const session=await getSupabase()?.auth.getSession()
  const token=session?.data.session?.access_token
  if(!token)throw Error('Please sign in again.')
  const r=await fetch('/api/member-reviews',{method:body?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined})
  const data=await r.json()
  if(!r.ok)throw Error(r.status===429?'Request limit reached. Please try later.':data.error||'Please try again later.')
  return data
}
export function MemberReviews(){
  const [data,setData]=useState<{mine:Item[];queue?:Item[];denied?:number|null}>()
  const [note,setNote]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{let active=true;request().then(d=>{if(active)setData(d)}).catch(()=>{if(active)setNote('Unable to load requests.')});return()=>{active=false}},[])
  async function submit(body:unknown){
    if(busy)return
    setBusy(true);setNote('')
    try{await request(body);setData(await request());setNote('Saved.')}
    catch(e){setNote(e instanceof Error?e.message:'Please try again later.')}
    finally{setBusy(false)}
  }
  return <div className="space-y-4 break-words">
    {data?.denied!==undefined&&<aside className="rounded-lg border p-4">
      <h3 className="font-bold">Security activity · last 24 hourly buckets</h3>
      {data.denied===null?<p role="alert">Counters unavailable. Check the database connection.</p>:<>
        <p>Requests over the usage limits: {data.denied}</p>
        {data.denied>=25&&<p role="alert" className="font-bold">Elevated activity. Review traffic and errors in Vercel before changing limits.</p>}
      </>}
      <p>Reload this page to refresh the totals.</p>
    </aside>}
    <p>Request a review using a public source. Do not include personal documents or private links. Approval records a decision. Publishing and ownership changes require a separate action.</p>
    <form className="space-y-3" onSubmit={e=>{e.preventDefault();void submit({...Object.fromEntries(new FormData(e.currentTarget)),action:'request'})}}>
      <label className="block">Request type<select className={inputClass} name="kind">{['Masjid','Imam','Scholar','Event','Donation','Resource','Announcement','Prayer','Transfer'].map(k=><option key={k} value={k.toLowerCase()}>{k}</option>)}</select></label>
      <label className="block">Name and location or proposed change<input className={inputClass} required maxLength={180} name="subject"/></label>
      <label className="block">Public HTTPS source without query parameters<input type="url" className={inputClass} required maxLength={500} name="evidence"/></label>
      <button disabled={busy} className={primaryButton}>Submit for review</button>
    </form>
    <p role="status">{note}</p>
    {data?.mine.map(i=><p key={i.id}>{i.kind} · {i.subject} · {i.status}</p>)}
    <button disabled={busy} className="underline" onClick={()=>{if(confirm('Unblock all discussion authors?'))void submit({action:'clear'})}}>Clear discussion blocks</button>
    {data?.queue&&<section><h3 className="font-bold">Pending reviews</h3>
      <p>Verify each source independently. Treat submitted links as untrusted. Upholding a report sends the post to moderation.</p>
      {data.queue.map(i=><article className="my-4 rounded border p-4" key={i.id}><strong>{i.kind} · {i.subject}</strong><p>{i.evidence}</p>
        {['approved','rejected'].map(status=><button className="mr-4 underline" key={status} disabled={busy} onClick={()=>{if(confirm('Record this decision as '+status+'?'))void submit({action:'decide',id:i.id,status})}}>{status==='approved'?(i.kind==='report'?'Uphold report':'Approve'):'Reject'}</button>)}
      </article>)}</section>}
  </div>
}
