// Numbers of one account, the same on the account page and on the public profile.
export type Stat = [label: string, unit: "time" | "count", value: number];

export default function AccountStats({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {stats.map(([label, unit, value]) => {
        const minutes = Math.floor(value / 60);
        return <div key={label} className="rounded-lg bg-black/30 p-3"><dt className="text-xs text-white/60">{label}</dt><dd data-noedit className="mt-1 text-2xl font-black tabular-nums">{unit === "count" ? value : minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`}</dd></div>;
      })}
    </dl>
  );
}
