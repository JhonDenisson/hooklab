"use client";

import { Check, Copy, LoaderCircle, Play, RotateCcw } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import type { EndpointDTO } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error || "Falha na operação");
  return data as T;
}

export function CreateEndpointModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (endpoint: EndpointDTO) => void }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const data = await jsonRequest<{ endpoint: EndpointDTO }>("/api/endpoints", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, slug: slug || undefined, description: description || undefined }) });
      setName(""); setSlug(""); setDescription(""); onCreated(data.endpoint);
    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível criar"); }
    finally { setLoading(false); }
  };
  return <Modal title="Novo endpoint" subtitle="Crie uma URL exclusiva para receber webhooks." open={open} onClose={onClose}>
    <form className="space-y-4" onSubmit={submit}>
      <div><label className="label">Nome</label><input autoFocus required minLength={2} className="control" placeholder="Ex.: Pagamentos Stripe" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div><label className="label">Identificador opcional</label><div className="flex items-center rounded-xl border border-line bg-canvas px-3 focus-within:border-brand"><span className="font-mono text-xs text-muted">/api/hooks/</span><input className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none" placeholder="gerado-automaticamente" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} /></div></div>
      <div><label className="label">Descrição</label><textarea className="control min-h-20 resize-y" placeholder="Para que este endpoint será usado?" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
      {error && <p className="rounded-lg bg-rose-500/10 p-2.5 text-xs text-rose-500">{error}</p>}
      <div className="flex justify-end gap-2 pt-2"><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button className="primary-button" disabled={loading || !name.trim()}>{loading && <LoaderCircle className="animate-spin" size={15} />} Criar endpoint</button></div>
    </form>
  </Modal>;
}

const PRESETS = [
  { label: "Sucesso", status: 200, body: '{"received":true}', delay: 0 },
  { label: "Não autorizado", status: 401, body: '{"error":"unauthorized"}', delay: 0 },
  { label: "Validação", status: 422, body: '{"error":"validation_error"}', delay: 0 },
  { label: "Erro interno", status: 500, body: '{"error":"internal_error"}', delay: 0 },
  { label: "Timeout", status: 200, body: '{"received":true}', delay: 5000 },
];

export function EndpointSettingsModal({ endpoint, open, onClose, onSaved }: { endpoint: EndpointDTO | null; open: boolean; onClose: () => void; onSaved: (endpoint: EndpointDTO) => void }) {
  if (!endpoint) return null;
  return <EndpointSettingsForm key={`${endpoint.id}-${endpoint.updatedAt}-${open}`} endpoint={endpoint} open={open} onClose={onClose} onSaved={onSaved} />;
}

function EndpointSettingsForm({ endpoint, open, onClose, onSaved }: { endpoint: EndpointDTO; open: boolean; onClose: () => void; onSaved: (endpoint: EndpointDTO) => void }) {
  const [form, setForm] = useState({ name: endpoint.name, description: endpoint.description || "", active: endpoint.active, publicUrl: endpoint.publicUrl || "", responseStatus: endpoint.responseStatus, responseHeaders: JSON.stringify(endpoint.responseHeaders, null, 2), responseContentType: endpoint.responseContentType, responseBody: endpoint.responseBody, responseDelayMs: endpoint.responseDelayMs, responseMode: endpoint.responseMode });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const save = async (event: FormEvent) => {
    event.preventDefault(); if (!endpoint) return; setLoading(true); setError("");
    try {
      const headers = JSON.parse(form.responseHeaders || "{}");
      const data = await jsonRequest<{ endpoint: EndpointDTO }>(`/api/endpoints/${endpoint.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...form, responseHeaders: headers }) });
      onSaved(data.endpoint);
    } catch (err) { setError(err instanceof Error ? err.message : "Não foi possível salvar"); }
    finally { setLoading(false); }
  };
  return <Modal title="Configurar endpoint" subtitle={`/api/hooks/${endpoint.slug}`} open={open} onClose={onClose} wide>
    <form className="space-y-5" onSubmit={save}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label">Nome</label><input className="control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="label">URL pública opcional</label><input className="control" placeholder="https://abc.ngrok-free.app" value={form.publicUrl} onChange={(e) => setForm({ ...form, publicUrl: e.target.value })} /></div>
      </div>
      <div><label className="label">Descrição</label><input className="control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      <label className="flex items-center justify-between rounded-xl border border-line p-3 text-sm"><span><b className="block text-sm">Endpoint ativo</b><span className="text-xs text-muted">Endpoints desativados respondem com 410.</span></span><input type="checkbox" className="h-4 w-4 accent-brand" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /></label>

      <div className="border-t border-line pt-5">
        <div className="mb-3 flex items-center justify-between"><div><h3 className="text-sm font-semibold">Resposta personalizada</h3><p className="mt-1 text-xs text-muted">Simule sucesso, falhas e latência.</p></div></div>
        <div className="mb-4 flex flex-wrap gap-2">{PRESETS.map((preset) => <button key={preset.label} type="button" className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[11px] font-semibold hover:border-brand/50" onClick={() => setForm({ ...form, responseStatus: preset.status, responseBody: preset.body, responseDelayMs: preset.delay })}>{preset.label}</button>)}</div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div><label className="label">Status HTTP</label><input type="number" min="100" max="599" className="control" value={form.responseStatus} onChange={(e) => setForm({ ...form, responseStatus: Number(e.target.value) })} /></div>
          <div><label className="label">Delay (ms)</label><input type="number" min="0" max="30000" className="control" value={form.responseDelayMs} onChange={(e) => setForm({ ...form, responseDelayMs: Number(e.target.value) })} /></div>
          <div><label className="label">Modo</label><select className="control" value={form.responseMode} onChange={(e) => setForm({ ...form, responseMode: e.target.value })}><option value="fixed">Fixa</option><option value="dynamic">Dinâmica</option></select></div>
        </div>
        <div className="mt-4"><label className="label">Content-Type</label><input className="control font-mono" value={form.responseContentType} onChange={(e) => setForm({ ...form, responseContentType: e.target.value })} /></div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="label">Headers (JSON)</label><textarea spellCheck={false} className="control min-h-32 resize-y font-mono text-xs" value={form.responseHeaders} onChange={(e) => setForm({ ...form, responseHeaders: e.target.value })} /></div>
          <div><label className="label">Body {form.responseMode === "dynamic" && <span className="font-normal text-muted">· use {"{{event.id}}"}</span>}</label><textarea spellCheck={false} className="control min-h-32 resize-y font-mono text-xs" value={form.responseBody} onChange={(e) => setForm({ ...form, responseBody: e.target.value })} /></div>
        </div>
      </div>
      {error && <p className="rounded-lg bg-rose-500/10 p-2.5 text-xs text-rose-500">{error}</p>}
      <div className="flex justify-end gap-2"><button type="button" className="secondary-button" onClick={onClose}>Cancelar</button><button className="primary-button" disabled={loading}>{loading && <LoaderCircle className="animate-spin" size={15} />} Salvar alterações</button></div>
    </form>
  </Modal>;
}

type Template = { id: string; name: string; body: string; method: string; headers: Record<string, string> };

export function SimulatorModal({ endpoints, selectedId, open, onClose, notify }: { endpoints: EndpointDTO[]; selectedId: string | null; open: boolean; onClose: () => void; notify: (message: string) => void }) {
  const [endpointId, setEndpointId] = useState("");
  const [method, setMethod] = useState("POST");
  const [headers, setHeaders] = useState('{\n  "content-type": "application/json"\n}');
  const [body, setBody] = useState('{\n  "type": "payment.approved",\n  "data": { "amount": 12990, "currency": "BRL" }\n}');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ status: number; body: string; duration: number } | null>(null);
  useEffect(() => { if (open) fetch("/api/templates").then((r) => r.json()).then((data) => setTemplates(data.templates || [])).catch(() => {}); }, [open]);
  const effectiveEndpointId = endpointId || selectedId || endpoints[0]?.id || "";
  const endpoint = useMemo(() => endpoints.find((item) => item.id === effectiveEndpointId), [endpoints, effectiveEndpointId]);
  const send = async (event: FormEvent) => {
    event.preventDefault(); if (!endpoint) return; setLoading(true); setResult(null);
    const started = performance.now();
    try {
      const parsedHeaders = JSON.parse(headers || "{}");
      const base = endpoint.publicUrl || window.location.origin;
      const response = await fetch(`${base.replace(/\/$/, "")}/api/hooks/${endpoint.slug}`, { method, headers: parsedHeaders, body: ["GET", "HEAD"].includes(method) ? undefined : body });
      const responseBody = await response.text();
      setResult({ status: response.status, body: responseBody, duration: Math.round(performance.now() - started) });
      notify("Webhook enviado");
    } catch (error) { notify(error instanceof Error ? error.message : "Falha no envio"); }
    finally { setLoading(false); }
  };
  const applyTemplate = (template: Template) => { setMethod(template.method); setHeaders(JSON.stringify(template.headers, null, 2)); setBody(template.body); };
  return <Modal title="Simular webhook" subtitle="Envie um evento manual para um endpoint do HookLab." open={open} onClose={onClose} wide>
    {endpoints.length === 0 ? <div className="py-8 text-center text-sm text-muted">Crie um endpoint antes de usar o simulador.</div> : <form onSubmit={send} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[150px_1fr]"><div><label className="label">Método</label><select className="control" value={method} onChange={(e) => setMethod(e.target.value)}>{["POST", "GET", "PUT", "PATCH", "DELETE"].map((item) => <option key={item}>{item}</option>)}</select></div><div><label className="label">Endpoint</label><select className="control" value={effectiveEndpointId} onChange={(e) => setEndpointId(e.target.value)}>{endpoints.map((item) => <option key={item.id} value={item.id}>{item.name} · /{item.slug}</option>)}</select></div></div>
      {templates.length > 0 && <div><label className="label">Templates</label><div className="flex flex-wrap gap-2">{templates.map((item) => <button type="button" key={item.id} className="rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[11px] font-semibold hover:border-brand/50" onClick={() => applyTemplate(item)}>{item.name}</button>)}</div></div>}
      <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Headers (JSON)</label><textarea className="control min-h-40 font-mono text-xs" spellCheck={false} value={headers} onChange={(e) => setHeaders(e.target.value)} /></div><div><label className="label">Body</label><textarea className="control min-h-40 font-mono text-xs" spellCheck={false} value={body} onChange={(e) => setBody(e.target.value)} /></div></div>
      {result && <div className="rounded-xl border border-line bg-canvas p-3"><div className="flex gap-3 text-xs"><b className={result.status < 400 ? "text-emerald-500" : "text-rose-500"}>HTTP {result.status}</b><span className="text-muted">{result.duration} ms</span></div><pre className="mt-2 max-h-32 overflow-auto whitespace-pre-wrap font-mono text-xs">{result.body || "(resposta vazia)"}</pre></div>}
      <div className="flex justify-end gap-2"><button type="button" className="secondary-button" onClick={() => { setResult(null); setBody(""); }}><RotateCcw size={14} /> Limpar</button><button className="primary-button" disabled={loading || !endpoint}>{loading ? <LoaderCircle className="animate-spin" size={15} /> : <Play size={15} />} Enviar evento</button></div>
    </form>}
  </Modal>;
}

export function CopyButton({ value, label = "Copiar" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return <button className="secondary-button !px-2.5 !py-1.5 text-xs" onClick={async () => { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1400); }}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? "Copiado" : label}</button>;
}
