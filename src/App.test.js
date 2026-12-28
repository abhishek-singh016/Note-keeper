import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import App from "./components/App";

beforeEach(() => localStorage.clear());

function addNote(text) {
  const box = screen.getByLabelText("Note");
  fireEvent.focus(box);
  fireEvent.change(box, { target: { value: text } });
  fireEvent.click(screen.getByLabelText("Add note"));
}

test("adds a note and keeps it after a reload", () => {
  const { unmount } = render(<App />);
  addNote("Buy milk");
  unmount();
  render(<App />);
  expect(screen.getByText("Buy milk")).toBeTruthy();
});

test("edits and deletes a note", () => {
  render(<App />);
  addNote("Old text");
  fireEvent.click(screen.getByLabelText("Edit"));
  fireEvent.change(screen.getByLabelText("Edit note"), {
    target: { value: "New text" },
  });
  fireEvent.click(screen.getByText("Save"));
  expect(screen.getByText("New text")).toBeTruthy();
  fireEvent.click(screen.getByLabelText("Delete"));
  expect(screen.queryByText("New text")).toBeNull();
});
