// Shared checklist logic, kept separate from the Netlify Function so it can be
// tested with a stand-in store.
//
// Each step is stored under its own key ("step:<id>" -> { done, at }), so two
// people ticking different steps at the same moment can never overwrite each
// other. (Two changes to the *same* step: the later one wins, as you'd expect.)

export const STEP_IDS = [
  "quote", "admin", "deposit", "insurance", "flights",
  "fares", "vikand", "balance", "gear", "departure"
];

const MAX_BODY = 512;
const keyFor = (id) => "step:" + id;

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
  const values = await Promise.all(STEP_IDS.map((id) => store.get(keyFor(id), { type: "json" })));
  const state = {};
  STEP_IDS.forEach((id, i) => {
    const v = values[i];
    if (v && typeof v.done === "boolean") state[id] = { done: v.done, at: String(v.at || "") };
  });
  return state;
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

    await store.setJSON(keyFor(id), { done, at: now().toISOString() });
    return json({ steps: await readState(store) });
  }

  return new Response("Method not allowed", { status: 405, headers: { allow: "GET, POST" } });
}
