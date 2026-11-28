// Run with: node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { handleChecklist, STEP_IDS } from "../lib/checklist-core.mjs";

function memoryStore() {
  const data = new Map();
  return {
    async get(key) { return data.has(key) ? JSON.parse(data.get(key)) : null; },
    async setJSON(key, value) { data.set(key, JSON.stringify(value)); },
    _data: data
  };
}
const req = (method, body) => new Request("https://example.test/api/checklist", {
  method, body: body === undefined ? undefined : (typeof body === "string" ? body : JSON.stringify(body))
});
const fixed = () => new Date("2026-11-28T12:00:00Z");

test("GET on an empty store returns no steps", async () => {
  const res = await handleChecklist(req("GET"), memoryStore());
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { steps: {} });
});

test("POST marks a step done and GET returns it", async () => {
  const store = memoryStore();
  const res = await handleChecklist(req("POST", { id: "quote", done: true }), store, fixed);
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).steps.quote, { done: true, at: "2026-11-28T12:00:00.000Z" });
  const again = await (await handleChecklist(req("GET"), store)).json();
  assert.equal(again.steps.quote.done, true);
});

test("a step can be un-ticked", async () => {
  const store = memoryStore();
  await handleChecklist(req("POST", { id: "deposit", done: true }), store, fixed);
  const res = await handleChecklist(req("POST", { id: "deposit", done: false }), store, fixed);
  assert.equal((await res.json()).steps.deposit.done, false);
});

test("rejects unknown steps, bad values, bad JSON and huge bodies", async () => {
  const store = memoryStore();
  assert.equal((await handleChecklist(req("POST", { id: "nope", done: true }), store)).status, 400);
  assert.equal((await handleChecklist(req("POST", { id: "quote", done: "yes" }), store)).status, 400);
  assert.equal((await handleChecklist(req("POST", "{not json"), store)).status, 400);
  assert.equal((await handleChecklist(req("POST", "x".repeat(600)), store)).status, 413);
  assert.equal(store._data.size, 0, "nothing should be written");
});

test("unknown keys and malformed values in storage are never returned", async () => {
  const store = memoryStore();
  await store.setJSON("step:quote", { done: true, at: "x" });
  await store.setJSON("step:evil", { done: true });
  await store.setJSON("step:admin", { done: "no" });
  const body = await (await handleChecklist(req("GET"), store)).json();
  assert.deepEqual(Object.keys(body.steps), ["quote"]);
});

test("two people ticking different steps at the same moment both stick", async () => {
  // A store that pauses on every read, so the two requests interleave.
  const store = memoryStore();
  const realGet = store.get;
  store.get = async (k, o) => { const snapshot = await realGet(k, o); await new Promise(r => setTimeout(r, 5)); return snapshot; };
  await Promise.all([
    handleChecklist(req("POST", { id: "quote", done: true }), store, fixed),
    handleChecklist(req("POST", { id: "deposit", done: true }), store, fixed),
    handleChecklist(req("POST", { id: "admin", done: true }), store, fixed)
  ]);
  const body = await (await handleChecklist(req("GET"), store)).json();
  assert.deepEqual(Object.keys(body.steps).sort(), ["admin", "deposit", "quote"]);
});

test("other methods get 405", async () => {
  assert.equal((await handleChecklist(req("DELETE"), memoryStore())).status, 405);
});

test("step ids match the page", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const onPage = [...html.matchAll(/data-check="([a-z-]+)"/g)].map(m => m[1]);
  assert.deepEqual(onPage, STEP_IDS);
});
