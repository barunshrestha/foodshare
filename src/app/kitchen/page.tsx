import { permanentRedirect } from "next/navigation";

export default function KitchenRedirectPage() {
  permanentRedirect("/profile/kitchen");
}
