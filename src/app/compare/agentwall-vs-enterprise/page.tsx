import { permanentRedirect } from "next/navigation";

export default function LegacyAgentWallCompareRedirect() {
  permanentRedirect("/compare/killlatch-vs-enterprise");
}
