import { useState } from "react";
import {
  createPolicy,
  listPolicies,
  searchPolicies,
  useQuery,
} from "wasp/client/operations";
import { vi } from "../i18n/vi";
import type { PolicySearchHit } from "./retriever";

// Admin Policy UI (#18): search preview (accent-insensitive) + create form.
// Mutations are ADMIN-enforced server-side; search excludes inactive docs.
export function KnowledgePage() {
  const { data: policies } = useQuery(listPolicies);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PolicySearchHit[] | null>(null);
  const [form, setForm] = useState({ title: "", category: "", content: "" });
  const [message, setMessage] = useState("");

  async function runSearch(e: { preventDefault: () => void }) {
    e.preventDefault();
    try {
      setHits(await searchPolicies({ query, limit: 10 }));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error");
    }
  }

  async function submitCreate(e: { preventDefault: () => void }) {
    e.preventDefault();
    try {
      await createPolicy(form);
      setMessage(vi.catalog.saved);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error");
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-8">
      <h1 className="text-2xl font-bold">{vi.knowledge.title}</h1>

      <form onSubmit={runSearch} className="mt-6 flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={vi.knowledge.searchPlaceholder}
          className="w-full border p-2"
        />
        <button type="submit" className="border bg-neutral-900 px-4 py-2 text-white">
          {vi.knowledge.search}
        </button>
      </form>
      {hits !== null && (
        <ul className="mt-3 space-y-2 text-sm">
          {hits.length === 0 && <li>{vi.knowledge.noResults}</li>}
          {hits.map((hit) => (
            <li key={hit.id} className="border p-3">
              <strong>{hit.title}</strong> · v{hit.version} · {hit.category}
              <p className="mt-1 text-neutral-600">{hit.snippet}</p>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 font-semibold">{vi.knowledge.createPolicy}</h2>
      <form onSubmit={submitCreate} className="mt-2 space-y-2">
        <input
          required
          placeholder={vi.knowledge.policyTitle}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="block w-full border p-2"
        />
        <input
          required
          placeholder={vi.knowledge.policyCategory}
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="block w-full border p-2"
        />
        <textarea
          required
          rows={5}
          placeholder={vi.knowledge.policyContent}
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          className="block w-full border p-2"
        />
        <button type="submit" className="border bg-neutral-900 px-4 py-2 text-white">
          {vi.knowledge.createPolicy}
        </button>
      </form>
      {message && <p className="mt-3 text-sm text-green-700">{message}</p>}

      <h2 className="mt-10 font-semibold">{vi.knowledge.active} / {vi.knowledge.deactivate}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {(policies ?? []).map((p) => (
          <li key={p.id}>
            {p.title} · v{p.version} · {p.category} ·{" "}
            {p.isActive ? vi.knowledge.active : vi.knowledge.deactivate}
          </li>
        ))}
      </ul>
    </div>
  );
}
