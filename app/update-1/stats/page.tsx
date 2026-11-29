"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
type Leader={account_name:string;downloads?:number;days?:number;seconds?:number;rating?:number;reviews?:number;traps?:number};
export default function StatsPage(){
 const [db]=useState(()=>typeof window==="undefined"?null as unknown as ReturnType<typeof createClient>:createClient());
 const [stats,setStats]=useState<Record<string,unknown>>({});
 const [boards,setBoards]=useState<Record<string,Leader[]>>({});
 const [message,setMessage]=useState("");
 async function load(){
  const [{data:s,error:sError},{data:b,error:bError}]=await Promise.all([db.rpc("tm_public_stats"),db.rpc("tm_public_leaderboards")]);
  if(sError||bError)setMessage(sError?.message??bError?.message??"Nie udało się pobrać statystyk.");
  setStats((s??{}) as Record<string,unknown>);setBoards((b??{}) as Record<string,Leader[]>);
 }
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{void load();},[]);
 const labels:Record<string,string>={longest_streak:"Najdłuższa seria codziennych sesji",most_downloaded:"Najwięcej pobrań schematów",most_active:"Najbardziej aktywni użytkownicy",top_rated_traps:"Najwyżej oceniane trapy",top_creators:"Najaktywniejsi Trap Creators"};
 const metric=(key:string,row:Leader)=>key==="most_downloaded"?`${row.downloads??0} pobrań`:key==="longest_streak"?`${row.days??0} dni`:key==="most_active"?`${Math.floor((row.seconds??0)/60)} min`:key==="top_rated_traps"?`${Number(row.rating??0).toFixed(1)}/10 · ${row.reviews??0} ocen`:`${row.traps??0} trapów`;
 
 return <main className="min-h-screen bg-[#080812] px-4 py-8 text-white sm:px-8"><div className="mx-auto max-w-6xl">
  <header className="mb-8"><p className="text-xs font-bold tracking-[.3em] text-purple-300">TRAPMASTERS · STATISTICS</p><h1 className="mt-2 text-4xl font-black">Statystyki strony</h1><p className="mt-2 text-white/60">Statystyki TrapMasters dostępne publicznie dla wszystkich — bez konieczności logowania.</p></header>
  {message&&<p role="status" className="mb-4 rounded-xl bg-white/10 p-3">{message}</p>}
  <section className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[["total_accounts","Liczba kont"],["site_visits","Łączna liczba odwiedzin"],["page_views","Wyświetlenia stron"],["total_downloads","Łączna liczba pobrań schematów"],["active_users_30d","Aktywni użytkownicy (30 dni)"],["traps","Opublikowane trapy"],["admins","Administracja"],["headadmins","HeadAdmin"],["trapcreators","Trap Creators"]].map(([key,label])=><article key={key} className="rounded-2xl border border-white/10 bg-white/5 p-5"><p className="text-sm text-white/50">{label}</p><p className="mt-2 text-3xl font-black">{String(stats[key]??"—")}</p></article>)}</section>
  <p className="mb-6 text-sm text-white/50">Start strony: {stats.site_started_at?new Date(String(stats.site_started_at)).toLocaleDateString("pl-PL"):"—"}</p>
  <section className="grid gap-5 md:grid-cols-2">{Object.entries(labels).map(([key,label])=><article key={key} className="rounded-2xl border border-white/10 bg-white/5 p-5"><h2 className="mb-4 text-lg font-bold">{label}</h2><ol className="space-y-2">{(boards[key]??[]).map((row,i)=><li key={row.account_name} className="flex items-center justify-between gap-3 rounded-lg bg-black/20 px-3 py-2"><span>{i+1}. {row.account_name}</span><strong>{metric(key,row)}</strong></li>)}</ol>{!(boards[key]??[]).length&&<p className="text-sm text-white/50">Brak danych.</p>}</article>)}</section>
 </div></main>;
}
