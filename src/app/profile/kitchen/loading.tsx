import { PlaceholderPage } from "@/components/PlaceholderPage";
import {
  skeletonBarClass,
  skeletonBarShortClass,
} from "@/lib/ui/classes";

export default function KitchenLoading() {
  return (
    <PlaceholderPage title="Your kitchen">
      <div className="flex flex-col gap-3" aria-busy="true" aria-live="polite">
        <p className="m-0">Loading kitchen profile</p>
        <div className={skeletonBarClass} />
        <div className={skeletonBarShortClass} />
        <div className={skeletonBarClass} />
      </div>
    </PlaceholderPage>
  );
}
