import React, { useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import { Fab, Zoom } from "@mui/material";

const EMPTY = { title: "", content: "" };

function CreateArea({ onAdd }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [note, setNote] = useState(EMPTY);
  const isBlank = !note.title.trim() && !note.content.trim();

  function handleChange(event) {
    const { name, value } = event.target;
    setNote((prev) => ({ ...prev, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (isBlank) return;
    onAdd(note);
    setNote(EMPTY);
    setIsExpanded(false);
  }

  return (
    <form className="create-note" onSubmit={handleSubmit}>
      {isExpanded && (
        <input
          name="title"
          aria-label="Title"
          placeholder="Title"
          value={note.title}
          onChange={handleChange}
        />
      )}
      <textarea
        name="content"
        aria-label="Note"
        placeholder="Take a note..."
        rows={isExpanded ? 3 : 1}
        value={note.content}
        onFocus={() => setIsExpanded(true)}
        onChange={handleChange}
      />
      <Zoom in={isExpanded}>
        <Fab type="submit" aria-label="Add note" disabled={isBlank}>
          <AddIcon />
        </Fab>
      </Zoom>
    </form>
  );
}

export default CreateArea;
