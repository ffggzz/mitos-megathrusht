// Membuat kategori dan channel dari file Ekspor JSON. Tidak pernah mengubah atau menghapus yang sudah ada.
import { readFile } from "node:fs/promises";
import { Client, GatewayIntentBits, ChannelType, PermissionFlagsBits as P } from "discord.js";

const { DISCORD_TOKEN, GUILD_ID } = process.env;
const apply = process.argv.includes("--apply");
const items = JSON.parse(await readFile(new URL("./template.json", import.meta.url), "utf8"));
if (!DISCORD_TOKEN || !GUILD_ID) throw new Error("Isi DISCORD_TOKEN dan GUILD_ID di file .env");

const types = { category: ChannelType.GuildCategory, text: ChannelType.GuildText, voice: ChannelType.GuildVoice };
const norm = s => s.toLowerCase().trim().replace(/\s+/g, "-");
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once("clientReady", run);

async function run() {
  try {
    const guild = await client.guilds.fetch(GUILD_ID);
    const existing = [...(await guild.channels.fetch()).values()].filter(Boolean);
    console.log(`Server: ${guild.name}${apply ? "" : " (SIMULASI, tidak ada yang dibuat)"}`);

    async function ensure(item, parent) {
      const found = existing.find(c => c.type === types[item.type] && norm(c.name) === norm(item.name) && (item.type === "category" || c.parentId === parent));
      if (found) { console.log("Lewati (sudah ada):", item.name); return found.id; }
      console.log(apply ? "Membuat:" : "Akan dibuat:", item.name);
      if (!apply) return `baru-${item.id}`;
      const deny = [];
      if (item.hidden) deny.push(P.ViewChannel);
      if (item.readOnly) deny.push(P.SendMessages);
      const overwrites = deny.length ? [{ id: guild.id, deny }] : [];
      if (deny.length) overwrites.push({ id: client.user.id, allow: [P.ViewChannel, P.SendMessages] });
      const channel = await guild.channels.create({
        name: item.name, type: types[item.type], parent,
        topic: item.type === "text" && item.desc ? item.desc : undefined,
        permissionOverwrites: overwrites,
      });
      return channel.id;
    }

    for (const cat of items.filter(i => i.type === "category")) {
      const id = await ensure(cat);
      for (const child of items.filter(i => i.parent === cat.id)) await ensure(child, id);
    }
    console.log("Selesai.");
  } catch (e) {
    console.error("Gagal:", e.message);
    process.exitCode = 1;
  } finally {
    await client.destroy();
  }
}

await client.login(DISCORD_TOKEN);
