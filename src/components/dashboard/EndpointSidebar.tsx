"use client";

import { Braces, ChevronRight, CircleDot, FlaskConical, MoreHorizontal, Plus, Radio, Settings2, Trash2 } from "lucide-react";
import { useState } from "react";
import type { EndpointDTO } from "@/lib/types";

export function EndpointSidebar({ endpoints, selectedId, onSelect, onCreate, onSimulate, onSettings, onDelete, onClear }: {
  endpoints: EndpointDTO[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onCreate: () => void;
  onSimulate: () => void;
  onSettings: (endpoint: EndpointDTO) => void;
  onDelete: (endpoint: EndpointDTO) => void;
  onClear: (endpoint: EndpointDTO) => void;
}) {
  const [menu, setMenu] = useState<string | null>(null);
  return (
    <aside className="hidden w-[252px] shrink-0 flex-col border-r border-line bg-canvas lg:flex">
      <div className="flex h-[65px] items-center gap-2.5 border-b border-line px-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm"><Braces size={19} strokeWidth={2.5} /></div>
        <div><div className="font-semibold tracking-tight">HookLab</div><div className="text-[10px] font-medium uppercase tracking-[.18em] text-muted">Webhook workspace</div></div>
      </div>
      <div className="space-y-2 p-3">
        <button className="primary-button w-full" onClick={onCreate}><Plus size={16} /> Novo endpoint</button>
        <button className="secondary-button w-full" onClick={onSimulate}><FlaskConical size={16} /> Simular webhook</button>
      </div>
      <div className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-[.16em] text-muted">Inbox</div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-auto px-2">
        <button onClick={() => onSelect(null)} className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition ${selectedId === null ? "bg-panel font-semibold text-ink shadow-sm" : "text-muted hover:bg-panel/60 hover:text-ink"}`}>
          <Radio size={16} className={selectedId === null ? "text-brand" : ""} />
          <span className="flex-1">Todos os eventos</span>
          <span className="text-[11px] text-muted">{endpoints.reduce((total, item) => total + item.eventCount, 0)}</span>
        </button>
        {endpoints.map((endpoint) => (
          <div key={endpoint.id} className="group relative">
            <button onClick={() => onSelect(endpoint.id)} className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 pr-8 text-left text-sm transition ${selectedId === endpoint.id ? "bg-panel font-semibold text-ink shadow-sm" : "text-muted hover:bg-panel/60 hover:text-ink"}`}>
              <CircleDot size={15} className={endpoint.active ? "text-emerald-500" : "text-muted"} />
              <span className="min-w-0 flex-1 truncate">{endpoint.name}</span>
              <span className="text-[11px] text-muted group-hover:hidden">{endpoint.eventCount}</span>
            </button>
            <button className="absolute right-1.5 top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-canvas group-hover:flex" onClick={() => setMenu(menu === endpoint.id ? null : endpoint.id)} aria-label="Ações"><MoreHorizontal size={15} /></button>
            {menu === endpoint.id && <div className="absolute right-1 top-10 z-20 w-44 rounded-xl border border-line bg-panel p-1.5 text-xs shadow-xl">
              <button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-canvas" onClick={() => { onSettings(endpoint); setMenu(null); }}><Settings2 size={14} /> Configurar</button>
              <button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 hover:bg-canvas" onClick={() => { onClear(endpoint); setMenu(null); }}><Trash2 size={14} /> Limpar histórico</button>
              <button className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-rose-500 hover:bg-rose-500/10" onClick={() => { onDelete(endpoint); setMenu(null); }}><Trash2 size={14} /> Excluir endpoint</button>
            </div>}
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-xl border border-line bg-panel p-3">
        <div className="flex items-center gap-2 text-xs font-semibold"><CircleDot className="text-emerald-500" size={14} /> Ambiente local</div>
        <p className="mt-1.5 text-[11px] leading-4 text-muted">Pronto para receber em localhost.</p>
        <button className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-brand">Configurar túnel <ChevronRight size={12} /></button>
      </div>
    </aside>
  );
}
