import { DEFAULT_SCENE } from "@/lib/types";
import { SuaraKotaApp } from "@/components/SuaraKotaApp";

export default function HomePage() {
  return <SuaraKotaApp initialScene={DEFAULT_SCENE} />;
}
