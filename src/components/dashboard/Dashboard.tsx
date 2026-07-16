"use client";

import { LoaderCircle, Moon, Radio, Sun } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { EndpointDTO, WebhookEventDTO } from "@/lib/types";
import { EndpointSidebar } from "./EndpointSidebar";
import { EventList } from "./EventList";
import { EventDetail } from "./EventDetail";
import { CreateEndpointModal, EndpointSettingsModal, SimulatorModal } from "./forms";

type Filters = { q: string; method: string; status: string };

async function readJson<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as { error?: string }).error || "Falha na operação");
  return data as T;
}

async function fetchEndpoints() {
  const data = await readJson<{ endpoints: EndpointDTO[] }>(await fetch("/api/endpoints", { cache: "no-store" }));
  return data.endpoints;
}

async function fetchEvents(endpointId: string | null, filters: Filters) {
  const params = new URLSearchParams({ limit: "150" });
  if (endpointId) params.set("endpointId", endpointId);
  if (filters.q) params.set("q", filters.q);
  if (filters.method) params.set("method", filters.method);
  if (filters.status) params.set("status", filters.status);
  const data = await readJson<{ events: WebhookEventDTO[] }>(await fetch(`/api/events?${params}`, { cache: "no-store" }));
  return data.events;
}

export function Dashboard() {
  const [endpoints, setEndpoints] = useState<EndpointDTO[]>([]);
  const [events, setEvents] = useState<WebhookEventDTO[]>([]);
  const [endpointId, setEndpointId] = useState<string | null>(null);
  const [selected, setSelected] = useState<WebhookEventDTO | null>(null);
  const [filters, setFilters] = useState<Filters>({ q: "", method: "", status: "" });
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const stored = localStorage.getItem("hooklab-theme");
    return stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [createOpen, setCreateOpen] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const selectedEndpoint = useMemo(() => endpoints.find((item) => item.id === endpointId) ?? null, [endpoints, endpointId]);

  const notify = useCallback((message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(null), 2600);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    let current = true;
    Promise.all([fetchEndpoints(), fetchEvents(endpointId, filters)])
      .then(([nextEndpoints, nextEvents]) => {
        if (!current) return;
        setEndpoints(nextEndpoints);
        setEvents(nextEvents);
      })
      .catch((error) => notify(error.message))
      .finally(() => current && setLoading(false));
    return () => { current = false; };
  }, [endpointId, filters, notify]);

  useEffect(() => {
    const source = new EventSource("/api/events/stream");
    source.addEventListener("connected", () => setConnected(true));
    source.addEventListener("webhook", (message) => {
      const incoming = JSON.parse((message as MessageEvent).data) as WebhookEventDTO;
      setEndpoints((items) => items.map((item) => item.id === incoming.endpointId ? { ...item, eventCount: item.eventCount + 1 } : item));
      if (!endpointId || endpointId === incoming.endpointId) {
        setEvents((items) => [incoming, ...items.filter((item) => item.id !== incoming.id)].slice(0, 150));
      }
    });
    source.onerror = () => setConnected(false);
    source.onopen = () => setConnected(true);
    return () => source.close();
  }, [endpointId]);

  const chooseEvent = async (event: WebhookEventDTO) => {
    setSelected(event);
    try {
      const data = await readJson<{ event: WebhookEventDTO }>(await fetch(`/api/events/${event.id}`, { cache: "no-store" }));
      setSelected(data.event);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Evento não encontrado");
    }
  };

  const updateEndpoint = (endpoint: EndpointDTO) => {
    setEndpoints((items) => items.map((item) => item.id === endpoint.id ? endpoint : item));
  };

  const deleteEndpoint = async (endpoint: EndpointDTO) => {
    if (!window.confirm(`Excluir “${endpoint.name}” e todo o seu histórico?`)) return;
    await fetch(`/api/endpoints/${endpoint.id}`, { method: "DELETE" });
    setEndpoints((items) => items.filter((item) => item.id !== endpoint.id));
    if (endpointId === endpoint.id) setEndpointId(null);
    setEvents((items) => items.filter((item) => item.endpointId !== endpoint.id));
    setSelected(null);
    notify("Endpoint excluído");
  };

  const clearEndpoint = async (endpoint: EndpointDTO) => {
    if (!window.confirm(`Limpar todos os eventos de “${endpoint.name}”?`)) return;
    await readJson(await fetch(`/api/endpoints/${endpoint.id}/events`, { method: "DELETE" }));
    setEndpoints((items) => items.map((item) => item.id === endpoint.id ? { ...item, eventCount: 0 } : item));
    setEvents((items) => items.filter((item) => item.endpointId !== endpoint.id));
    setSelected(null);
    notify("Histórico limpo");
  };

  const updateEvent = (event: WebhookEventDTO) => {
    setSelected(event);
    setEvents((items) => items.map((item) => item.id === event.id ? event : item));
  };

  const deleteEvent = async (event: WebhookEventDTO) => {
    await fetch(`/api/events/${event.id}`, { method: "DELETE" });
    setEvents((items) => items.filter((item) => item.id !== event.id));
    setEndpoints((items) => items.map((item) => item.id === event.endpointId ? { ...item, eventCount: Math.max(0, item.eventCount - 1) } : item));
    setSelected(null);
    notify("Evento excluído");
  };

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("hooklab-theme", next ? "dark" : "light");
  };

  return (
    <main className="flex h-dvh min-h-[620px] overflow-hidden bg-canvas">
      <EndpointSidebar
        endpoints={endpoints}
        selectedId={endpointId}
        onSelect={(id) => { setEndpointId(id); setSelected(null); }}
        onCreate={() => setCreateOpen(true)}
        onSimulate={() => setSimulatorOpen(true)}
        onSettings={(endpoint) => { setEndpointId(endpoint.id); setSettingsOpen(true); }}
        onDelete={deleteEndpoint}
        onClear={clearEndpoint}
      />

      <section className={`min-w-0 flex-1 flex-col border-r border-line bg-panel md:max-w-[370px] ${selected ? "hidden md:flex" : "flex"}`}>
        <header className="flex h-[65px] items-center justify-between border-b border-line px-4">
          <div>
            <h1 className="text-sm font-semibold">{selectedEndpoint?.name ?? "Todos os eventos"}</h1>
            <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted">
              <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-500" : "bg-amber-500"}`} />
              {connected ? "Tempo real conectado" : "Reconectando…"}
            </div>
          </div>
          <div className="flex items-center gap-1">
            {selectedEndpoint && <button className="secondary-button !px-2.5 !py-1.5 text-xs" onClick={() => setSettingsOpen(true)}>Configurar</button>}
            <button className="icon-button" onClick={toggleTheme} aria-label="Alternar tema">{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
          </div>
        </header>
        {loading ? <div className="flex flex-1 items-center justify-center text-muted"><LoaderCircle className="animate-spin" size={22} /></div> : (
          <EventList events={events} selectedId={selected?.id ?? null} filters={filters} onFilters={setFilters} onSelect={chooseEvent} onClear={async () => {
            if (!window.confirm("Limpar todos os eventos?")) return;
            await fetch("/api/events", { method: "DELETE" });
            setEvents([]); setSelected(null); setEndpoints((items) => items.map((item) => ({ ...item, eventCount: 0 }))); notify("Inbox limpa");
          }} />
        )}
      </section>

      <section className={`min-w-0 flex-1 flex-col bg-panel ${selected ? "flex" : "hidden md:flex"}`}>
        {selected ? (
          <EventDetail event={selected} onBack={() => setSelected(null)} onUpdate={updateEvent} onDelete={deleteEvent} notify={notify} />
        ) : (
          <div className="relative flex flex-1 items-center justify-center overflow-hidden p-8 text-center">
            <div className="absolute -right-28 -top-28 h-80 w-80 rounded-full bg-brand/5 blur-3xl" />
            <div className="relative max-w-sm">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand/20 bg-brand/10 text-brand"><Radio size={24} /></div>
              <h2 className="text-lg font-semibold">Seu laboratório de webhooks</h2>
              <p className="mt-2 text-sm leading-6 text-muted">Selecione um evento para inspecionar payload, headers, assinatura e histórico de reenvios.</p>
              <button className="primary-button mt-5" onClick={() => setSimulatorOpen(true)}>Simular primeiro evento</button>
            </div>
          </div>
        )}
      </section>

      <CreateEndpointModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={(endpoint) => { setEndpoints((items) => [...items, endpoint]); setEndpointId(endpoint.id); setCreateOpen(false); notify("Endpoint criado"); }} />
      <EndpointSettingsModal endpoint={selectedEndpoint} open={settingsOpen} onClose={() => setSettingsOpen(false)} onSaved={(endpoint) => { updateEndpoint(endpoint); setSettingsOpen(false); notify("Configuração salva"); }} />
      <SimulatorModal endpoints={endpoints} selectedId={endpointId} open={simulatorOpen} onClose={() => setSimulatorOpen(false)} notify={notify} />

      {notice && <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 animate-pop-in rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-medium text-white shadow-xl">{notice}</div>}
    </main>
  );
}
