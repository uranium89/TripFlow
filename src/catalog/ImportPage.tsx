import { useState } from "react";
import { commitImport, dryRunImport } from "wasp/client/operations";
import { vi } from "../i18n/vi";

// Import page (#17): paste CSV/JSON (or pick a file to load its text), run a
// dry-run first, then commit. Server enforces ADMIN-only + 5MB limit.
export function ImportPage() {
  const [fileName, setFileName] = useState("catalog.csv");
  const [content, setContent] = useState("");
  const [result, setResult] = useState<string>("");

  async function onFile(e: { target: { files: FileList | null } }) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setContent(await file.text());
  }

  async function runDryRun() {
    try {
      const res = await dryRunImport({ fileName, content });
      setResult(
        `Valid: ${res.validCount} · Errors: ${res.errorCount}` +
          (res.errors[0]
            ? ` · Row ${res.errors[0].row}: ${res.errors[0].message}`
            : ""),
      );
    } catch (err) {
      setResult(err instanceof Error ? err.message : "Error");
    }
  }

  async function runCommit() {
    try {
      const res = await commitImport({ fileName, content });
      setResult(`${vi.catalog.saved} Tours: ${res.tours} · Departures: ${res.departures}`);
    } catch (err) {
      setResult(err instanceof Error ? err.message : "Error");
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl p-8">
      <h1 className="text-2xl font-bold">Import catalog</h1>
      <p className="mt-2 text-sm text-neutral-600">{vi.catalog.title} · CSV/JSON ≤ 5MB</p>
      <input type="file" accept=".csv,.json" onChange={onFile} className="mt-4 block" />
      <input
        value={fileName}
        onChange={(e) => setFileName(e.target.value)}
        className="mt-2 block w-full border p-2"
        aria-label="fileName"
      />
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        rows={12}
        className="mt-2 block w-full border p-2 font-mono text-xs"
        placeholder={vi.catalog.code + ",…"}
      />
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={runDryRun} className="border px-4 py-2">
          Dry-run
        </button>
        <button
          type="button"
          onClick={runCommit}
          className="border bg-neutral-900 px-4 py-2 text-white"
        >
          Commit import
        </button>
      </div>
      {result && <p className="mt-3 text-sm">{result}</p>}
    </div>
  );
}
