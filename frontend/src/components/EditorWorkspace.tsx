import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Table from "@tiptap/extension-table";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import TableRow from "@tiptap/extension-table-row";
import TextAlign from "@tiptap/extension-text-align";
import TextStyle from "@tiptap/extension-text-style";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlignCenter, AlignLeft, AlignRight, ArrowLeft, Bold, Code, GitCompare, Highlighter, History, Italic, Link2, MessageSquare, Save, Share2, Sparkles, Table2, Users, Wifi } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { api } from "../lib/api";
import { Button } from "./Button";

const WS_URL = (import.meta.env.VITE_WS_URL ?? "http://localhost:8000").replace(/^http/, "ws");

export function EditorWorkspace({ documentId, onBack }: { documentId: string; onBack: () => void }) {
  const [saveState, setSaveState] = useState<"Saved" | "Saving...">("Saved");
  const [comment, setComment] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [presence, setPresence] = useState(1);
  const [aiAction, setAiAction] = useState("summarize");
  const [aiResult, setAiResult] = useState("");
  const queryClient = useQueryClient();
  const socketRef = useRef<WebSocket | null>(null);
  const documentQuery = useQuery({ queryKey: ["document", documentId], queryFn: () => api.getDocument(documentId) });
  const commentsQuery = useQuery({ queryKey: ["comments", documentId], queryFn: () => api.listComments(documentId) });
  const versionsQuery = useQuery({ queryKey: ["versions", documentId], queryFn: () => api.listVersions(documentId) });
  const activityQuery = useQuery({ queryKey: ["activity", documentId], queryFn: () => api.listActivity(documentId) });
  const updateDocument = useMutation({
    mutationFn: (content: Record<string, unknown>) => api.updateDocument(documentId, { content }),
    onSuccess: () => {
      setSaveState("Saved");
      queryClient.invalidateQueries({ queryKey: ["documents"] });
    }
  });
  const shareDocument = useMutation({ mutationFn: () => api.shareDocument(documentId, inviteEmail, "editor") });
  const createComment = useMutation({
    mutationFn: () => api.createComment(documentId, comment),
    onSuccess: () => {
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["comments", documentId] });
    }
  });
  const aiAssist = useMutation({
    mutationFn: () => api.aiAssist(aiAction, editor?.getText() ?? ""),
    onSuccess: (data) => setAiResult(data.result)
  });

  const editor = useEditor({
    extensions: [
      StarterKit,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: "Start writing..." })
    ],
    content: documentQuery.data?.content ?? "",
    editorProps: {
      attributes: {
        class: "rounded-lg bg-white px-8 py-8 shadow-soft md:px-12 md:py-10"
      }
    },
    onUpdate: ({ editor }) => {
      setSaveState("Saving...");
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({ type: "content.update", content: editor.getJSON() }));
      }
    }
  });

  const documentContent = documentQuery.data?.content;
  const saveDocument = useCallback((content: Record<string, unknown>) => {
    updateDocument.mutate(content);
  }, [updateDocument]);

  useEffect(() => {
    if (editor && documentContent) {
      editor.commands.setContent(documentContent);
    }
  }, [documentContent, documentQuery.data?.id, editor]);

  useEffect(() => {
    if (!editor) return;
    const timeout = window.setTimeout(() => {
      if (saveState === "Saving...") {
        saveDocument(editor.getJSON());
      }
    }, 1800);
    return () => window.clearTimeout(timeout);
  }, [editor, saveDocument, saveState]);

  useEffect(() => {
    const socket = new WebSocket(`${WS_URL}/ws/documents/${documentId}`);
    socketRef.current = socket;
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as { type: string; content?: Record<string, unknown>; count?: number };
      if (message.type === "presence.joined" || message.type === "presence.left") setPresence(message.count ?? 1);
      if (message.type === "content.update" && message.content && editor) editor.commands.setContent(message.content, false);
    };
    return () => socket.close();
  }, [documentId, editor]);

  const title = documentQuery.data?.title ?? "Loading document";
  const canEdit = useMemo(() => ["owner", "editor"].includes(documentQuery.data?.permission ?? "viewer"), [documentQuery.data?.permission]);

  return (
    <main className="min-h-screen bg-[#f4f1ea] text-ink">
      <header className="sticky top-0 z-20 border-b border-[#ded8ca] bg-[#fbfaf6]/95 px-4 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={onBack}><ArrowLeft size={18} /></Button>
            <div>
              <h1 className="text-lg font-black">{title}</h1>
              <p className="flex items-center gap-2 text-xs font-semibold text-[#66727a]"><Save size={14} /> {saveState} <Wifi size={14} /> Connected</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 items-center gap-2 rounded-md border border-[#d8d2c4] bg-white px-3 text-sm font-semibold">
              <span className="flex -space-x-2">
                {["#24746b", "#d95c4b", "#dba43a"].map((color) => <span key={color} className="h-6 w-6 rounded-full border-2 border-white" style={{ background: color }} />)}
              </span>
              <Users size={17} /> {presence} active
            </div>
            <input className="h-10 w-56 rounded-md border border-[#d8d2c4] px-3 text-sm outline-none focus:border-brand" placeholder="Invite by email" value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} />
            <Button variant="secondary" onClick={() => shareDocument.mutate()}><Share2 size={17} /> Share</Button>
          </div>
        </div>
        <Toolbar editor={editor} disabled={!canEdit} />
      </header>

      <div className="grid gap-5 px-4 py-6 xl:grid-cols-[280px_minmax(0,1fr)_380px]">
        <aside className="hidden space-y-4 xl:block">
          <Panel title="AI Assistant" icon={<Sparkles size={18} />}>
            <select className="h-10 w-full rounded-md border border-[#d8d2c4] bg-white px-3 text-sm" value={aiAction} onChange={(event) => setAiAction(event.target.value)}>
              <option value="summarize">Summarize</option>
              <option value="rewrite">Rewrite</option>
              <option value="expand">Expand</option>
              <option value="grammar">Fix grammar</option>
              <option value="title">Generate title</option>
              <option value="action_items">Action items</option>
            </select>
            <Button className="mt-3 w-full" onClick={() => aiAssist.mutate()} disabled={aiAssist.isPending}><Sparkles size={16} /> Run AI</Button>
            {aiResult && <pre className="mt-3 whitespace-pre-wrap rounded-md bg-[#172026] p-3 text-xs leading-5 text-white">{aiResult}</pre>}
          </Panel>
          <Panel title="Activity" icon={<History size={18} />}>
            <Timeline items={(activityQuery.data ?? []).map((item) => ({ id: item.id, title: item.action.replace(".", " "), meta: item.detail || new Date(item.created_at).toLocaleString() }))} />
          </Panel>
        </aside>
        <section className="mx-auto w-full max-w-4xl">
          <div className="mb-4 rounded-lg border border-[#ded8ca] bg-white/75 p-4 shadow-sm backdrop-blur">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Live collaboration</p>
            <p className="mt-2 text-sm text-[#53606a]">John is editing. Autosave, comments, versions, and audit logging are active for this document.</p>
          </div>
          {editor && <EditorContent editor={editor} />}
        </section>
        <aside className="space-y-4">
          <Panel title="Comments" icon={<MessageSquare size={18} />}>
            <textarea className="min-h-24 w-full resize-none rounded-md border border-[#d8d2c4] p-3 outline-none focus:border-brand" placeholder="@mention a teammate or add context" value={comment} onChange={(event) => setComment(event.target.value)} />
            <Button className="mt-3 w-full" onClick={() => createComment.mutate()} disabled={!comment.trim()}>Add comment</Button>
            <div className="mt-4 space-y-3">
              {(commentsQuery.data ?? []).map((item) => (
                <div key={item.id} className="rounded-md border border-[#ebe6da] bg-[#fbfaf6] p-3 text-sm">
                  <p>{item.body}</p>
                  <p className="mt-2 text-xs text-[#66727a]">{new Date(item.created_at).toLocaleString()}</p>
                </div>
              ))}
              {!commentsQuery.data?.length && <p className="rounded-md border border-dashed border-[#d8d2c4] p-4 text-center text-sm text-[#66727a]">No comments yet.</p>}
            </div>
          </Panel>
          <Panel title="Version History" icon={<GitCompare size={18} />}>
            <Timeline items={(versionsQuery.data ?? []).map((item) => ({ id: item.id, title: item.label, meta: `${item.change_summary} • ${new Date(item.created_at).toLocaleString()}` }))} />
            {!versionsQuery.data?.length && <p className="text-sm text-[#66727a]">Snapshots appear after autosave.</p>}
          </Panel>
        </aside>
      </div>
    </main>
  );
}

function Toolbar({ editor, disabled }: { editor: ReturnType<typeof useEditor>; disabled: boolean }) {
  if (!editor) return null;
  const run = (command: () => boolean) => !disabled && command();
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-[#ebe6da] pt-3">
      <Tool label="Bold" onClick={() => run(() => editor.chain().focus().toggleBold().run())}><Bold size={17} /></Tool>
      <Tool label="Italic" onClick={() => run(() => editor.chain().focus().toggleItalic().run())}><Italic size={17} /></Tool>
      <Tool label="Highlight" onClick={() => run(() => editor.chain().focus().toggleHighlight({ color: "#ffe08a" }).run())}><Highlighter size={17} /></Tool>
      <Tool label="Code" onClick={() => run(() => editor.chain().focus().toggleCodeBlock().run())}><Code size={17} /></Tool>
      <Tool label="Link" onClick={() => run(() => editor.chain().focus().setLink({ href: window.prompt("URL") ?? "" }).run())}><Link2 size={17} /></Tool>
      <Tool label="Table" onClick={() => run(() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())}><Table2 size={17} /></Tool>
      <Tool label="Left" onClick={() => run(() => editor.chain().focus().setTextAlign("left").run())}><AlignLeft size={17} /></Tool>
      <Tool label="Center" onClick={() => run(() => editor.chain().focus().setTextAlign("center").run())}><AlignCenter size={17} /></Tool>
      <Tool label="Right" onClick={() => run(() => editor.chain().focus().setTextAlign("right").run())}><AlignRight size={17} /></Tool>
      <select className="ml-2 h-9 rounded-md border border-[#d8d2c4] bg-white px-2 text-sm" onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}>
        <option value="#172026">Ink</option>
        <option value="#24746b">Teal</option>
        <option value="#d95c4b">Coral</option>
        <option value="#6d5bd0">Violet</option>
      </select>
    </div>
  );
}

function Tool({ label, children, onClick }: { label: string; children: React.ReactNode; onClick: () => void }) {
  return (
    <button title={label} className="grid h-9 w-9 place-items-center rounded-md text-[#48565f] hover:bg-[#ebe6da] hover:text-ink" onClick={onClick}>
      {children}
    </button>
  );
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-[#ded8ca] bg-white p-4 shadow-sm">
      <h2 className="mb-3 flex items-center gap-2 font-bold">{icon} {title}</h2>
      {children}
    </section>
  );
}

function Timeline({ items }: { items: Array<{ id: string; title: string; meta: string }> }) {
  if (!items.length) return null;
  return (
    <div className="space-y-3">
      {items.slice(0, 6).map((item) => (
        <div key={item.id} className="border-l-2 border-brand/30 pl-3 text-sm">
          <p className="font-semibold capitalize">{item.title}</p>
          <p className="mt-1 text-xs text-[#66727a]">{item.meta}</p>
        </div>
      ))}
    </div>
  );
}
