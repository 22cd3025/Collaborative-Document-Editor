import { useMutation } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { FormEvent, useState } from "react";

import { api } from "../lib/api";
import { useAuth } from "../store/auth";
import { Button } from "./Button";

export function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("Satyam Yadav");
  const [email, setEmail] = useState("satyam@example.com");
  const [password, setPassword] = useState("password123");
  const setSession = useAuth((state) => state.setSession);

  const mutation = useMutation({
    mutationFn: () => (mode === "login" ? api.login(email, password) : api.register(name, email, password)),
    onSuccess: (data) => setSession(data.access_token, data.refresh_token, data.user)
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1.05fr_0.95fr]">
      <section className="flex flex-col justify-between px-8 py-8 md:px-14">
        <div className="flex items-center gap-3 text-lg font-bold">
          <span className="grid h-10 w-10 place-items-center rounded-md bg-brand text-white">
            <FileText size={22} />
          </span>
          Collab Docs
        </div>
        <div className="max-w-2xl py-20">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.18em] text-brand">Realtime document workspace</p>
          <h1 className="text-4xl font-black leading-tight text-ink md:text-6xl">Write, review, share, and ship documents with your team.</h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-[#53606a]">
            A production-minded collaborative editor with permissions, comments, autosave, activity history, and live presence.
          </p>
        </div>
        <div className="grid max-w-xl grid-cols-3 gap-3 text-sm text-[#53606a]">
          <div><strong className="block text-ink">Autosave</strong> every few seconds</div>
          <div><strong className="block text-ink">Roles</strong> owner to viewer</div>
          <div><strong className="block text-ink">Sockets</strong> presence ready</div>
        </div>
      </section>

      <section className="flex items-center justify-center bg-white px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-md rounded-lg border border-[#ddd7ca] bg-white p-6 shadow-soft">
          <h2 className="text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
          <div className="mt-6 space-y-4">
            {mode === "register" && <Field label="Name" value={name} onChange={setName} />}
            <Field label="Email" value={email} onChange={setEmail} type="email" />
            <Field label="Password" value={password} onChange={setPassword} type="password" />
          </div>
          {mutation.error && <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{mutation.error.message}</p>}
          <Button className="mt-6 w-full" disabled={mutation.isPending}>{mutation.isPending ? "Working..." : mode === "login" ? "Log in" : "Register"}</Button>
          <button type="button" className="mt-4 w-full text-sm font-semibold text-brand" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "Need an account? Register" : "Already registered? Log in"}
          </button>
        </form>
      </section>
    </main>
  );
}

function Field({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block text-sm font-semibold text-[#48565f]">
      {label}
      <input
        className="mt-2 h-11 w-full rounded-md border border-[#d8d2c4] px-3 text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        type={type}
      />
    </label>
  );
}

