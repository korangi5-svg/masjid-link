import { member,quota,sameSite } from '@/lib/member-guard'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { isDiscussionModerator } from '@/lib/discussion-moderation'

const send=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const fail=(status=503)=>send({error:'Unable to process this request. Check your access and try again.'},status)
const owner='3f126b26-2c3f-43d5-9c7f-182fcb64f1c2'
const fields='id,kind,subject,status,created_at'
export async function GET(request:Request){
  try{
    const u=await member(request),db=getSupabaseAdmin()
    if(!db||!u)return fail(401)
    const mine=await db.from('member_reviews').select(fields).eq('member',u.id).order('created_at',{ascending:false}).limit(30)
    if(mine.error)return fail()
    const reviewer=u.strong && (u.id===owner || isDiscussionModerator(u))
    if(!reviewer)return send({mine:mine.data})
    let q=db.from('member_reviews').select(fields+',evidence').eq('status','pending').neq('member',u.id)
    if(u.id!==owner)q=q.eq('kind','report')
    const queue=await q.order('created_at').limit(100)
    if(queue.error)return fail()
    if(u.id!==owner)return send({mine:mine.data,queue:queue.data})
    const counts=await db.from('security_counts').select('denied')
      .gte('hour_start',new Date(Date.now()-24*3600000).toISOString())
    const denied=counts.error?null:counts.data.reduce((sum,row)=>sum+Number(row.denied),0)
    return send({mine:mine.data,queue:queue.data,denied})
  }catch{return fail()}
}
export async function POST(request:Request){
  try{
    if(!sameSite(request))return fail(403)
    const u=await member(request),db=getSupabaseAdmin()
    if(!u||!db)return fail(401)
    if(!await quota('reviews',u.id,25,600))return fail(429)
    const raw=await request.text()
    if(raw.length>2400)return fail(413)
    const input=JSON.parse(raw)
    if(input.action==='clear'){
      const result=await db.from('member_blocks').delete().eq('member',u.id)
      return result.error?fail():send({ok:true})
    }
    if(input.action==='decide'){
      if(!u.strong || !(u.id===owner||isDiscussionModerator(u)))return fail(403)
      if(!['approved','rejected'].includes(input.status)||typeof input.id!=='string')return fail(400)
      let q=db.from('member_reviews').update({status:input.status,reviewer:u.id,decided_at:new Date().toISOString()})
        .eq('id',input.id).eq('status','pending').neq('member',u.id)
      if(u.id!==owner)q=q.eq('kind','report')
      const result=await q.select('id').maybeSingle()
      if(result.error||!result.data)return fail(409)
      console.info('Member review decision',result.data.id,input.status)
      return send({ok:true})
    }
    const {kind,subject,evidence}=input
    if(input.action!=='request'||!['masjid','scholar','imam','transfer','event','donation','resource','announcement','prayer'].includes(kind)
      || typeof subject!=='string'||!subject.trim()||subject.length>180||typeof evidence!=='string'||evidence.length>500)return fail(400)
    let url:URL
    try{url=new URL(evidence)}catch{return fail(400)}
    if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||url.href.length>500)return fail(400)
    if(!await quota('verification',u.id,5,86400))return fail(429)
    const saved=await db.from('member_reviews').insert({member:u.id,kind,subject:subject.trim(),evidence:url.href})
    if(saved.error)return saved.error.code==='23505'?send({error:'This request is already pending.'},409):fail()
    return send({ok:true})
  }catch{return fail(400)}
}
