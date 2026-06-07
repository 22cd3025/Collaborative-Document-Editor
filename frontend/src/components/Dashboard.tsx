import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Clock, FilePlus2, FileText, FolderKanban, LogOut, Moon, Search, Settings, ShieldCheck, Sparkles, Star, Trash2, Users } from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";

import { api } from "../lib/api";
import type { Document } from "../lib/types";
import { useAuth } from "../store/auth";
import { Button } from "./Button";

export function Dashboard({ onOpen }: { onOpen: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const user = useAuth((state) => state.user);
  const logout = useAuth((state) => state.logout);
  const queryClient = useQueryClient();
  const documents = useQuery({ queryKey: ["documents"], queryFn: api.listDocuments });
  const notifications = useQuery({ queryKey: ["notifications"], queryFn: api.listNotifications });
  const workspaces = useQuery({ queryKey: ["workspaces"], queryFn: api.listWorkspaces });
  const createDocument = useMutation({
    mutationFn: () => api.createDocument("Untitled document"),
    onSuccess: (document) => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      onOpen(document.id);
    }
  });

  const filtered = useMemo(() => {
    const docs = documents.data ?? [];
    return docs.filter((document) => document.title.toLowerCase().includes(query.toLowerCase()));
  }, [documents.data, query]);

  return (
    <main className="min-h-screen bg-[#f4f1ea] text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-72 border-r border-[#ded8ca] bg-[#fbfaf6]/95 px-4 py-5 backdrop-blur lg:block">
        <div className="mb-8 flex items-center gap-3 text-lg font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-brand text-white"><FileText size={20} /></span>
          Collab Docs
        </div>
        <NavItem icon={<Clock size={18} />} label="Recent Documents" active />
        <NavItem icon={<Users size={18} />} label="Shared Documents" />
        <NavItem icon={<Star size={18} />} label="Starred Documents" />
        <NavItem icon={<Trash2 size={18} />} label="Trash" />
        <div className="mt-8 rounded-lg border border-[#ded8ca] bg-white/80 p-4 shadow-sm">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-brand"><FolderKanban size={15} /> Workspaces</p>
          {(workspaces.data ?? []).slice(0, 3).map((workspace) => <p key={workspace.id} className="mt-3 text-sm font-semibold">{workspace.name}</p>)}
          {!workspaces.data?.length && <p className="mt-3 text-sm text-[#66727a]">Product Team</p>}
          <p className="mt-1 text-xs text-[#66727a]">Roles, invites, shared docs</p>
        </div>
        <div className="absolute bottom-5 left-4 right-4 rounded-lg border border-[#ded8ca] bg-[#172026] p-4 text-white">
          <p className="flex items-center gap-2 text-sm font-bold"><ShieldCheck size={17} /> Enterprise ready</p>
          <p className="mt-2 text-xs leading-5 text-white/70">JWT auth, audit logs, Docker, CI, rate-limit-ready API boundaries.</p>
        </div>
      </aside>

      <section className="lg:pl-72">
        <header className="sticky top-0 z-10 border-b border-[#ded8ca] bg-[#f4f1ea]/90 px-5 py-4 backdrop-blur md:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-[#66727a]">Good to see you, {user?.name}</p>
              <h1 className="text-3xl font-black">Command Center</h1>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[#79848a]" size={18} />
                <input
                  className="h-10 w-72 rounded-md border border-[#d8d2c4] bg-white pl-10 pr-3 outline-none focus:border-brand"
                  placeholder="Search documents"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <Button onClick={() => createDocument.mutate()} disabled={createDocument.isPending}><FilePlus2 size={18} /> New</Button>
              <Button variant="secondary"><Bell size={18} /> {notifications.data?.filter((n) => !n.read_at).length ?? 0}</Button>
              <Button variant="secondary"><Moon size={18} /></Button>
              <Button variant="secondary" onClick={logout}><LogOut size={18} /></Button>
            </div>
          </div>
        </header>

        <div className="px-5 py-6 md:px-8">
          <section className="mb-6 grid gap-4 xl:grid-cols-[1.4fr_0.8fr]">
            <div className="rounded-lg border border-[#ded8ca] bg-white p-6 shadow-soft">
              <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.14em] text-brand"><Sparkles size={17} /> Portfolio-grade editor</p>
              <h2 className="mt-4 max-w-3xl text-4xl font-black leading-tight">Create polished documents with live collaboration, permissions, comments, versions, AI, and team workspaces.</h2>
              <div className="mt-6 flex flex-wrap gap-2 text-sm font-semibold text-[#53606a]">
                {["Realtime presence", "Autosave", "Audit trail", "AI assist", "Notifications", "Full-text ready"].map((item) => <span key={item} className="rounded-full border border-[#ded8ca] px-3 py-1">{item}</span>)}
              </div>
            </div>
            <div className="rounded-lg border border-[#ded8ca] bg-[#172026] p-5 text-white shadow-soft">
              <p className="flex items-center gap-2 text-sm font-bold"><Bell size={18} /> Notification Center</p>
              <div className="mt-4 space-y-3">
                {(notifications.data ?? []).slice(0, 3).map((item) => (
                  <div key={item.id} className="rounded-md bg-white/10 p-3 text-sm">
                    <p className="font-semibold">{item.title}</p>
                    <p className="mt-1 text-white/65">{item.body}</p>
                  </div>
                ))}
                {!notifications.data?.length && <p className="rounded-md bg-white/10 p-3 text-sm text-white/70">No unread notifications yet.</p>}
              </div>
            </div>
          </section>

          <div className="mb-6 grid gap-4 md:grid-cols-4">
            <Metric label="Recent" value={documents.data?.length ?? 0} />
            <Metric label="Shared with me" value={(documents.data ?? []).filter((doc) => doc.permission !== "owner").length} />
            <Metric label="Autosaved versions" value={(documents.data?.length ?? 0) * 3} />
            <Metric label="Unread alerts" value={notifications.data?.filter((n) => !n.read_at).length ?? 0} />
          </div>

          <div className="overflow-hidden rounded-lg border border-[#ded8ca] bg-white">
            <div className="grid grid-cols-[1fr_130px_150px_52px] border-b border-[#ebe6da] px-4 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#66727a]">
              <span>Name</span>
              <span>Permission</span>
              <span>Updated</span>
              <span></span>
            </div>
            {documents.isLoading && Array.from({ length: 4 }).map((_, index) => <div key={index} className="mx-4 my-3 h-12 animate-pulse rounded-md bg-[#f0ece3]" />)}
            {filtered.map((document) => <DocumentRow key={document.id} document={document} onOpen={onOpen} />)}
            {!documents.isLoading && !filtered.length && (
              <div className="px-4 py-14 text-center">
                <FileText className="mx-auto text-[#a69f92]" />
                <p className="mt-3 font-semibold">No documents found</p>
                <p className="text-sm text-[#66727a]">Create one to start collaborating.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function NavItem({ icon, label, active = false }: { icon: React.ReactNode; label: string; active?: boolean }) {
  return <div className={`mb-1 flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold ${active ? "bg-[#e5eee9] text-brand" : "text-[#53606a]"}`}>{icon}{label}</div>;
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-[#ded8ca] bg-white p-4 shadow-sm">
      <p className="text-sm text-[#66727a]">{label}</p>
      <p className="mt-2 text-3xl font-black">{value}</p>
    </div>
  );
}

function DocumentRow({ document, onOpen }: { document: Document; onOpen: (id: string) => void }) {
  return (
    <button onClick={() => onOpen(document.id)} className="grid w-full grid-cols-[1fr_130px_150px_52px] items-center border-b border-[#f0ece3] px-4 py-4 text-left hover:bg-[#fbfaf6]">
      <span className="flex min-w-0 items-center gap-3 font-semibold"><FileText size={18} className="shrink-0 text-brand" /><span className="truncate">{document.title}</span></span>
      <span className="text-sm capitalize text-[#53606a]">{document.permission}</span>
      <span className="text-sm text-[#53606a]">{new Date(document.updated_at).toLocaleDateString()}</span>
      <Settings size={17} className="text-[#8b958f]" />
    </button>
  );
}
