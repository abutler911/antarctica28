// Shared checklist logic, kept separate from the Netlify Function so it can be
// tested with a stand-in store.
//
// State shape: { "<step id>": { done: true|false, at: "<ISO time>" }, ... }

export const STEP_IDS = [
  "quote", "admin", "deposit", "insurance", "flights",
  "fares", "vikand", "balance", "gear", "departure"
];

const KEY = "state";
const MAX_BODY = 512;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

async function readState(store) {
  const raw = (await store.get(KEY, { type: "json" })) || {};
  // Only ever return known steps, in a predictable shape.
  const clean = {};
  for (const id of STEP_IDS) {
    if (raw[id] && typeof raw[id].done === "boolean") {
      clean[id] = { done: raw[id].done, at: String(raw[id].at || "") };
    }
  }
  return clean;
}

export async function handleChecklist(req, store, now = () => new Date()) {
  if (req.method === "GET") {
    return json({ steps: await readState(store) });
  }

  if (req.method === "POST") {
    const text = await req.text();
    if (text.length > MAX_BODY) return json({ error: "Request too large." }, 413);

    let body;
    try { body = JSON.parse(text); } catch { return json({ error: "Body must be JSON." }, 400); }

    const { id, done } = body || {};
    if (!STEP_IDS.includes(id)) return json({ error: "Unknown step." }, 400);
    if (typeof done !== "boolean") return json({ error: "'done' must be true or false." }, 400);

    const state = await readState(store);
    state[id] = { done, at: now().toISOString() };
    await store.setJSON(KEY, state);
    return json({ steps: state });
  }

  return new Response("Method not allowed", { status: 405, headers: { allow: "GET, POST" } });
}
