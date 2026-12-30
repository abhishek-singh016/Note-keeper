import React, { useEffect, useState } from "react";

const COLORS = ["plain", "yellow", "green", "blue", "pink"];
const BLANK = { title: "", content: "", color: "plain" };

async function api(url, method = "GET", body) {
  const res = await fetch("/api" + url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function AuthForm({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onLogin(await api(`/auth/${mode}`, "POST", Object.fromEntries(new FormData(e.target))));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>Keeper</h1>
      <p>Your notes, on every device.</p>
      <input name="email" type="email" placeholder="Email" aria-label="Email" required />
      <input name="password" type="password" placeholder="Password (8+ characters)" aria-label="Password" minLength="8" required />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}
      </button>
      <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "New here? Create an account" : "Have an account? Log in"}
      </button>
    </form>
  );
}

function Editor({ initial, onSave, onCancel }) {
  const [note, setNote] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setNote((n) => ({ ...n, [key]: value }));
  const blank = !note.title.trim() && !note.content.trim();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const saved = await onSave(note);
    setBusy(false);
    if (saved && !onCancel) setNote(BLANK);
  }

  return (
    <form className={`card editor ${note.color}`} onSubmit={submit}>
      <input placeholder="Title" aria-label="Title" maxLength="120" value={note.title} onChange={(e) => set("title", e.target.value)} />
      <textarea placeholder="Take a note..." aria-label="Note" rows="3" maxLength="5000" value={note.content} onChange={(e) => set("content", e.target.value)} />
      <div className="row">
        {COLORS.map((c) => (
          <button type="button" key={c} className={`dot ${c}`} aria-label={`${c} color`} aria-pressed={note.color === c} onClick={() => set("color", c)} />
        ))}
        <span className="grow" />
        {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
        <button className="primary" disabled={blank || busy}>Save</button>
      </div>
    </form>
  );
}

function Notes() {
  const [notes, setNotes] = useState(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  async function run(action) {
    setError("");
    try {
      await action();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }
  const load = async () => setNotes(await api("/notes"));
  useEffect(() => { run(load); }, []);

  const create = (note) => run(async () => { await api("/notes", "POST", note); await load(); });
  const update = (id, changes) => run(async () => { await api(`/notes/${id}`, "PATCH", changes); await load(); setEditing(null); });
  const remove = (id) => window.confirm("Delete this note?") &&
    run(async () => { await api(`/notes/${id}`, "DELETE"); await load(); });

  const q = query.trim().toLowerCase();
  const visible = (notes ?? []).filter((n) => `${n.title} ${n.content}`.toLowerCase().includes(q));

  return (
    <main>
      <Editor initial={BLANK} onSave={create} />
      <input className="search" type="search" placeholder="Search notes" aria-label="Search notes" value={query} onChange={(e) => setQuery(e.target.value)} />
      {error && <p className="error" role="alert">{error}</p>}
      {!notes && !error && <p className="status">Loading your notes...</p>}
      {notes && visible.length === 0 && <p className="status">{notes.length ? "No matching notes." : "No notes yet."}</p>}
      <div className="grid">
        {visible.map((n) => editing === n._id ? (
          <Editor key={n._id} initial={n} onSave={(changes) => update(n._id, changes)} onCancel={() => setEditing(null)} />
        ) : (
          <article key={n._id} className={`card ${n.color}`}>
            <h2>{n.title}</h2>
            <p>{n.content}</p>
            <div className="row">
              <button onClick={() => update(n._id, { pinned: !n.pinned })}>{n.pinned ? "📌 Unpin" : "Pin"}</button>
              <span className="grow" />
              <button onClick={() => setEditing(n._id)}>Edit</button>
              <button onClick={() => remove(n._id)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);
  useEffect(() => { api("/me").then(setUser).catch(() => setUser(null)); }, []);

  async function logout() {
    await api("/auth/logout", "POST");
    setUser(null);
  }

  return (
    <>
      <header>
        <strong>Keeper</strong>
        <span className="grow" />
        <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>{theme === "light" ? "Dark" : "Light"} mode</button>
        {user && <button onClick={logout} title={user.email}>Log out</button>}
      </header>
      {user === undefined && <p className="status">Loading...</p>}
      {user === null && <AuthForm onLogin={setUser} />}
      {user && <Notes />}
    </>
  );
}
