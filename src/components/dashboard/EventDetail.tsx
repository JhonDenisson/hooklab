"use client";

import { ArrowLeft, CheckCircle2, Clock3, Code2, FileText, History, LoaderCircle, RotateCcw, Search, Send, Star, Trash2, XCircle } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import type { ReplayDTO, WebhookEventDTO } from "@/lib/types";
import { generateCurl } from "@/lib/curl";
import { CopyButton } from "./forms";
import { MethodBadge, StatusDot } from "./method";

const TABS = [
  ["overview", "Visão geral"], ["body", "Body"], ["headers", "Headers"], ["query", "Query"],
  ["raw", "Raw request"], ["signature", "Assinatura"], ["replay", "Reenvio"], ["logs", "Logs"],
] as const;
type Tab = (typeof TABS)[number][0];

export function EventDetail({ event, onBack, onUpdate, onDelete, notify }: {
  event: WebhookEventDTO;
  onBack: () => void;
  onUpdate: (event: WebhookEventDTO) => void;
  onDelete: (event: WebhookEventDTO) => void;
  notify: (message: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("overview");
  const [tag, setTag] = useState("");
  const toggleFavorite = async () => {
    const response = await fetch(`/api/events/${event.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ favorite: !event.favorite }) });
    const data = await response.json(); if (response.ok) onUpdate(data.event);
  };
  const addTag = async (formEvent: FormEvent) => {
    formEvent.preventDefault(); const next = tag.trim(); if (!next || event.tags.includes(next)) return;
    const response = await fetch(`/api/events/${event.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ tags: [...event.tags, next] }) });
    const data = await response.json(); if (response.ok) { onUpdate(data.event); setTag(""); }
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex min-h-[65px] items-center gap-3 border-b border-line px-4 sm:px-5">
        <button className="icon-button md:hidden" onClick={onBack}><ArrowLeft size={18} /></button>
        <MethodBadge method={event.method} />
        <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h1 className="truncate text-sm font-semibold">{event.eventType || "Webhook recebido"}</h1><StatusDot status={event.returnedStatus} /></div><p className="mt-1 truncate font-mono text-[10px] text-muted">{event.id}</p></div>
        <button className={`icon-button ${event.favorite ? "text-amber-500" : ""}`} onClick={toggleFavorite} title="Favoritar"><Star size={17} className={event.favorite ? "fill-current" : ""} /></button>
        <button className="icon-button hover:!text-rose-500" onClick={() => window.confirm("Excluir este evento?") && onDelete(event)} title="Excluir"><Trash2 size={17} /></button>
      </header>
      <div className="shrink-0 overflow-x-auto border-b border-line px-3 sm:px-5">
        <div className="flex min-w-max gap-1">{TABS.map(([value, label]) => <button key={value} onClick={() => setTab(value)} className={`border-b-2 px-3 py-3 text-xs font-semibold transition ${tab === value ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}>{label}</button>)}</div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-6">
        {tab === "overview" && <Overview event={event} tag={tag} setTag={setTag} addTag={addTag} />}
        {tab === "body" && <BodyView event={event} />}
        {tab === "headers" && <KeyValueTable title={`${Object.keys(event.headers).length} headers`} value={event.headers} />}
        {tab === "query" && <KeyValueTable title="Query parameters" value={event.query} empty="Nenhum parâmetro na URL." />}
        {tab === "raw" && <RawRequest event={event} />}
        {tab === "signature" && <Signature event={event} />}
        {tab === "replay" && <Replay event={event} onAttempt={(attempt) => onUpdate({ ...event, replayAttempts: [attempt, ...(event.replayAttempts || [])] })} notify={notify} />}
        {tab === "logs" && <ReplayLogs attempts={event.replayAttempts || []} />}
      </div>
    </div>
  );
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-line bg-panel shadow-sm"><div className="flex items-center justify-between border-b border-line px-4 py-3"><h2 className="text-xs font-semibold">{title}</h2>{action}</div><div className="p-4">{children}</div></section>;
}

function Overview({ event, tag, setTag, addTag }: { event: WebhookEventDTO; tag: string; setTag: (value: string) => void; addTag: (event: FormEvent) => void }) {
  const curl = useMemo(() => generateCurl({ method: event.method, url: event.url, headers: event.headers, body: event.bodyEncoding === "utf8" ? event.bodyRaw : undefined }), [event]);
  const received = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "medium" }).format(new Date(event.receivedAt));
  const metrics = [
    ["Recebido", received, <Clock3 key="clock" size={14} />], ["Tamanho", formatBytes(event.payloadSize), <FileText key="file" size={14} />],
    ["Processamento", `${event.processingMs} ms`, <Clock3 key="timer" size={14} />], ["Content-Type", event.contentType || "—", <Code2 key="code" size={14} />],
  ] as const;
  return <div className="mx-auto max-w-4xl space-y-5">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label, value, icon]) => <div key={label} className="rounded-xl border border-line bg-canvas p-3"><div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted">{icon}{label}</div><div className="mt-2 truncate text-xs font-semibold" title={value}>{value}</div></div>)}</div>
    <Section title="Origem e destino"><dl className="grid gap-x-8 gap-y-4 text-xs sm:grid-cols-2"><Data label="Endpoint" value={event.endpoint?.name || event.endpointId} /><Data label="Rota" value={event.endpoint ? `/api/hooks/${event.endpoint.slug}` : event.url} mono /><Data label="IP" value={event.ipAddress || "Não informado"} mono /><Data label="User-Agent" value={event.userAgent || "Não informado"} /></dl></Section>
    <Section title="Tags"><div className="flex flex-wrap items-center gap-2">{event.tags.map((item) => <span key={item} className="rounded-lg bg-brand/10 px-2 py-1 text-[11px] font-semibold text-brand">{item}</span>)}<form onSubmit={addTag} className="flex"><input className="h-7 w-32 rounded-l-lg border border-line bg-canvas px-2 text-[11px] outline-none focus:border-brand" placeholder="Adicionar tag" value={tag} onChange={(e) => setTag(e.target.value)} /><button className="rounded-r-lg bg-brand px-2 text-xs text-white">+</button></form></div></Section>
    <Section title="Reproduzir com cURL" action={<CopyButton value={curl} />}><pre className="code-block max-h-72 whitespace-pre-wrap">{curl}</pre><p className="mt-3 text-[11px] text-muted">Headers sensíveis são omitidos automaticamente do comando.</p></Section>
  </div>;
}

function Data({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) { return <div><dt className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted">{label}</dt><dd className={`break-all text-ink ${mono ? "font-mono" : ""}`}>{value}</dd></div>; }

function BodyView({ event }: { event: WebhookEventDTO }) {
  const [structured, setStructured] = useState(Boolean(event.bodyParsed));
  const [search, setSearch] = useState("");
  const pretty = event.bodyParsed ? JSON.stringify(event.bodyParsed, null, 2) : event.bodyRaw;
  const displayed = structured && event.bodyParsed ? pretty : event.bodyRaw;
  return <div className="mx-auto max-w-4xl">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="relative"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" size={13} /><input className="control !w-52 !py-1.5 pl-8 text-xs" placeholder="Buscar no body" value={search} onChange={(e) => setSearch(e.target.value)} /></div><div className="flex rounded-lg border border-line p-0.5"><button className={`rounded-md px-2.5 py-1 text-[11px] ${structured ? "bg-canvas font-semibold" : "text-muted"}`} onClick={() => setStructured(true)} disabled={!event.bodyParsed}>Formatado</button><button className={`rounded-md px-2.5 py-1 text-[11px] ${!structured ? "bg-canvas font-semibold" : "text-muted"}`} onClick={() => setStructured(false)}>Bruto</button></div></div>
    <div className="overflow-hidden rounded-xl border border-line bg-canvas"><div className="flex items-center justify-between border-b border-line px-3 py-2"><span className="font-mono text-[10px] text-muted">{event.bodyEncoding === "base64" ? "BASE64" : event.contentType || "TEXT"}</span><CopyButton value={displayed} /></div><CodeLines code={displayed} search={search} /></div>
  </div>;
}

function CodeLines({ code, search = "" }: { code: string; search?: string }) {
  const lines = code.split("\n");
  return <div className="max-h-[calc(100dvh-250px)] overflow-auto py-3 font-mono text-xs leading-6">{lines.map((line, index) => <div key={index} className={`flex min-w-max px-3 ${search && line.toLowerCase().includes(search.toLowerCase()) ? "bg-amber-300/20" : ""}`}><span className="mr-5 w-8 select-none text-right text-muted/50">{index + 1}</span><span className="whitespace-pre text-ink">{line || " "}</span></div>)}</div>;
}

function KeyValueTable({ title, value, empty = "Nenhum dado disponível." }: { title: string; value: Record<string, unknown>; empty?: string }) {
  const entries = Object.entries(value);
  return <div className="mx-auto max-w-4xl"><Section title={title}>{entries.length ? <div className="divide-y divide-line">{entries.map(([key, raw]) => <div key={key} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[190px_1fr]"><code className="break-all text-xs font-semibold text-brand">{key}</code><code className="break-all text-xs text-ink">{typeof raw === "string" ? raw : JSON.stringify(raw)}</code></div>)}</div> : <p className="py-5 text-center text-xs text-muted">{empty}</p>}</Section></div>;
}

function RawRequest({ event }: { event: WebhookEventDTO }) {
  const path = (() => { try { const url = new URL(event.url); return `${url.pathname}${url.search}`; } catch { return event.url; } })();
  const raw = [`${event.method} ${path} HTTP/1.1`, ...Object.entries(event.headers).map(([key, value]) => `${key}: ${value}`), "", event.bodyRaw].join("\n");
  return <div className="mx-auto max-w-4xl"><Section title="Requisição reconstruída" action={<CopyButton value={raw} />}><pre className="code-block max-h-[calc(100dvh-290px)] whitespace-pre-wrap break-all">{raw}</pre><p className="mt-3 text-[11px] text-muted">A visualização é reconstruída a partir dos dados capturados; o body bruto permanece inalterado.</p></Section></div>;
}

function Signature({ event }: { event: WebhookEventDTO }) {
  const suggested = Object.entries(event.headers).find(([key]) => /signature|hmac/i.test(key))?.[1] || "";
  const [form, setForm] = useState({ algorithm: "hmac-sha256", encoding: "hex", secret: "", signature: suggested, prefix: "" });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<boolean | null>(null);
  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault(); setLoading(true); setResult(null);
    const response = await fetch(`/api/events/${event.id}/signature`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const data = await response.json(); setLoading(false); if (response.ok) setResult(data.valid);
  };
  return <div className="mx-auto max-w-2xl"><Section title="Validação de assinatura"><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Algoritmo</label><select className="control" value={form.algorithm} onChange={(e) => setForm({ ...form, algorithm: e.target.value })}><option value="hmac-sha256">HMAC SHA-256</option><option value="hmac-sha1">HMAC SHA-1</option><option value="sha256">SHA-256 + segredo</option></select></div><div><label className="label">Formato</label><select className="control" value={form.encoding} onChange={(e) => setForm({ ...form, encoding: e.target.value })}><option value="hex">Hexadecimal</option><option value="base64">Base64</option></select></div></div><div><label className="label">Segredo</label><input type="password" autoComplete="off" className="control font-mono" value={form.secret} onChange={(e) => setForm({ ...form, secret: e.target.value })} placeholder="Nunca é salvo ou registrado" /></div><div><label className="label">Assinatura recebida</label><input className="control font-mono text-xs" value={form.signature} onChange={(e) => setForm({ ...form, signature: e.target.value })} /></div><div><label className="label">Prefixo opcional</label><input className="control font-mono" placeholder="sha256=" value={form.prefix} onChange={(e) => setForm({ ...form, prefix: e.target.value })} /></div>{result !== null && <div className={`flex items-center gap-2 rounded-xl p-3 text-sm font-semibold ${result ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"}`}>{result ? <CheckCircle2 size={18} /> : <XCircle size={18} />}{result ? "Assinatura válida" : "Assinatura inválida"}</div>}<button className="primary-button" disabled={loading || !form.secret || !form.signature}>{loading && <LoaderCircle className="animate-spin" size={15} />} Validar assinatura</button><p className="text-[11px] leading-5 text-muted">O cálculo usa exatamente o body bruto capturado. O segredo só existe durante esta operação.</p></form></Section></div>;
}

function Replay({ event, onAttempt, notify }: { event: WebhookEventDTO; onAttempt: (attempt: ReplayDTO) => void; notify: (message: string) => void }) {
  const [form, setForm] = useState({ targetUrl: "http://localhost:3001/webhooks", method: event.method, headers: "{}", body: event.bodyRaw, timeoutMs: 10000, removeSensitive: true });
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState<ReplayDTO | null>(event.replayAttempts?.[0] || null);
  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault(); setLoading(true);
    try {
      const headers = JSON.parse(form.headers || "{}");
      const response = await fetch(`/api/events/${event.id}/replay`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...form, headers }) });
      const data = await response.json();
      if (data.attempt) { setAttempt(data.attempt); onAttempt(data.attempt); }
      if (!response.ok) throw new Error(data.error || data.attempt?.error || "Falha no reenvio");
      notify("Evento reenviado");
    } catch (error) { notify(error instanceof Error ? error.message : "Falha no reenvio"); }
    finally { setLoading(false); }
  };
  return <div className="mx-auto max-w-3xl space-y-4"><Section title="Reenviar evento"><form onSubmit={submit} className="space-y-4"><div className="grid gap-4 sm:grid-cols-[140px_1fr]"><div><label className="label">Método</label><select className="control" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>{["POST", "GET", "PUT", "PATCH", "DELETE"].map((item) => <option key={item}>{item}</option>)}</select></div><div><label className="label">URL de destino</label><input className="control font-mono text-xs" type="url" required value={form.targetUrl} onChange={(e) => setForm({ ...form, targetUrl: e.target.value })} /></div></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Headers adicionais (JSON)</label><textarea className="control min-h-36 font-mono text-xs" value={form.headers} onChange={(e) => setForm({ ...form, headers: e.target.value })} /></div><div><div className="mb-1.5 flex items-center justify-between"><label className="label !mb-0">Body editável</label><button type="button" className="flex items-center gap-1 text-[10px] font-semibold text-brand" onClick={() => setForm({ ...form, body: event.bodyRaw })}><RotateCcw size={11} /> Restaurar</button></div><textarea className="control min-h-36 font-mono text-xs" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div></div><div className="flex flex-wrap items-center gap-5"><label className="flex items-center gap-2 text-xs"><input className="accent-brand" type="checkbox" checked={form.removeSensitive} onChange={(e) => setForm({ ...form, removeSensitive: e.target.checked })} /> Remover headers sensíveis</label><label className="flex items-center gap-2 text-xs">Timeout <input className="control !w-24 !py-1.5" type="number" min="100" max="30000" value={form.timeoutMs} onChange={(e) => setForm({ ...form, timeoutMs: Number(e.target.value) })} /> ms</label></div><button className="primary-button" disabled={loading}>{loading ? <LoaderCircle className="animate-spin" size={15} /> : <Send size={15} />} Reenviar agora</button></form></Section>{attempt && <AttemptResult attempt={attempt} />}</div>;
}

function AttemptResult({ attempt }: { attempt: ReplayDTO }) { return <Section title="Último resultado"><div className="flex flex-wrap items-center gap-3 text-xs">{attempt.error ? <span className="font-semibold text-rose-500">Falhou</span> : <span className="font-semibold text-emerald-500">HTTP {attempt.responseStatus}</span>}<span className="text-muted">{attempt.durationMs} ms</span><span className="truncate font-mono text-muted">{attempt.targetUrl}</span></div>{attempt.error && <p className="mt-3 rounded-lg bg-rose-500/10 p-3 text-xs text-rose-500">{attempt.error}</p>}{attempt.responseBody !== null && <pre className="code-block mt-3 max-h-52 whitespace-pre-wrap">{attempt.responseBody || "(resposta vazia)"}</pre>}</Section>; }

function ReplayLogs({ attempts }: { attempts: ReplayDTO[] }) {
  return <div className="mx-auto max-w-3xl"><Section title={`${attempts.length} tentativa${attempts.length === 1 ? "" : "s"} de reenvio`}>{attempts.length ? <div className="space-y-3">{attempts.map((attempt) => <div key={attempt.id} className="rounded-xl border border-line bg-canvas p-3"><div className="flex items-center gap-2"><History size={14} className="text-muted" /><span className="font-mono text-xs font-semibold">{attempt.method}</span><span className={`text-xs font-semibold ${attempt.error ? "text-rose-500" : "text-emerald-500"}`}>{attempt.error ? "Erro" : attempt.responseStatus}</span><span className="ml-auto text-[10px] text-muted">{attempt.durationMs} ms</span></div><p className="mt-2 truncate font-mono text-[10px] text-muted">{attempt.targetUrl}</p><p className="mt-1 text-[10px] text-muted">{new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "medium" }).format(new Date(attempt.createdAt))}</p>{attempt.error && <p className="mt-2 text-xs text-rose-500">{attempt.error}</p>}</div>)}</div> : <div className="py-10 text-center"><History className="mx-auto text-muted/40" /><p className="mt-3 text-xs text-muted">Nenhum reenvio realizado.</p></div>}</Section></div>;
}

function formatBytes(bytes: number) { if (bytes < 1024) return `${bytes} B`; if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`; return `${(bytes / 1024 / 1024).toFixed(1)} MB`; }
