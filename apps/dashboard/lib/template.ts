export type Item = { id: string; name: string; type: "category" | "text" | "voice"; parent?: string; desc: string; hidden: boolean; readOnly: boolean };

const seed: Record<string, string[]> = {
  "THE GATEWAY": ["welcome", "rules", "announcements", "server-updates"],
  "KINGDOM HALL": ["general-chat", "introductions", "media-gallery", "community-chat"],
  "ADVENTURER'S GUILD": ["looking-for-party", "quests", "community-events", "achievements"],
  "MYTHICAL REALM": ["survival-chat", "exploration", "building-showcase", "minecraft-help"],
  "POKÉMON SERIES": ["pokemon-chat", "pokemon-trading", "pokemon-battles", "pokemon-showcase"],
  "COMMUNITY HUB": ["gaming-chat", "recommendations", "voice-lounge", "music-lounge"],
  "STAFF SANCTUARY": ["staff-chat", "moderation-logs", "reports", "staff-announcements"],
};
export function build(data: Record<string, string[]>): Item[] {
  return Object.entries(data).flatMap(([c, list]) => [
    { id: c, name: c, type: "category" as const, desc: "", hidden: c.includes("STAFF"), readOnly: false },
    ...list.map(n => ({ id: `${c}/${n}`, name: n, type: n.endsWith("lounge") ? "voice" as const : "text" as const, parent: c, desc: "", hidden: c.includes("STAFF"), readOnly: c === "THE GATEWAY" })),
  ]);
}

export const templates = [
  { name: "Mitos Megathrusht", items: build(seed) },
  { name: "Gaming Community", items: build({ INFO: ["rules", "announcements"], GAMING: ["gaming-chat", "looking-for-party", "squad-lounge"], STAFF: ["staff-chat"] }) },
  { name: "Minecraft Survival", items: build({ INFO: ["rules", "server-ip"], SURVIVAL: ["survival-chat", "building-showcase", "minecraft-help", "mining-lounge"], STAFF: ["staff-chat", "reports"] }) },
  { name: "Pokémon Community", items: build({ INFO: ["rules", "announcements"], "POKÉMON": ["pokemon-chat", "pokemon-trading", "pokemon-battles", "trainer-lounge"], STAFF: ["staff-chat"] }) },
  { name: "Study Group", items: build({ INFO: ["rules", "jadwal"], BELAJAR: ["diskusi", "tanya-jawab", "materi", "belajar-lounge"] }) },
];

// Menolak file yang bukan hasil ekspor Visual Builder.
export function parseTemplate(text: string): Item[] {
  const d = JSON.parse(text);
  if (!Array.isArray(d) || !d.length) throw new Error("File kosong atau bukan template.");
  const cats = new Set(d.filter(i => i?.type === "category").map(i => i.id));
  const ids = new Set<string>();
  for (const i of d) {
    const ok = i && typeof i.id === "string" && !ids.has(i.id) && typeof i.name === "string" && typeof i.desc === "string"
      && typeof i.hidden === "boolean" && typeof i.readOnly === "boolean"
      && (i.type === "category" ? !i.parent : ["text", "voice"].includes(i.type) && cats.has(i.parent));
    if (!ok) throw new Error("Isi template tidak valid. Gunakan file hasil Ekspor JSON.");
    ids.add(i.id);
  }
  return d;
}
