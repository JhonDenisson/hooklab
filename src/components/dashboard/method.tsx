const METHOD_STYLES: Record<string, string> = {
  GET: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  POST: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  PUT: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  PATCH: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  DELETE: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

export function MethodBadge({ method }: { method: string }) {
  return <span className={`inline-flex rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${METHOD_STYLES[method] ?? "bg-slate-500/10 text-muted"}`}>{method}</span>;
}

export function StatusDot({ status }: { status: number }) {
  const color = status < 300 ? "bg-emerald-500" : status < 400 ? "bg-sky-500" : status < 500 ? "bg-amber-500" : "bg-rose-500";
  return <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted"><i className={`h-1.5 w-1.5 rounded-full ${color}`} />{status}</span>;
}
