import 'server-only'
import { createHmac } from 'node:crypto'
import { getSupabaseAdmin } from '@/lib/supabase-admin'

export async function quota(scope:string, subject:string, cap:number, seconds:number) {
  const db=getSupabaseAdmin()
  const key=process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!db || !key) return false
  const k=createHmac('sha256',key).update(scope+':'+subject).digest('hex')
  const {data,error}=await db.rpc('take_member_quota',{k,cap,seconds})
  if(error) console.error('Member quota unavailable',scope)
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
