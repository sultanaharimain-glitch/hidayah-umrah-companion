import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

export interface Loaded<T> {
  data: T | null;
  loading: boolean;
  failed: boolean;
  reload: () => void;
  set: (value: T) => void;
}

/** Memuat data saat layar dibuka dan setiap kali layar kembali tampil; `enabled` false melewatinya. */
export function useLoad<T>(load: () => Promise<T>, enabled = true): Loaded<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [failed, setFailed] = useState(false);
  const latest = useRef(load);
  latest.current = load;
  const run = useRef(0);

  const reload = useCallback(() => {
    const id = ++run.current;
    setFailed(false);
    setLoading(true);
    latest
      .current()
      .then((value) => {
        if (run.current === id) setData(value);
      })
      .catch(() => {
        if (run.current === id) setFailed(true);
      })
      .finally(() => {
        if (run.current === id) setLoading(false);
      });
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (enabled) reload();
      else {
        run.current++;
        setData(null);
        setLoading(false);
      }
    }, [enabled, reload]),
  );

  return { data, loading, failed, reload, set: setData };
}
