"use client";
import { useEffect, useState } from "react";
import { Item, parseTemplate, templates } from "@/lib/template";
import { DndContext, DragEndEvent, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

function Row({ item, active, onSelect }: { item: Item; active: boolean; onSelect: () => void }) {
  const s = useSortable({ id: item.id });
  const cat = item.type === "category";
  return (
    <button ref={s.setNodeRef} {...s.attributes} {...s.listeners} onClick={onSelect}
      style={{ transform: CSS.Translate.toString(s.transform), transition: s.transition }}
      className={`block w-full text-left rounded px-2 py-1 touch-none ${cat ? "font-bold text-gold mt-3" : "pl-6"} ${active ? "bg-ocean" : ""}`}>
      {cat ? "" : item.type === "voice" ? "🔊 " : "# "}{item.name}
    </button>
  );
}

export default function Builder() {
  const [items, setItems] = useState<Item[]>(templates[0].items);
  const [sel, setSel] = useState("welcome");
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("Memuat draft…");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("draft");
      if (saved) setItems(saved === "[]" ? [] : parseTemplate(saved));
      setReady(true);
    } catch {
      // Jangan menimpa draft yang gagal dibaca.
      setStatus("Draft tersimpan tidak bisa dibaca. Perubahan sekarang tidak disimpan.");
    }
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("draft", JSON.stringify(items));
      setStatus("Draft tersimpan di browser ini.");
    } catch {
      setStatus("Gagal menyimpan. Ekspor JSON agar perubahan tidak hilang.");
    }
  }, [items, ready]);
  const cats = items.filter(i => i.type === "category");
  const kids = (id: string) => items.filter(i => i.parent === id);
  const cur = items.find(i => i.id === sel);
  const patch = (p: Partial<Item>) => setItems(x => x.map(i => i.id === sel ? { ...i, ...p } : i));

  function add(type: Item["type"]) {
    const parent = type === "category" ? undefined : cur?.type === "category" ? cur.id : cur?.parent ?? cats[0]?.id;
    if (type !== "category" && !parent) return;
    const id = crypto.randomUUID();
    setItems(x => [...x, { id, type, parent, name: type === "category" ? "KATEGORI BARU" : "channel-baru", desc: "", hidden: false, readOnly: false }]);
    setSel(id);
  }
  function drag({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    setItems(x => {
      const a = x.find(i => i.id === active.id)!, b = x.find(i => i.id === over.id)!;
      if (a.parent !== b.parent) return x; // pindah kategori lewat panel kanan
      return arrayMove(x, x.indexOf(a), x.indexOf(b));
    });
  }
  function duplicate() {
    if (!cur) return;
    const id = crypto.randomUUID();
    const copies = kids(cur.id).map(k => ({ ...k, id: crypto.randomUUID(), parent: id }));
    setItems(x => [...x, { ...cur, id, name: cur.name + " (salinan)" }, ...copies]);
    setSel(id);
  }
  function remove() {
    if (cur && confirm(`Hapus "${cur.name}" dari draft?`)) setItems(x => x.filter(i => i.id !== sel && i.parent !== sel));
  }
  function exportJson() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(items, null, 2)], { type: "application/json" }));
    a.download = "mitos-template.json";
    a.click();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Visual Builder</h1>
      <p className="text-gold text-sm mb-3">{status} Belum terkirim ke Discord.</p>
      <div className="grid lg:grid-cols-[180px_1fr_280px] gap-3 items-start">
        <div className="card grid gap-2">
          <button className="btn" onClick={() => add("category")}>Tambah kategori</button>
          <button className="btn" onClick={() => add("text")}>Tambah text channel</button>
          <button className="btn" onClick={() => add("voice")}>Tambah voice channel</button>
          <button className="btn" onClick={exportJson}>Ekspor JSON</button>
        </div>
        <div className="card">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={drag}>
            <SortableContext items={cats.map(c => c.id)} strategy={verticalListSortingStrategy}>
              {cats.map(c => <div key={c.id}>
                <Row item={c} active={sel === c.id} onSelect={() => setSel(c.id)} />
                <SortableContext items={kids(c.id).map(k => k.id)} strategy={verticalListSortingStrategy}>
                  {kids(c.id).map(k => <Row key={k.id} item={k} active={sel === k.id} onSelect={() => setSel(k.id)} />)}
                </SortableContext>
              </div>)}
            </SortableContext>
          </DndContext>
        </div>
        <div className="card space-y-3 lg:sticky lg:top-3">
          {!cur ? <p className="text-muted">Pilih kategori atau channel untuk mengeditnya.</p> : <>
            <label className="block">Nama<input className="field" value={cur.name} onChange={e => patch({ name: e.target.value })} /></label>
            <label className="block">Deskripsi<textarea className="field" value={cur.desc} onChange={e => patch({ desc: e.target.value })} /></label>
            {cur.parent && <label className="block">Kategori<select className="field" value={cur.parent} onChange={e => patch({ parent: e.target.value })}>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
            <label className="flex gap-2"><input type="checkbox" checked={cur.hidden} onChange={e => patch({ hidden: e.target.checked })} />Hanya untuk staff</label>
            <label className="flex gap-2"><input type="checkbox" checked={cur.readOnly} onChange={e => patch({ readOnly: e.target.checked })} />Member hanya bisa membaca</label>
            <div className="flex gap-2"><button className="btn" onClick={duplicate}>Duplikat</button><button className="btn !bg-dragon" onClick={remove}>Hapus</button></div>
          </>}
        </div>
      </div>
    </div>
  );
}
