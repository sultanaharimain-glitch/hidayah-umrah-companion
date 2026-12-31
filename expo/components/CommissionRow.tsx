import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import type { AdminListPackageCommissionsOutput } from "@/lib/api.gen";
import { dateLong, rupiahFull } from "@/lib/format";

export type PackageCommission = AdminListPackageCommissionsOutput["packages"][number];

/** Satu paket di Panel Tim: admin mengisi komisi agen per jamaah. Titik dan "Rp" yang ikut diketik diabaikan. */
export function CommissionRow({ row, busy, onSave }: { row: PackageCommission; busy: boolean; onSave: (amount: number) => void }) {
  const [text, setText] = useState(row.commissionIdr > 0 ? String(row.commissionIdr) : "");
  const digits = text.replace(/\D/g, "");
  const amount = digits ? Number(digits) : 0;
  return (
    <View className="rounded-card bg-card p-inset">
      <Text className="font-semibold">{row.name}</Text>
      <Text variant="caption">Berangkat {dateLong(row.departureDate)}</Text>
      <Text className="mt-stack text-sm font-semibold text-primary">
        {row.commissionIdr > 0 ? `${rupiahFull(row.commissionIdr)} per jamaah` : "Komisi belum ditetapkan"}
      </Text>
      <View className="mt-item flex-row items-center gap-stack">
        <Input
          className="flex-1"
          placeholder="Komisi per jamaah (Rp)"
          accessibilityLabel={`Komisi per jamaah untuk ${row.name}`}
          value={text}
          onChangeText={setText}
          keyboardType="number-pad"
        />
        <Button disabled={busy || amount === row.commissionIdr} onPress={() => onSave(amount)}>
          Simpan
        </Button>
      </View>
    </View>
  );
}
