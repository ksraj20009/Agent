import { permanentRedirect } from "next/navigation";

export default function LegacyCompareRedirect() {
  permanentRedirect("/compare/killlatch-vs-enterprise");
}
