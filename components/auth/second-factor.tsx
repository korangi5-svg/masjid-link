'use client'
import { useState } from 'react'
import { getSupabase } from '@/lib/supabase'
import { primaryButton, inputClass } from '@/lib/site'

export function SecondFactor({factor, challenge=false}:{factor?:string; challenge?:boolean}) {
  const [setup,setSetup]=useState<{id:string;qr:string;secret:string}>()
  const [code,setCode]=useState('')
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  async function run(action:'start'|'verify'|'cancel'|'remove'|'logout'){
    const auth=getSupabase()?.auth
    if(!auth || busy)return
    setBusy(true);setMessage('')
    try {
      if(action==='logout'){
        const {error}=await auth.signOut({scope:'local'})
        if(error)throw error
        window.location.replace('/login')
      } else if(action==='start'){
        const {data,error}=await auth.mfa.enroll({factorType:'totp',issuer:'Connect to Masjid',friendlyName:'Authenticator '+Date.now()})
        if(error)throw error
        setSetup({id:data.id,qr:data.totp.qr_code,secret:data.totp.secret})
      } else {
        const factorId=setup?.id || factor
        if(!factorId)return
        if(action==='verify'){
          const {error}=await auth.mfa.challengeAndVerify({factorId,code})
          if(error)throw error
          setSetup(undefined);setCode('')
          if(!challenge)window.location.reload()
        }else{
          if(action==='remove'&&!window.confirm('Disable two-step verification for this account?'))return
          const {error}=await auth.mfa.unenroll({factorId})
          if(error)throw error
          setSetup(undefined);setCode('')
          if(action==='remove')window.location.reload()
        }
      }
    }catch{setMessage(action==='verify'?'Check the six-digit code and try again.':'Unable to complete the request. Please try again.')}
    finally{setBusy(false)}
  }
  return <div className="mx-auto max-w-lg space-y-4 p-5 text-navy">
    {challenge?<h1 className="text-xl font-bold">Verify your sign-in</h1>:<p>{factor?'Your authenticator is connected.':'Use an authenticator app for an additional sign-in step. Moderators and publishers need this to review or publish.'}</p>}
    {setup&&<><p>Scan this code in your authenticator. Save the setup key in a secure password manager to recover access if you lose your device. Never share it.</p>
      <img width="180" height="180" src={setup.qr} alt="Authenticator setup code"/>
      <details><summary>Show setup key</summary><code className="break-all">{setup.secret}</code></details></>}
    {challenge||setup?<form className="space-y-3" onSubmit={e=>{e.preventDefault();void run('verify')}}>
      <label>Authenticator code<input className={inputClass} inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value)}/></label>
      <button disabled={busy} className={primaryButton}>Verify</button>
      <button type="button" disabled={busy} className="ml-4 underline" onClick={()=>run(challenge?'logout':'cancel')}>{challenge?'Sign out':'Cancel'}</button>
    </form>:<button disabled={busy} className={primaryButton} onClick={()=>run(factor?'remove':'start')}>{factor?'Disable two-step verification':'Set up authenticator'}</button>}
    {message&&<p role="alert">{message}</p>}
  </div>
}
