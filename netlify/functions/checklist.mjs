// Netlify Function: the shared booking checklist.
//   GET  /api/checklist                      -> { steps: { id: { done, at } } }
//   POST /api/checklist  { id, done }        -> same, after saving
// Ticks are stored in Netlify Blobs so everyone who opens the page sees them.
import { getStore } from "@netlify/blobs";
import { handleChecklist } from "../../lib/checklist-core.mjs";

export default async (req) => {
  const store = getStore("checklist", { consistency: "strong" });
  return handleChecklist(req, store);
};

export const config = { path: "/api/checklist" };
