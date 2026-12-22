import { useState } from "react";
import {
  createDeparture,
  createTour,
  getTours,
  useQuery,
} from "wasp/client/operations";
import { vi } from "../i18n/vi";

// Admin catalog page (#16): Vietnamese UI, ADMIN mutations (server enforces
// 403 for SALES_*), read-only listing for other roles.
export function CatalogPage() {
  const { data: tours, isLoading, error } = useQuery(getTours);
  const [message, setMessage] = useState<string>("");
  const [form, setForm] = useState({
    code: "",
    title: "",
    slug: "",
    category: "DOMESTIC" as "DOMESTIC" | "OUTBOUND",
    durationDays: "3",
    depositPercent: "30",
    holdTtlHours: "24",
  });
  const [depForm, setDepForm] = useState({
    tourId: "",
    departureDate: "",
    returnDate: "",
    adultPriceVnd: "",
    childPriceVnd: "",
    capacity: "",
  });

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [key]: e.target.value });
  const setDep =
    (key: keyof typeof depForm) => (e: { target: { value: string } }) =>
      setDepForm({ ...depForm, [key]: e.target.value });

  async function submitTour(e: { preventDefault: () => void }) {
    e.preventDefault();
    try {
      await createTour({
        code: form.code,
        title: form.title,
        slug: form.slug,
        category: form.category,
        durationDays: Number(form.durationDays),
        depositPercent: Number(form.depositPercent),
        holdTtlHours: Number(form.holdTtlHours),
        reminderDays: [14, 7, 3, 1],
      });
      setMessage(vi.catalog.saved);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : vi.catalogErrors.invalidInput);
    }
  }

  async function submitDeparture(e: { preventDefault: () => void }) {
    e.preventDefault();
    try {
      await createDeparture({
        tourId: depForm.tourId,
        departureDate: depForm.departureDate,
        returnDate: depForm.returnDate,
        adultPriceVnd: Number(depForm.adultPriceVnd),
        childPriceVnd: Number(depForm.childPriceVnd || "0"),
        capacity: Number(depForm.capacity),
      });
      setMessage(vi.catalog.saved);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : vi.catalogErrors.invalidInput);
    }
  }

  if (isLoading) return <p className="p-8">{vi.common.loading}</p>;
  if (error) return <p className="p-8">{error.message}</p>;

  return (
    <div className="mx-auto w-full max-w-6xl p-8">
      <h1 className="text-2xl font-bold">{vi.catalog.title}</h1>
      <p className="mt-1 text-sm">
        <a className="underline" href="/admin/catalog/import">Import CSV/JSON</a>
      </p>
      {message && <p className="mt-2 text-sm text-green-700">{message}</p>}

      <h2 className="mt-8 font-semibold">{vi.catalog.createTour}</h2>
      <form onSubmit={submitTour} className="mt-2 flex flex-wrap gap-2">
        <input required placeholder={vi.catalog.code} value={form.code} onChange={set("code")} className="border p-2" />
        <input required placeholder={vi.catalog.tourTitle} value={form.title} onChange={set("title")} className="border p-2" />
        <input required placeholder={vi.catalog.slug} value={form.slug} onChange={set("slug")} className="border p-2" />
        <select value={form.category} onChange={set("category")} className="border p-2">
          <option value="DOMESTIC">{vi.catalog.domestic}</option>
          <option value="OUTBOUND">{vi.catalog.outbound}</option>
        </select>
        <input required type="number" min="1" placeholder={vi.catalog.durationDays} value={form.durationDays} onChange={set("durationDays")} className="border p-2" />
        <input required type="number" min="1" max="100" placeholder={vi.catalog.depositPercent} value={form.depositPercent} onChange={set("depositPercent")} className="border p-2" />
        <input required type="number" min="1" placeholder={vi.catalog.holdTtlHours} value={form.holdTtlHours} onChange={set("holdTtlHours")} className="border p-2" />
        <button type="submit" className="border bg-neutral-900 px-4 py-2 text-white">{vi.catalog.createTour}</button>
      </form>

      <h2 className="mt-8 font-semibold">{vi.catalog.createDeparture}</h2>
      <form onSubmit={submitDeparture} className="mt-2 flex flex-wrap gap-2">
        <select required value={depForm.tourId} onChange={setDep("tourId")} className="border p-2">
          <option value="" disabled>{vi.catalog.code}</option>
          {(tours ?? []).map((t) => (
            <option key={t.id} value={t.id}>{t.code}</option>
          ))}
        </select>
        <input required type="date" value={depForm.departureDate} onChange={setDep("departureDate")} className="border p-2" aria-label={vi.catalog.departureDate} />
        <input required type="date" value={depForm.returnDate} onChange={setDep("returnDate")} className="border p-2" aria-label={vi.catalog.returnDate} />
        <input required type="number" min="0" step="1000" placeholder={vi.catalog.adultPriceVnd} value={depForm.adultPriceVnd} onChange={setDep("adultPriceVnd")} className="border p-2" />
        <input type="number" min="0" step="1000" placeholder={vi.catalog.childPriceVnd} value={depForm.childPriceVnd} onChange={setDep("childPriceVnd")} className="border p-2" />
        <input required type="number" min="0" placeholder={vi.catalog.capacity} value={depForm.capacity} onChange={setDep("capacity")} className="border p-2" />
        <button type="submit" className="border bg-neutral-900 px-4 py-2 text-white">{vi.catalog.createDeparture}</button>
      </form>

      <table className="mt-10 w-full border text-left text-sm">
        <thead>
          <tr className="border-b">
            <th className="p-2">{vi.catalog.code}</th>
            <th className="p-2">{vi.catalog.tourTitle}</th>
            <th className="p-2">{vi.catalog.category}</th>
            <th className="p-2">{vi.catalog.depositPercent}</th>
            <th className="p-2">{vi.catalog.seatsHeld} / {vi.catalog.seatsBooked}</th>
          </tr>
        </thead>
        <tbody>
          {(tours ?? []).map((t) => (
            <tr key={t.id} className="border-b">
              <td className="p-2">{t.code}</td>
              <td className="p-2">{t.title}</td>
              <td className="p-2">{t.category === "DOMESTIC" ? vi.catalog.domestic : vi.catalog.outbound}</td>
              <td className="p-2">{t.depositPercent}%</td>
              <td className="p-2">
                {t.departures.map((d) => `${d.seatsHeld}/${d.seatsBooked}`).join(", ") || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
