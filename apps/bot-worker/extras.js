// Membuat role, memberi staff akses ke channel tersembunyi, dan mengirim embed welcome.
import { readFile } from "node:fs/promises";
import { Client, GatewayIntentBits, ChannelType, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder, AttachmentBuilder } from "discord.js";

const { DISCORD_TOKEN, GUILD_ID } = process.env;
const apply = process.argv.includes("--apply");
if (!DISCORD_TOKEN || !GUILD_ID) throw new Error("Isi DISCORD_TOKEN dan GUILD_ID di file .env");
const items = JSON.parse(await readFile(new URL("./template.json", import.meta.url), "utf8"));

// Urut dari tertinggi. Role dibuat TANPA izin server apa pun.
const roles = [["Mythos King", 0xf5c66b], ["Mythos Guardian", 0x35d9ff], ["Administrator", 0xd93636], ["Moderator", 0x287bff],
  ["Event Organizer", 0xe89a4a], ["Mythical Adventurer", 0x9b7bff], ["Pokémon Trainer", 0xff6b6b], ["Member", 0xf4f7ff], ["New Adventurer", 0x9aaac5]];
const staff = roles.slice(0, 4).map(r => r[0]);
const title = "Selamat datang, Petualang!";
const norm = s => s.toLowerCase().trim().replace(/\s+/g, "-");
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once("clientReady", async () => {
  try {
    const guild = await client.guilds.fetch(GUILD_ID);
    console.log(`Server: ${guild.name}${apply ? "" : " (SIMULASI)"}`);
    const existing = [...(await guild.roles.fetch()).values()];
    const staffRoles = [];
    for (const [name, color] of roles) {
      let role = existing.find(r => r.name === name);
      console.log(role ? "Role sudah ada:" : "Role baru:", name);
      if (!role && apply) role = await guild.roles.create({ name, colors: { primaryColor: color }, permissions: [], hoist: staff.includes(name) });
      if (role && staff.includes(name)) staffRoles.push(role);
    }

    const channels = [...(await guild.channels.fetch()).values()].filter(Boolean);
    const cats = items.filter(i => i.type === "category");
    for (const item of items.filter(i => i.hidden)) {
      const parent = cats.find(c => c.id === item.parent);
      const channel = channels.find(c => norm(c.name) === norm(item.name) &&
        (parent ? norm(c.parent?.name ?? "") === norm(parent.name) : c.type === ChannelType.GuildCategory));
      if (!channel) continue;
      console.log("Akses staff:", channel.name);
      if (apply) for (const role of staffRoles) await channel.permissionOverwrites.edit(role, { ViewChannel: true });
    }

    const find = end => channels.find(c => c.type === ChannelType.GuildText && norm(c.name).endsWith(end));
    const welcome = find("welcome"), rules = find("rules");
    if (!welcome) return console.log("Channel welcome tidak ditemukan.");
    const recent = await welcome.messages.fetch({ limit: 50 });
    if (recent.some(m => m.author.id === client.user.id && m.embeds[0]?.title === title)) return console.log("Embed welcome sudah ada.");
    console.log("Embed welcome ke:", welcome.name);
    if (!apply) return;
    const embed = new EmbedBuilder().setColor(0x287bff).setTitle(title)
      .setDescription("Kamu telah tiba di **Mitos Megathrusht**, dunia Survival Multiplayer dan Pokémon Series.\n\n**Mulai dari sini:**\n1. Baca rules.\n2. Perkenalkan diri di introductions.\n3. Cari teman bermain di looking-for-party.")
      .setImage("attachment://banner.png");
    await welcome.send({
      embeds: [embed],
      files: [new AttachmentBuilder(new URL("../dashboard/public/banner.png", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"), { name: "banner.png" })],
      components: rules ? [new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel("Baca rules").setStyle(ButtonStyle.Link).setURL(`https://discord.com/channels/${guild.id}/${rules.id}`))] : [],
    });
    console.log("Selesai.");
  } catch (e) {
    console.error("Gagal:", e.message);
    process.exitCode = 1;
  } finally {
    await client.destroy();
  }
});

await client.login(DISCORD_TOKEN);
