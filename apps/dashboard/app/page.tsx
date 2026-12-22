import Link from "next/link";

const stats = [["12", "Server terhubung"], ["24", "Template tersimpan"], ["48", "Total deployment"], ["Simulasi", "Status bot"]];
const history = [["Mitos Megathrusht", "Berhasil", "2 menit lalu"], ["Server Uji", "Gagal: izin bot kurang", "1 jam lalu"], ["Komunitas Belajar", "Berhasil", "Kemarin"]];
const templates = ["Mitos Megathrusht", "Gaming Community", "Minecraft Survival", "Pokémon Community"];

export default function Dashboard() {
  return (
    <div className="space-y-4 max-w-6xl">
      <p className="text-gold text-sm">Mode demo: semua angka dan riwayat di bawah adalah data contoh.</p>
      <section className="rounded-xl overflow-hidden bg-panel">
        <img src="/banner.png" alt="Banner Mitos Megathrusht" className="w-full" />
        <div className="p-4 flex flex-wrap gap-3 items-center justify-between">
          <div><h1 className="text-2xl font-bold">Discord Server Architect</h1>
          <p className="text-muted">Susun dan kelola dunia Discord Anda.</p></div>
          <Link href="/builder" className="btn">Mulai susun server</Link>
        </div>
      </section>
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(([v, l]) => <div key={l} className="card"><div className="text-2xl font-bold">{v}</div><div className="text-muted text-sm">{l}</div></div>)}
      </section>
      <section className="grid lg:grid-cols-2 gap-3">
        <div className="card"><h2 className="font-semibold mb-2">Riwayat deployment</h2>
          {history.map(([n, s, t]) => <div key={n} className="py-2 border-t border-ocean/30"><b>{n}</b><div className="text-sm text-muted">{s}, {t}</div></div>)}
        </div>
        <div className="card"><h2 className="font-semibold mb-2">Template populer</h2>
          {templates.map(t => <div key={t} className="py-2 border-t border-ocean/30">{t}</div>)}
        </div>
      </section>
    </div>
  );
}
