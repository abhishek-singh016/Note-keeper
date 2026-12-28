import React, { useState } from "react";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";

function Note({ note, onDelete, onUpdate }) {
  const [draft, setDraft] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
  }

  function handleSave(event) {
    event.preventDefault();
    if (!draft.title.trim() && !draft.content.trim()) return;
    onUpdate(note.id, draft);
    setDraft(null);
  }

  if (draft) {
    return (
      <form className="note" onSubmit={handleSave}>
        <input
          name="title"
          aria-label="Edit title"
          value={draft.title}
          onChange={handleChange}
        />
        <textarea
          name="content"
          aria-label="Edit note"
          rows="4"
          value={draft.content}
          onChange={handleChange}
        />
        <div className="actions">
          <button type="button" onClick={() => setDraft(null)}>Cancel</button>
          <button type="submit">Save</button>
        </div>
      </form>
    );
  }

  return (
    <article className="note">
      <h2>{note.title}</h2>
      <p>{note.content}</p>
      <div className="actions">
        <button
          aria-label="Edit"
          onClick={() => setDraft({ title: note.title, content: note.content })}
        >
          <EditIcon />
        </button>
        <button aria-label="Delete" onClick={() => onDelete(note.id)}>
          <DeleteIcon />
        </button>
      </div>
    </article>
  );
}

export default Note;
