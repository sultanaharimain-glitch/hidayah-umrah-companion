import type { AndroidSymbol, SFSymbol } from "expo-symbols";

import { palette } from "./theme";

export interface AppTab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

export const tabs: AppTab[] = [
  { name: "index", title: "Beranda", sf: { default: "house", selected: "house.fill" }, md: "home", web: "home" },
  { name: "paket", title: "Paket", sf: { default: "airplane", selected: "airplane" }, md: "flight", web: "flight" },
  { name: "ibadah", title: "Ibadah", sf: { default: "moon.stars", selected: "moon.stars.fill" }, md: "mosque", web: "mosque" },
  { name: "asisten", title: "Asisten", sf: { default: "sparkles", selected: "sparkles" }, md: "auto_awesome", web: "auto_awesome" },
  { name: "operasional", title: "Operasional", sf: { default: "airplane.circle", selected: "airplane.circle.fill" }, md: "travel_explore", web: "travel_explore" },
  { name: "akun", title: "Akun", sf: { default: "person", selected: "person.fill" }, md: "person", web: "person" },
];

export const accent = palette.light.primary;
export const accentTint = "#f6dfe2";
