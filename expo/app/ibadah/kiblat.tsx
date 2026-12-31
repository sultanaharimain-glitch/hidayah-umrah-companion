import { ScrollView, View } from "react-native";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";

import { Heading } from "@/components/Heading";
import { Text } from "@/components/ui/Text";
import { useCity } from "@/lib/city";
import { readable } from "@/lib/layout";
import { qiblaBearing } from "@/lib/prayer";
import { useThemeColors } from "@/lib/theme";

const COMPASS = ["utara", "timur laut", "timur", "tenggara", "selatan", "barat daya", "barat", "barat laut"];

export default function Kiblat() {
  const c = useThemeColors();
  const city = useCity();
  const bearing = qiblaBearing(city.lat, city.lng);
  const rounded = Math.round(bearing);
  const toward = COMPASS[Math.round(bearing / 45) % 8];
  const rad = ((bearing - 90) * Math.PI) / 180;
  const tip = { x: 150 + Math.cos(rad) * 104, y: 150 + Math.sin(rad) * 104 };

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={[readable, { padding: 20, alignItems: "center" }]}>
      <View accessible accessibilityLabel={`Arah kiblat dari ${city.name} ${rounded} derajat dari utara, ke arah ${toward}`}>
        <Svg width={300} height={300} viewBox="0 0 300 300">
          <Circle cx={150} cy={150} r={130} stroke={c.border} strokeWidth={2} fill={c.card} />
          {Array.from({ length: 36 }, (_, i) => {
            const a = (i * 10 * Math.PI) / 180;
            const inner = i % 9 === 0 ? 112 : 120;
            return <Line key={i} x1={150 + Math.sin(a) * inner} y1={150 - Math.cos(a) * inner} x2={150 + Math.sin(a) * 128} y2={150 - Math.cos(a) * 128} stroke={c.mutedForeground} strokeWidth={i % 9 === 0 ? 2 : 1} />;
          })}
          <SvgText x={150} y={56} fontSize={17} fontWeight="700" fill={c.foreground} textAnchor="middle">U</SvgText>
          <SvgText x={150} y={258} fontSize={15} fill={c.mutedForeground} textAnchor="middle">S</SvgText>
          <SvgText x={250} y={156} fontSize={15} fill={c.mutedForeground} textAnchor="middle">T</SvgText>
          <SvgText x={50} y={156} fontSize={15} fill={c.mutedForeground} textAnchor="middle">B</SvgText>
          <Line x1={150} y1={150} x2={tip.x} y2={tip.y} stroke={c.primary} strokeWidth={5} strokeLinecap="round" />
          <Path d="M -9 -9 L 9 -9 L 9 9 L -9 9 Z" fill={c.foreground} transform={`translate(${tip.x} ${tip.y})`} />
          <Circle cx={150} cy={150} r={7} fill={c.primary} />
        </Svg>
      </View>
      <View className="mt-group flex-row items-baseline gap-inline">
        <Heading size={56}>{rounded}°</Heading>
        <Text variant="caption">dari utara</Text>
      </View>
      <Text className="mt-stack text-center">
        Dari {city.name}, kiblat mengarah ke {toward}.
      </Text>
      <Text variant="caption" className="mt-item text-center">
        Hadapkan ponsel ke utara dengan kompas, lalu ikuti garis merah. Kota dapat diganti di halaman Ibadah.
      </Text>
    </ScrollView>
  );
}
