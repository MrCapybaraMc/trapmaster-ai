"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
type Opinion={id:string;user_id:string;body:string;created_at:string;updated_at:string};
type SiteReview={id:string;user_id:string;rating:number;body:string;created_at:string};
export default function OpinionsPage(){
 const [db]=useState(()=>typeof window==="undefined"?null as unknown as ReturnType<typeof createClient>:createClient());
 const [userId,setUserId]=useState("");
 const [items,setItems]=useState<Opinion[]>([]);
 const [siteReviews,setSiteReviews]=useState<SiteReview[]>([]);
 const [body,setBody]=useState("");const [editing,setEditing]=useState("");
 const [siteRating,setSiteRating]=useState(10);const [siteBody,setSiteBody]=useState("");
 const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 async function load(){
  const [{data:auth},{data:opinions,error:opError},{data:reviews,error:reviewError}]=await Promise.all([
   db.auth.getUser(),
   db.from("tm_opinions").select("*").order("created_at",{ascending:false}),
   db.from("tm_site_reviews").select("*").order("created_at",{ascending:false})
  ]);
  setUserId(auth.user?.id??"");
  if(opError||reviewError)setMessage(opError?.message??reviewError?.message??"Nie udało się pobrać opinii.");
  setItems((opinions??[]) as Opinion[]);setSiteReviews((reviews??[]) as SiteReview[]);
  if(auth.user){
   const {data:mine}=await db.from("tm_site_reviews").select("rating,body").eq("user_id",auth.user.id).maybeSingle();
   if(mine){setSiteRating(mine.rating);setSiteBody(mine.body??"");}
  }
 }
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{void load();},[]);
 async function save(e:FormEvent){e.preventDefault();if(!userId)return;setBusy(true);
  const result=editing?await db.from("tm_opinions").update({body:body.trim(),updated_at:new Date().toISOString()}).eq("id",editing):await db.from("tm_opinions").insert({user_id:userId,body:body.trim()});
  setBusy(false);setMessage(result.error?result.error.message:"Opinia zapisana.");if(!result.error){setBody("");setEditing("");await load();}
 }
 async function saveSiteReview(e:FormEvent){e.preventDefault();if(!userId)return;setBusy(true);
  const result=await db.from("tm_site_reviews").upsert({user_id:userId,rating:siteRating,body:siteBody.trim(),updated_at:new Date().toISOString()},{onConflict:"user_id"});
  setBusy(false);setMessage(result.error?result.error.message:"Dziękujemy za ocenę TrapMasters!");if(!result.error)await load();
 }
 const average=siteReviews.length?siteReviews.reduce((sum,item)=>sum+item.rating,0)/siteReviews.length:0;
 return <main className="min-h-screen bg-background px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-4xl">
  <header className="mb-8"><p className="text-xs font-bold tracking-[.3em] text-purple-300">TRAPMASTERS · COMMUNITY</p><h1 className="mt-2 text-4xl font-black">Opinie i oceny</h1><p className="mt-2 text-white/60">Podziel się opinią o stronie i pomóż rozwijać społeczność.</p></header>
  {message&&<p role="status" className="mb-4 rounded-xl bg-white/10 p-3">{message}</p>}
  <section className="mb-7 rounded-2xl border border-purple-300/20 bg-white/5 p-5">
   <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-xl font-bold">Ocena całego TrapMasters</h2><p className="mt-1 text-sm text-white/60">Średnia społeczności: {average.toFixed(1)}/10 · {siteReviews.length} ocen</p></div><strong className="text-3xl text-amber-200">{siteReviews.length?average.toFixed(1):"—"}/10</strong></div>
   {userId?<form onSubmit={saveSiteReview} className="mt-4 grid gap-3"><label className="text-sm text-white/70">Twoja ocena</label><select className="rounded-xl border border-white/10 bg-black/30 p-3" value={siteRating} onChange={e=>setSiteRating(Number(e.target.value))}>{Array.from({length:10},(_,i)=>i+1).map(n=><option key={n} value={n}>{n}/10</option>)}</select><textarea className="rounded-xl border border-white/10 bg-black/30 p-3" rows={3} maxLength={2000} value={siteBody} onChange={e=>setSiteBody(e.target.value)} placeholder="Co podoba Ci się na stronie? Co warto poprawić?"/><button disabled={busy} className="w-fit rounded-xl bg-purple-600 px-5 py-3 font-bold">{busy?"Zapisywanie…":"Wyślij ocenę strony"}</button></form>:<p className="mt-4 text-sm text-white/60">Zaloguj się, aby ocenić stronę.</p>}
   <div className="mt-5 space-y-2">{siteReviews.slice(0,10).map(item=><article key={item.id} className="rounded-xl bg-black/20 p-3"><div className="flex justify-between gap-2"><strong>{item.user_id===userId?"Twoja ocena":"Użytkownik"}</strong><span className="text-amber-200">{item.rating}/10</span></div>{item.body&&<p className="mt-1 text-sm text-white/70">{item.body}</p>}</article>)}</div>
  </section>
  <section className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-5">
   <h2 className="mb-3 text-xl font-bold">{editing?"Edytuj opinię":"Opinia o TrapMasters"}</h2>
   {userId?<form onSubmit={save} className="grid gap-3"><textarea className="w-full rounded-xl border border-white/10 bg-black/30 p-4" rows={4} minLength={3} maxLength={3000} required value={body} onChange={e=>setBody(e.target.value)} placeholder="Podziel się opinią o TrapMasters…"/><div className="flex gap-2"><button disabled={busy} className="rounded-xl bg-purple-600 px-5 py-3 font-bold">{busy?"Zapisywanie…":"Zapisz opinię"}</button>{editing&&<button type="button" onClick={()=>{setEditing("");setBody("");}} className="rounded-xl bg-white/10 px-4">Anuluj</button>}</div></form>:<p className="text-sm text-white/60">Zaloguj się, aby dodać opinię.</p>}
  </section>
  <section className="space-y-3">{items.map(item=><article key={item.id} className="rounded-2xl border border-white/10 bg-white/5 p-5"><div className="flex flex-wrap items-center justify-between gap-2"><strong>{item.user_id===userId?"Twoja opinia":"Użytkownik TrapMasters"}</strong><time className="text-xs text-white/40">{new Date(item.created_at).toLocaleDateString("pl-PL")}</time></div><p className="mt-3 whitespace-pre-wrap">{item.body}</p>{item.user_id===userId&&<button onClick={()=>{setEditing(item.id);setBody(item.body);window.scrollTo({top:0,behavior:"smooth"});}} className="mt-3 text-sm text-purple-300">Edytuj</button>}</article>)}{!items.length&&<p className="rounded-xl bg-white/5 p-6 text-white/50">Brak opinii.</p>}</section>
 </div></main>;
}
