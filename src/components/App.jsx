import React, { useEffect, useState } from "react";
import Header from "./Header";
import Footer from "./Footer";
import Note from "./Note";
import CreateArea from "./CreateArea";

const STORAGE_KEY = "keeper-notes";

function loadNotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function App() {
  const [notes, setNotes] = useState(loadNotes);
  const [query, setQuery] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Storage can be full or blocked; the app still works for this visit.
    }
  }, [notes]);

  function addNote(note) {
    setNotes((prev) => [{ ...note, id: makeId() }, ...prev]);
    setQuery("");
  }

  function updateNote(id, changes) {
    setNotes((prev) =>
      prev.map((note) => (note.id === id ? { ...note, ...changes } : note))
    );
  }

  function deleteNote(id) {
    setNotes((prev) => prev.filter((note) => note.id !== id));
  }

  const search = query.trim().toLowerCase();
  const visibleNotes = notes.filter((note) =>
    `${note.title} ${note.content}`.toLowerCase().includes(search)
  );

  return (
    <div>
      <Header />
      <CreateArea onAdd={addNote} />
      {notes.length > 0 && (
        <input
          className="search"
          type="search"
          aria-label="Search notes"
          placeholder="Search notes"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      )}
      {visibleNotes.length === 0 && (
        <p className="empty">
          {notes.length === 0
            ? "No notes yet. Add your first one."
            : "No notes match your search."}
        </p>
      )}
      <main className="notes">
        {visibleNotes.map((note) => (
          <Note
            key={note.id}
            note={note}
            onDelete={deleteNote}
            onUpdate={updateNote}
          />
        ))}
      </main>
      <Footer />
    </div>
  );
}

export default App;
