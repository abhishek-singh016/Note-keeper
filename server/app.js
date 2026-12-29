import express from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import path from "node:path";

const User = mongoose.model("User", new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
}));

const Note = mongoose.model("Note", new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  title: { type: String, default: "", maxlength: 120 },
  content: { type: String, default: "", maxlength: 5000 },
  color: { type: String, enum: ["plain", "yellow", "green", "blue", "pink"], default: "plain" },
  pinned: { type: Boolean, default: false },
}, { timestamps: true }));

const cookie = {
  httpOnly: true,
  sameSite: "strict",
  secure: Boolean(process.env.RENDER),
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

function signIn(res, user) {
  const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
  res.cookie("token", token, cookie).json({ email: user.email });
}

function auth(req, res, next) {
  try {
    req.userId = jwt.verify(req.cookies.token, process.env.JWT_SECRET).id;
    next();
  } catch {
    res.status(401).json({ error: "Please log in" });
  }
}

function pick(body = {}) {
  const fields = ["title", "content", "color", "pinned"];
  return Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
}

export const app = express();
app.set("trust proxy", 1);
app.use(helmet(), express.json({ limit: "20kb" }), cookieParser());

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, message: { error: "Too many attempts. Try later." } });

app.post("/api/auth/:mode", limiter, async (req, res, next) => {
  const { mode } = req.params;
  if (mode === "logout") return res.clearCookie("token").json({});
  if (mode !== "login" && mode !== "register") return next();
  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email.trim()) ||
      typeof password !== "string" || password.length < 8 || password.length > 72) {
    return res.status(400).json({ error: "Enter a valid email and a password of 8 to 72 characters" });
  }
  const found = await User.findOne({ email: email.trim().toLowerCase() });
  if (mode === "register") {
    if (found) return res.status(409).json({ error: "That email is already registered" });
    return signIn(res, await User.create({ email, passwordHash: await bcrypt.hash(password, 12) }));
  }
  if (!found || !(await bcrypt.compare(password, found.passwordHash))) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  signIn(res, found);
});

app.get("/api/me", auth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: "Please log in" });
  res.json({ email: user.email });
});

app.get("/api/notes", auth, async (req, res) => {
  res.json(await Note.find({ user: req.userId }).sort({ pinned: -1, createdAt: -1 }));
});

app.post("/api/notes", auth, async (req, res) => {
  const data = pick(req.body);
  if (!String(data.title ?? "").trim() && !String(data.content ?? "").trim()) {
    return res.status(400).json({ error: "A note cannot be empty" });
  }
  res.status(201).json(await Note.create({ ...data, user: req.userId }));
});

app.patch("/api/notes/:id", auth, async (req, res) => {
  const note = await Note.findOneAndUpdate(
    { _id: req.params.id, user: req.userId }, pick(req.body), { returnDocument: "after", runValidators: true });
  if (!note) return res.status(404).json({ error: "Note not found" });
  res.json(note);
});

app.delete("/api/notes/:id", auth, async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!note) return res.status(404).json({ error: "Note not found" });
  res.json({});
});

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
app.use(express.static(path.resolve("dist")));

app.use((err, req, res, next) => {
  const bad = err.name === "ValidationError" || err.name === "CastError" || err.status === 400;
  if (!bad) console.error(err);
  res.status(bad ? 400 : 500).json({ error: bad ? "Invalid input" : "Something went wrong" });
});
