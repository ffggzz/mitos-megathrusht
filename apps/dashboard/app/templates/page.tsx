"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Item, parseTemplate, templates } from "@/lib/template";

export default function Templates() {
  const router = useRouter();
  const [list, setList] = useState(templates);
  const [sel, setSel] = useState(0);
  const [msg, setMsg] = useState("");
  const cur = list[sel];

  async function importFile(file?: File) {
    if (!file) return;
    try {
      const items: Item[] = parseTemplate(await file.text());
      setSel(list.length);
      setList([...list, { name: file.name.replace(/\.json$/i, ""), items }]);
      setMsg("Template berhasil diimpor.");
    } catch (e) {
      setMsg(e instanceof SyntaxError ? "File bukan JSON yang valid." : (e as Error).message);
    }
  }
  function use() {
    try {
      sessionStorage.setItem("template", JSON.stringify(cur.items));
      router.push("/builder");
    } catch {
      setMsg("Browser memblokir penyimpanan, template tidak bisa dibuka.");
    }
  }

  return (
    <div className="max-w-5xl space-y-3">
      <h1 className="text-2xl font-bold">Template Library</h1>
      <label className="block">Impor template (JSON)
        <input type="file" accept=".json" className="field" onChange={e => { importFile(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <p role="status" className="text-gold text-sm">{msg || "Template impor hilang jika halaman dimuat ulang."}</p>
      <div className="grid md:grid-cols-[240px_1fr] gap-3 items-start">
        <div className="card grid gap-2">
          {list.map((t, i) => <button key={i} onClick={() => setSel(i)} aria-pressed={i === sel}
            className={`text-left rounded-lg p-2 ${i === sel ? "bg-ocean" : "hover:bg-deep"}`}>{t.name}</button>)}
        </div>
        <div className="card">
          <div className="flex justify-between gap-2 mb-2">
            <h2 className="font-semibold">{cur.name}</h2>
            <button className="btn" onClick={use}>Buka di Visual Builder</button>
          </div>
          {cur.items.filter(i => i.type === "category").map(c => <div key={c.id} className="mt-3">
            <b className="text-gold">{c.name}</b>
            {cur.items.filter(i => i.parent === c.id).map(k => <div key={k.id} className="pl-4 text-muted">{k.type === "voice" ? "🔊" : "#"} {k.name}</div>)}
          </div>)}
        </div>
      </div>
    </div>
  );
}
