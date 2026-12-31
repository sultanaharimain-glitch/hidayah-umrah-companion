import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

import { CITIES, type City } from "./prayer";

const KEY = "karin.city";
let current: City = CITIES[0]!;
let loaded = false;
const listeners = new Set<(city: City) => void>();

function publish(city: City) {
  current = city;
  listeners.forEach((listener) => listener(city));
}

export function setCity(city: City) {
  publish(city);
  void AsyncStorage.setItem(KEY, city.id).catch(() => undefined);
}

/** Kota untuk jadwal sholat dan kiblat; tersimpan di ponsel. */
export function useCity(): City {
  const [city, set] = useState(current);
  useEffect(() => {
    listeners.add(set);
    set(current);
    if (!loaded) {
      loaded = true;
      AsyncStorage.getItem(KEY)
        .then((id) => {
          const saved = CITIES.find((c) => c.id === id);
          if (saved) publish(saved);
        })
        .catch(() => undefined);
    }
    return () => {
      listeners.delete(set);
    };
  }, []);
  return city;
}
