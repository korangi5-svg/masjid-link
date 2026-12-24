import 'server-only'
import { after } from 'next/server'
import { createHmac } from 'node:crypto'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

export async function quota(scope:string, subject:string, cap:number, seconds:number) {
  const db=getSupabaseAdmin()
  const key=process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!db || !key) return false
  const k=createHmac('sha256',key).update(scope+':'+subject).digest('hex')
  const {data,error}=await db.rpc('take_member_quota',{k,cap,seconds})
  if(error) console.error('Member quota unavailable',scope)
  if(!error && data===false && scope!=='contact-once')after(()=>notifySecurity(false))
  return !error && data===true
}

export async function member(request:Request) {
  const db=getSupabaseAdmin()
  const token=request.headers.get('authorization')?.match(/^Bearer ([^ ]+)$/)?.[1]
  if(!db || !token) return null
  const {data,error}=await db.auth.getUser(token)
  if(error || !data.user?.email_confirmed_at) return null
  // Only inspect the exact access token validated by Supabase above.
  const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString())
  if(claims.sub!==data.user.id || claims.exp<=Date.now()/1000) return null
  const strong=claims.aal==='aal2'
  if(!strong && data.user.factors?.some(f=>f.status==='verified')) return null
  return {...data.user,strong}
}

export function sameSite(request:Request) {
  return request.headers.get('origin')===new URL(request.url).origin &&
    request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()==='application/json'
}

export async function notifySecurity(test:boolean){
  const db=getSupabaseAdmin(),to=process.env.SECURITY_ALERT_EMAIL,key=process.env.RESEND_API_KEY
  if(!db||!to||!key||process.env.VERCEL_ENV!=='production')return
  try{
    if(!test){
      const rows=await db.from('security_counts').select('denied').gte('hour_start',new Date(Date.now()-24*3600000).toISOString())
      if(rows.error||rows.data.reduce((n,row)=>n+Number(row.denied),0)<25)return
    }
    const k=test?'security-delivery-check-v1':'security-notification-hour'
    const lock=await db.rpc('take_member_quota',{k,cap:1,seconds:test?31536000:3600})
    if(lock.error||!lock.data)return
    const response=await fetch('https://api.resend.com/emails',{
      method:'POST',signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':test?k:k+'-'+Math.floor(Date.now()/3600000)},
      body:JSON.stringify({
        from:process.env.CONTACT_FROM_EMAIL||'Connect to Masjid <onboarding@resend.dev>',to:[to],
        subject:test?'Masjid Link security alert test':'Masjid Link usage limits reached',
        text:test?'This is your requested email delivery test. No action is required.':'At least 25 requests exceeded limits across the last 24 hourly buckets. Review traffic in Vercel and the security activity in Account. This alert alone does not establish an incident.'
      })
    })
    if(response.ok)console.info('Security notification accepted',test)
    else console.error('Security notification rejected',response.status,test)
  }catch{console.error('Security notification unavailable',test)}
}
