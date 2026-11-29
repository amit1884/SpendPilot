import type { BrandDataset } from "../types/mmm";
import { maxSpend } from "./mmmEngine";

function readRows(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < csv.length; index++) {
    const char = csv[index];
    if (char === '"' && quoted && csv[index + 1] === '"') {
      field += '"';
      index++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(field.trim());
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
      if (char === "\r" && csv[index + 1] === "\n") index++;
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error("Close quoted fields before importing.");
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

export function importCsv(csv: string, brand: BrandDataset): BrandDataset {
  const [header, ...rows] = readRows(csv.replace(/^\uFEFF/, ""));
  if (header?.map(field => field.toLowerCase()).join(",") !== "channel,spend,revenue" || !rows.length) {
    throw new Error("Use channel,spend,revenue as the first row and add at least one channel.");
  }
  const imported = new Map<string, { spend: number; revenue: number }>();
  for (const row of rows) {
    const [name, rawSpend, rawRevenue] = row;
    const channel = brand.channels.find(item => [item.id, item.name.toLowerCase()].includes(name.toLowerCase()));
    const readMoney = (value?: string) => value?.trim() ? Number(value.replace(/[₹,]/g, "")) : NaN;
    const spend = readMoney(rawSpend);
    const sales = readMoney(rawRevenue);
    if (row.length !== 3 || ![spend, sales].every(value => Number.isFinite(value) && value >= 0 && value <= maxSpend)) {
      throw new Error("Each row needs a channel and valid non-negative INR amounts.");
    }
    if (!channel) throw new Error("Unknown channel: " + name);
    if (spend === 0 && sales > 0) throw new Error("Paid revenue requires positive spend for " + name + ".");
    const previous = imported.get(channel.id);
    const totalSpend = (previous?.spend ?? 0) + spend;
    const totalRevenue = (previous?.revenue ?? 0) + sales;
    if (totalSpend > maxSpend || totalRevenue > maxSpend) {
      throw new Error("Combined spend and revenue must each be no more than ₹10 Cr for " + channel.name + ".");
    }
    imported.set(channel.id, { spend: totalSpend, revenue: totalRevenue });
  }
  return {
    ...brand,
    channels: brand.channels.map(channel => {
      const data = imported.get(channel.id);
      if (!data) return channel;
      const share = data.spend ** channel.alpha / (data.spend ** channel.alpha + channel.gamma ** channel.alpha);
      const vMax = share ? data.revenue / share : channel.vMax;
      if (vMax > maxSpend) throw new Error("Revenue is too high for the model at the imported spend for " + channel.name + ".");
      return { ...channel, currentSpend: data.spend, vMax };
    }),
  };
}
