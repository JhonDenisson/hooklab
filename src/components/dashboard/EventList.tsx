"use client";

import { Inbox, Search, Star, Trash2, X } from "lucide-react";
import type { WebhookEventDTO } from "@/lib/types";
import { MethodBadge, StatusDot } from "./method";

const time = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const day = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });

export function EventList({ events, selectedId, filters, onFilters, onSelect, onClear }: {
  events: WebhookEventDTO[];
  selectedId: string | null;
  filters: { q: string; method: string; status: string };
  onFilters: (filters: { q: string; method: string; status: string }) => void;
  onSelect: (event: WebhookEventDTO) => void;
  onClear: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-2 border-b border-line p-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={15} />
          <input className="control !py-2 pl-9 pr-8" placeholder="Buscar no payload…" value={filters.q} onChange={(event) => onFilters({ ...filters, q: event.target.value })} />
          {filters.q && <button className="absolute right-2 top-1/2 -translate-y-1/2 text-muted" onClick={() => onFilters({ ...filters, q: "" })}><X size={15} /></button>}
        </div>
        <div className="flex gap-2">
          <select className="control !py-1.5 text-xs" value={filters.method} onChange={(event) => onFilters({ ...filters, method: event.target.value })}>
            <option value="">Métodos</option>{["GET", "POST", "PUT", "PATCH", "DELETE"].map((item) => <option key={item}>{item}</option>)}
          </select>
          <select className="control !py-1.5 text-xs" value={filters.status} onChange={(event) => onFilters({ ...filters, status: event.target.value })}>
            <option value="">Status</option>{[200, 201, 204, 400, 401, 404, 422, 500].map((item) => <option key={item}>{item}</option>)}
          </select>
          <button className="icon-button shrink-0 !h-8 !w-8" title="Limpar inbox" onClick={onClear}><Trash2 size={14} /></button>
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        {events.length === 0 ? (
          <div className="flex h-full min-h-64 flex-col items-center justify-center px-8 text-center">
            <Inbox size={30} className="mb-3 text-muted/40" />
            <h3 className="text-sm font-semibold">Nenhum evento por aqui</h3>
            <p className="mt-1 text-xs leading-5 text-muted">Envie uma requisição para um endpoint ou use o simulador.</p>
          </div>
        ) : events.map((event) => {
          const date = new Date(event.receivedAt);
          const today = new Date().toDateString() === date.toDateString();
          return (
            <button key={event.id} onClick={() => onSelect(event)} className={`relative block w-full border-b border-line px-4 py-3.5 text-left transition hover:bg-canvas/70 ${selectedId === event.id ? "bg-brand/[.06] before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-brand" : ""}`}>
              <div className="flex items-center gap-2">
                <MethodBadge method={event.method} />
                <span className="min-w-0 flex-1 truncate text-xs font-semibold">{event.eventType || event.endpoint?.name || "Webhook"}</span>
                {event.favorite && <Star size={12} className="fill-amber-400 text-amber-400" />}
                <span className="font-mono text-[10px] text-muted">{today ? time.format(date) : day.format(date)}</span>
              </div>
              <p className="mt-2 truncate text-xs text-muted">{event.summary || "Payload vazio"}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="max-w-[190px] truncate font-mono text-[10px] text-muted/80">/{event.endpoint?.slug}</span>
                <StatusDot status={event.returnedStatus} />
              </div>
            </button>
          );
        })}
      </div>
      <div className="border-t border-line px-4 py-2 text-[10px] text-muted">{events.length} evento{events.length === 1 ? "" : "s"} carregado{events.length === 1 ? "" : "s"}</div>
    </div>
  );
}
