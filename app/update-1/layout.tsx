"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

type EventItem={id:string;title:string;description:string;starts_at:string};
type PackageItem={package_type:string;expires_at:string|null;created_at:string;user_id:string;recipient_user_id:string|null;is_gift:boolean};
type Announcement={id:string;title:string;body:string;created_at:string};
export default function UpdateOneLayout({children}:{children:ReactNode}){
 const pathname=usePathname();
 const [db]=useState(()=>typeof window==="undefined"?null as unknown as ReturnType<typeof createClient>:createClient());
 const [event,setEvent]=useState<EventItem|null>(null);
 const [now,setNow]=useState(0);
 const [dismissed,setDismissed]=useState(false);
 const [language,setLanguage]=useState("pl");
 const [activePackage,setActivePackage]=useState<PackageItem|null>(null);
 const [announcement,setAnnouncement]=useState<Announcement|null>(null);
 const [authUser,setAuthUser]=useState<{id:string;email?:string}|null>(null);
 const [isStaff,setIsStaff]=useState(false);
 const [hasLibraryAccess,setHasLibraryAccess]=useState(false);
 const [authLoaded,setAuthLoaded]=useState(false);
 const sessionKey=useRef<string|null>(null);
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{
  let active=true;
  async function load(){
   const {data:auth}=await db.auth.getUser();
   setAuthUser(auth.user?{id:auth.user.id,email:auth.user.email??undefined}:null);
   if(auth.user){
    const [{data:roleRows},{data:entitled}]=await Promise.all([
     db.from("user_roles").select("role").eq("user_id",auth.user.id),
     db.rpc("has_trapmaster_access")
    ]);
    setIsStaff((roleRows??[]).some((row:{role:string})=>["headadmin","owner"].includes(row.role)));
    setHasLibraryAccess(entitled===true);
   }else {setIsStaff(false);setHasLibraryAccess(false);}
   setAuthLoaded(true);
   sessionKey.current=sessionKey.current??crypto.randomUUID();
   await db.from("tm_page_views").insert({user_id:auth.user?.id??null,session_key:sessionKey.current,page_path:pathname});
   const [{data:events},{data:settings},{data:orders},{data:announcements}]=await Promise.all([
    db.from("tm_events").select("id,title,description,starts_at").eq("active",true).order("starts_at",{ascending:true}).limit(10),
    auth.user?db.from("tm_user_settings").select("language").eq("user_id",auth.user.id).maybeSingle():Promise.resolve({data:null}),
    auth.user?db.from("orders").select("package_type,expires_at,created_at,user_id,recipient_user_id,is_gift").or(`user_id.eq.${auth.user.id},recipient_user_id.eq.${auth.user.id}`).eq("status","approved").order("created_at",{ascending:false}).limit(10):Promise.resolve({data:[] as PackageItem[]}),
    db.from("tm_announcements").select("id,title,body,created_at").eq("active",true).order("created_at",{ascending:false}).limit(1)
   ]);
   if(!active)return;
   if(settings?.language){setLanguage(settings.language);document.documentElement.lang=settings.language;}
   const currentPackage=((orders??[]) as PackageItem[]).find(p=>(p.is_gift?p.recipient_user_id===auth.user?.id:p.user_id===auth.user?.id)&&(p.expires_at===null||new Date(p.expires_at).getTime()>Date.now()))??null;
   setActivePackage(currentPackage);setAnnouncement(((announcements??[]) as Announcement[])[0]??null);
   const list=(events??[]) as EventItem[];
   if(auth.user&&list.length){
    const {data:closed}=await db.from("tm_event_dismissals").select("event_id").eq("user_id",auth.user.id).in("event_id",list.map(x=>x.id));
    const hidden=new Set((closed??[]).map((x:{event_id:string})=>x.event_id));
    setEvent(list.find(x=>!hidden.has(x.id))??null);
   }else setEvent(list[0]??null);
  }
  void load();
  const {data:authListener}=db.auth.onAuthStateChange((_event,session)=>{
   const next=session?.user??null;
   setAuthUser(next?{id:next.id,email:next.email??undefined}:null);
   if(next){
    void Promise.all([
     db.from("user_roles").select("role").eq("user_id",next.id),
     db.rpc("has_trapmaster_access")
    ]).then(([{data:roles},{data:entitled}])=>{
     setIsStaff((roles??[]).some((row:{role:string})=>["headadmin","owner"].includes(row.role)));
     setHasLibraryAccess(entitled===true);
    });
   }else {setIsStaff(false);setHasLibraryAccess(false);}
   setAuthLoaded(true);
  });
  const tick=window.setInterval(()=>setNow(Date.now()),1000);
  return ()=>{active=false;authListener.subscription.unsubscribe();window.clearInterval(tick);};
 },[db,pathname]);
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{
  const timer=window.setInterval(()=>{if(document.visibilityState==="visible"){void db.rpc("tm_log_active_time",{p_seconds:60,p_page_path:pathname});}},60000);
  return ()=>window.clearInterval(timer);
 },[db,pathname]);
 async function dismiss(){
  if(!event)return;
  const {data:auth}=await db.auth.getUser();
  if(auth.user)await db.from("tm_event_dismissals").insert({event_id:event.id,user_id:auth.user.id});
  setDismissed(true);setEvent(null);
 }
 async function changeLanguage(next:string){
  setLanguage(next);document.documentElement.lang=next;
  const {data:auth}=await db.auth.getUser();
  if(auth.user){const {data:current}=await db.from("tm_user_settings").select("videos_muted,uses_puller").eq("user_id",auth.user.id).maybeSingle();await db.from("tm_user_settings").upsert({user_id:auth.user.id,language:next,videos_muted:current?.videos_muted??true,uses_puller:current?.uses_puller??false},{onConflict:"user_id"});}
  window.dispatchEvent(new CustomEvent("trapmasters-language-change",{detail:next}));
 }
 const remaining=event?new Date(event.starts_at).getTime()-now:0;
 const packageRemaining=activePackage?.expires_at?Math.max(0,new Date(activePackage.expires_at).getTime()-now):null;
 const packageCountdown=packageRemaining===null?"bezterminowy":packageRemaining<=0?"0d 0h 0m 0s":`${Math.floor(packageRemaining/86400000)}d ${Math.floor(packageRemaining%86400000/3600000)}h ${Math.floor(packageRemaining%3600000/60000)}m ${Math.floor(packageRemaining%60000/1000)}s`;
 const countdown=remaining<=0?(language==="en"?"Event started":"Wydarzenie rozpoczęte"):`${Math.floor(remaining/86400000)}d ${Math.floor(remaining%86400000/3600000)}h ${Math.floor(remaining%3600000/60000)}m ${Math.floor(remaining%60000/1000)}s`;
 return <>{event&&!dismissed&&<aside className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-purple-300/20 bg-[#24113e] px-4 py-3 text-white"><div><strong>{event.title}</strong><span className="ml-3 text-sm text-purple-100">{countdown}</span>{event.description&&<p className="text-xs text-white/70">{event.description}</p>}</div>{!pathname.includes("/account")&&<button onClick={()=>void dismiss()} aria-label="Ukryj wydarzenie" className="rounded-lg bg-white/10 px-3 py-1">×</button>}</aside>}
 <nav className="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-2 border-b border-white/10 bg-black/80 px-3 py-2 text-xs text-white backdrop-blur"><Link href="/" aria-label="TrapMasters — strona główna" className="mr-2 flex shrink-0 items-center rounded-lg px-1 py-1"><Image src="/trapmasters-wordmark.webp" alt="TrapMasters" width={300} height={40} priority className="h-9 w-auto max-w-[220px] object-contain" /></Link>{hasLibraryAccess&&<Link href="/update-1" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Catalog":"Katalog"}</Link>}<Link href="/update-1/daily" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Daily":"Daily"}</Link>{<Link href="/update-1/enchant" className="rounded-lg border border-violet-300/30 bg-violet-500/15 px-3 py-2 font-semibold text-violet-100 shadow-[0_0_14px_rgba(139,92,246,0.18)] hover:bg-violet-500/25">✨ Enchanting</Link>}{authUser&&<Link href="/update-1/trade" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Enchant Exchange":"Giełda enchantów"}</Link>}<Link href="/update-1/community" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Community":"Społeczność"}</Link><Link href="/update-1/opinions" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Reviews":"Opinie"}</Link><Link href="/update-1/creators" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Creators":"Twórcy"}</Link><Link href="/update-1/stats" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Statistics":"Statystyki"}</Link><Link href="/update-1/partners" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Partners":"Partnerstwa"}</Link><Link href="/update-1/pay" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Pay":"Pay"}</Link>{authUser&&<Link href="/update-1/account" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Account":"Konto"}</Link>}{isStaff&&<Link href="/update-1/admin" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Admin":"Panel"}</Link>}{authLoaded&&!authUser&&<><Link href="/login" className="rounded-lg bg-purple-600 px-3 py-2 font-semibold">{language==="en"?"Log in":"Zaloguj się"}</Link><Link href="/register" className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Sign up":"Rejestracja"}</Link></>}{authUser&&<button onClick={()=>void db.auth.signOut()} className="rounded-lg bg-white/10 px-3 py-2">{language==="en"?"Log out":"Wyloguj się"}</button>}</nav>
 {activePackage&&<div className="fixed bottom-4 left-4 z-40 rounded-xl border border-emerald-300/20 bg-black/80 px-3 py-2 text-xs text-emerald-100 backdrop-blur">{`${language==="en"?"Package":"Pakiet"} ${activePackage.package_type}: ${packageCountdown}` }</div>}
 <div className="fixed bottom-4 right-4 z-40 flex items-center gap-1 rounded-xl border border-white/15 bg-black/75 p-1 text-xs text-white backdrop-blur"><button onClick={()=>void changeLanguage("pl")} className={`rounded-lg px-2 py-1 ${language==="pl"?"bg-purple-600":""}`}>PL</button><button onClick={()=>void changeLanguage("en")} className={`rounded-lg px-2 py-1 ${language==="en"?"bg-purple-600":""}`}>EN</button></div>
 {children}</>;
}
