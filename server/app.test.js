import { test, before, after } from "node:test";
import assert from "node:assert";
import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { app } from "./app.js";

let db;
before(async () => {
  process.env.JWT_SECRET = "test-secret";
  db = await MongoMemoryServer.create();
  await mongoose.connect(db.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await db.stop();
});

async function signUp(email) {
  const agent = request.agent(app);
  await agent.post("/api/auth/register").send({ email, password: "password123" }).expect(200);
  return agent;
}

test("notes require login", async () => {
  await request(app).get("/api/notes").expect(401);
});

test("users can only see and change their own notes", async () => {
  const asha = await signUp("asha@example.com");
  const ravi = await signUp("ravi@example.com");
  const { body } = await asha.post("/api/notes").send({ content: "private" }).expect(201);

  assert.deepStrictEqual((await ravi.get("/api/notes")).body, []);
  await ravi.patch(`/api/notes/${body._id}`).send({ content: "hacked" }).expect(404);
  await ravi.delete(`/api/notes/${body._id}`).expect(404);
  await asha.patch(`/api/notes/${body._id}`).send({ pinned: true }).expect(200);
  await asha.delete(`/api/notes/${body._id}`).expect(200);
});

test("rejects empty notes and weak passwords", async () => {
  const meera = await signUp("meera@example.com");
  await meera.post("/api/notes").send({ title: " " }).expect(400);
  await request(app).post("/api/auth/register").send({ email: "a@b.co", password: "123" }).expect(400);
});
