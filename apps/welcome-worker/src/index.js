const defaults = { enabled: false, channel: "", role: "", title: "Selamat datang, Petualang!", image: "",
  message: "Halo {user}, selamat datang di {server}!\nBaca rules, lalu perkenalkan dirimu." };

async function get(env, key, fallback) {
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT)").run();
  const row = await env.DB.prepare("SELECT value FROM kv WHERE key=?").bind(key).first();
  return row ? JSON.parse(row.value) : fallback;
}
const put = (env, key, value) => env.DB.prepare("INSERT OR REPLACE INTO kv VALUES (?,?)").bind(key, JSON.stringify(value)).run();

async function api(env, path, method = "GET", body) {
  const res = await fetch("https://discord.com/api/v10" + path, {
    method, body: body && JSON.stringify(body),
    headers: { Authorization: `Bot ${env.DISCORD_TOKEN}`, "Content-Type": "application/json", "User-Agent": "DiscordBot (mitos, 1.0)" },
  });
  if (!res.ok) throw new Error(`Discord ${res.status} pada ${method} ${path.split("?")[0]}`);
  return res.status === 204 ? null : res.json();
}

function send(env, cfg, server, userId) {
  const fill = s => s.replaceAll("{user}", userId ? `<@${userId}>` : "Petualang").replaceAll("{server}", server);
  return api(env, `/channels/${cfg.channel}/messages`, "POST", {
    content: userId ? `<@${userId}>` : "",
    allowed_mentions: { users: userId ? [userId] : [] },
    embeds: [{ title: fill(cfg.title), description: fill(cfg.message), color: 0x287bff, image: cfg.image ? { url: cfg.image } : undefined }],
  });
}

async function check(env) {
  const cfg = await get(env, "config", defaults);
  if (!cfg.enabled) return;
  let cursor = await get(env, "cursor", Date.now());
  let status = "OK";
  try {
    const members = [];
    let after = "0";
    for (let page = 0; page < 3; page++) {
      const batch = await api(env, `/guilds/${env.GUILD_ID}/members?limit=1000&after=${after}`);
      members.push(...batch);
      if (batch.length < 1000) break;
      after = batch.at(-1).user.id;
    }
    const fresh = members.filter(m => !m.user.bot && Date.parse(m.joined_at) > cursor)
      .sort((a, b) => Date.parse(a.joined_at) - Date.parse(b.joined_at)).slice(0, 10);
    if (fresh.length) {
      const guild = await api(env, `/guilds/${env.GUILD_ID}`);
      for (const m of fresh) {
        await send(env, cfg, guild.name, m.user.id);
        cursor = Date.parse(m.joined_at);
        await put(env, "cursor", cursor); // simpan segera agar tidak terkirim dobel
        if (cfg.role) await api(env, `/guilds/${env.GUILD_ID}/members/${m.user.id}/roles/${cfg.role}`, "PUT")
          .catch(e => { status = e.message; });
      }
    }
  } catch (e) {
    status = e.message;
  }
  await put(env, "cursor", cursor);
  await put(env, "status", `${status} (${new Date().toISOString()})`);
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function page(env, origin, note = "") {
  const cfg = await get(env, "config", { ...defaults, image: origin + "/banner.png" });
  const [channels, roles] = await Promise.all([api(env, `/guilds/${env.GUILD_ID}/channels`), api(env, `/guilds/${env.GUILD_ID}/roles`)]);
  const options = (list, selected) => `<option value="">(tidak ada)</option>` +
    list.map(x => `<option value="${x.id}"${x.id === selected ? " selected" : ""}>${esc(x.name)}</option>`).join("");
  return new Response(`<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Welcome Bot · Mitos Megathrusht</title>
<style>body{background:#080F24;color:#F4F7FF;font-family:system-ui;max-width:560px;margin:auto;padding:16px}
input:not([type=checkbox]),select,textarea{width:100%;box-sizing:border-box;margin:4px 0 14px;padding:8px;background:#101B35;color:inherit;border:1px solid #1459B8;border-radius:8px}
button{background:#1459B8;color:inherit;border:0;border-radius:8px;padding:10px 16px;margin-right:8px}img{width:100%;border-radius:12px}</style>
<img src="/banner.png" alt="Mitos Megathrusht"><h1>Welcome Bot</h1><p style="color:#F5C66B">${esc(note)}</p>
<form method="post">
<label><input type="checkbox" name="enabled"${cfg.enabled ? " checked" : ""}> Aktifkan sambutan otomatis</label><br><br>
<label>Channel<select name="channel">${options(channels.filter(c => c.type === 0), cfg.channel)}</select></label>
<label>Role otomatis<select name="role">${options(roles.filter(r => !r.managed && r.id !== env.GUILD_ID), cfg.role)}</select></label>
<label>Judul<input name="title" maxlength="200" value="${esc(cfg.title)}"></label>
<label>Pesan ({user}, {server})<textarea name="message" rows="6" maxlength="2000">${esc(cfg.message)}</textarea></label>
<label>URL gambar<input name="image" type="url" value="${esc(cfg.image)}"></label>
<button name="action" value="save">Simpan</button><button name="action" value="test">Simpan & kirim tes</button>
</form><p>Pengecekan terakhir: ${esc(await get(env, "status", "belum ada"))}</p>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const expected = "Basic " + btoa("admin:" + env.ADMIN_PASSWORD);
    if (!env.ADMIN_PASSWORD || request.headers.get("Authorization") !== expected)
      return new Response("Perlu login", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="Mitos"' } });
    if (url.pathname !== "/") return new Response("Tidak ditemukan", { status: 404 });
    try {
      if (request.method !== "POST") return await page(env, url.origin);
      if (request.headers.get("Origin") !== url.origin) return new Response("Ditolak", { status: 403 });
      const f = await request.formData();
      const cfg = { enabled: f.has("enabled") };
      for (const k of ["channel", "role", "title", "message", "image"]) cfg[k] = String(f.get(k) ?? "");
      if ((cfg.enabled || f.get("action") === "test") && !cfg.channel) return await page(env, url.origin, "Pilih channel dulu. Belum disimpan.");
      const old = await get(env, "config", defaults);
      if (cfg.enabled && !old.enabled) await put(env, "cursor", Date.now()); // member lama tidak disambut ulang
      await put(env, "config", cfg);
      if (f.get("action") === "test") await send(env, cfg, "Mitos Megathrusht");
      return await page(env, url.origin, f.get("action") === "test" ? "Tersimpan, tes terkirim." : "Tersimpan.");
    } catch (e) {
      return new Response("Gagal: " + e.message, { status: 500 });
    }
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(check(env));
  },
};
