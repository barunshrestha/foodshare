"use client";

import Link from "next/link";
import {
  useActionState,
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  saveDiscoveryAddress,
  saveDiscoveryGps,
  saveDiscoveryZip,
  type DiscoveryLocationState,
} from "@/app/discovery/actions";
import { Button } from "@/components/ui/Button";
import { ALLERGEN_OPTIONS, DIETARY_OPTIONS, MEAL_PERIODS, mealPeriodLabel } from "@/lib/broadcast/types";
import { formatUsd } from "@/lib/broadcast/types";
import { formatTimeRemaining } from "@/lib/broadcast/window";
import { cn } from "@/lib/cn";
import {
  discoveryFilterCount,
  discoveryFiltersAreActive,
} from "@/lib/discovery/filters";
import { buildOsmViewport, projectPoint } from "@/lib/discovery/map-tiles";
import type {
  DiscoveryFeedResult,
  DiscoveryFilters,
  DiscoveryLocation,
  PublicDiscoveryCard,
} from "@/lib/discovery/types";
import {
  cardTitleClass,
  chipIdleClass,
  chipLinkClass,
  chipSelectedClass,
  displayTitleClass,
  freshnessBadgeClass,
  inputClass,
  metaClass,
  overlayBadgeClass,
  pageClass,
} from "@/lib/ui/classes";

const IDLE: DiscoveryLocationState = { status: "idle", message: "" };
const VIEW_KEY = "fs_discovery_view";
const viewListeners = new Set<() => void>();

function subscribeDiscoveryView(listener: () => void) {
  viewListeners.add(listener);
  return () => {
    viewListeners.delete(listener);
  };
}

function readDiscoveryView(): "list" | "map" {
  const stored = window.localStorage.getItem(VIEW_KEY);
  return stored === "map" ? "map" : "list";
}

function writeDiscoveryView(next: "list" | "map") {
  window.localStorage.setItem(VIEW_KEY, next);
  viewListeners.forEach((listener) => listener());
}

function hrefFor(
  pathname: string,
  filters: DiscoveryFilters,
  patch: Partial<DiscoveryFilters>,
) {
  const next = { ...filters, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category !== "all") params.set("category", next.category);
  if (next.dietary.length) params.set("diet", next.dietary.join(","));
  if (next.allergens.length) params.set("allergen", next.allergens.join(","));
  if (next.distanceMiles) params.set("distance", String(next.distanceMiles));
  if (next.time.length) params.set("time", next.time.join(","));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function toggleValue(list: string[], value: string) {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

const pillControlClass =
  "inline-flex min-h-11 items-center rounded-pill border border-border bg-canvas px-4 text-ink";

export function DiscoveryExperience({
  pathname,
  showSlogan,
  location,
  filters,
  feed,
}: {
  pathname: "/" | "/search";
  showSlogan: boolean;
  location: DiscoveryLocation | null;
  filters: DiscoveryFilters;
  feed: DiscoveryFeedResult;
}) {
  const view = useSyncExternalStore(
    subscribeDiscoveryView,
    readDiscoveryView,
    () => "list" as const,
  );
  const [sheetOpen, setSheetOpen] = useState(!location);
  const [gpsError, setGpsError] = useState("");
  const [addressState, saveAddress, addressPending] = useActionState(
    saveDiscoveryAddress,
    IDLE,
  );
  const [zipState, saveZip, zipPending] = useActionState(saveDiscoveryZip, IDLE);
  const filterCount = discoveryFilterCount(filters);

  function chooseView(next: "list" | "map") {
    writeDiscoveryView(next);
  }

  async function useCurrentLocation() {
    setGpsError("");
    if (!navigator.geolocation) {
      setGpsError("Set location");
      setSheetOpen(true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const result = await saveDiscoveryGps({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        if (result.status === "error") {
          setGpsError(result.message);
        } else {
          setSheetOpen(false);
        }
      },
      () => {
        setGpsError("Set location");
        setSheetOpen(true);
      },
    );
  }

  const locationLabel = location?.inBaltimore
    ? location.label
    : location
      ? "Outside Baltimore"
      : "Set location";

  return (
    <div className={pageClass}>
      {showSlogan ? (
        <header className="flex flex-col gap-3">
          <p className={metaClass}>Baltimore, MD</p>
          <h1 className={displayTitleClass}>
            Home made fresh food right out of the oven.
          </h1>
        </header>
      ) : (
        <h1 className={displayTitleClass}>Search Baltimore meals</h1>
      )}

      <div className="sticky top-16 z-30 flex flex-wrap items-center gap-2 bg-canvas py-3 md:top-[72px]">
        <button
          className={pillControlClass}
          type="button"
          onClick={() => setSheetOpen((open) => !open)}
        >
          {locationLabel}
        </button>
        <form
          className="flex min-h-11 flex-[1_1_180px] items-center rounded-pill border border-border bg-surface px-4 focus-within:border-ink focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus"
          action={pathname}
        >
          <label className="sr-only" htmlFor="discovery-search">
            Search nearby meals
          </label>
          <input
            id="discovery-search"
            className="min-h-11 w-full border-0 bg-transparent text-body text-ink outline-none"
            name="q"
            defaultValue={filters.q}
            placeholder="Search dishes, kitchens, meals"
            disabled={!location?.inBaltimore}
          />
          {filters.category !== "all" ? (
            <input type="hidden" name="category" value={filters.category} />
          ) : null}
        </form>
        <div
          className="inline-flex rounded-pill bg-surface p-0.5"
          role="tablist"
          aria-label="Browse mode"
        >
          <button
            className={cn(
              "min-h-11 rounded-pill px-4 text-meta",
              view === "list"
                ? "bg-ink text-ink-inverse"
                : "bg-transparent text-ink",
            )}
            type="button"
            role="tab"
            aria-selected={view === "list"}
            onClick={() => chooseView("list")}
          >
            List
          </button>
          <button
            className={cn(
              "min-h-11 rounded-pill px-4 text-meta",
              view === "map"
                ? "bg-ink text-ink-inverse"
                : "bg-transparent text-ink",
            )}
            type="button"
            role="tab"
            aria-selected={view === "map"}
            onClick={() => chooseView("map")}
          >
            Map
          </button>
        </div>
      </div>

      {sheetOpen ? (
        <section
          className="flex flex-col gap-3 rounded-card border border-border bg-canvas p-5"
          aria-labelledby="location-heading"
        >
          <h2 id="location-heading" className="m-0 text-section text-ink">
            Baltimore location
          </h2>
          <p className="m-0 text-body text-ink">
            FoodShare currently serves Baltimore, MD only.
          </p>
          <button className={pillControlClass} type="button" onClick={useCurrentLocation}>
            Use current location
          </button>
          {gpsError ? (
            <p className="m-0 text-urgent" role="alert">
              {gpsError}
            </p>
          ) : null}
          <form action={saveZip} className="flex flex-col gap-2">
            <label htmlFor="zip-only">ZIP</label>
            <input
              id="zip-only"
              className={`${inputClass} fs-numeric`}
              name="postalCode"
              inputMode="numeric"
            />
            <Button type="submit" loading={zipPending} disabled={zipPending}>
              {zipPending ? "Saving ZIP…" : "Use ZIP"}
            </Button>
            {zipState.status === "error" ? (
              <p className="m-0 text-urgent" role="alert">
                {zipState.message}
              </p>
            ) : null}
          </form>
          <form action={saveAddress} className="flex flex-col gap-2">
            <label htmlFor="streetLine1">Street address</label>
            <input id="streetLine1" className={inputClass} name="streetLine1" />
            <input type="hidden" name="streetLine2" value="" />
            <input type="hidden" name="city" value="Baltimore" />
            <input type="hidden" name="state" value="MD" />
            <label htmlFor="postalCode">ZIP</label>
            <input
              id="postalCode"
              className={`${inputClass} fs-numeric`}
              name="postalCode"
              inputMode="numeric"
            />
            <Button
              type="submit"
              loading={addressPending}
              disabled={addressPending}
            >
              {addressPending ? "Saving address…" : "Save Baltimore address"}
            </Button>
            {addressState.status === "error" ? (
              <p className="m-0 text-urgent" role="alert">
                {addressState.message}
              </p>
            ) : null}
          </form>
        </section>
      ) : null}

      <nav
        className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]"
        aria-label="Meal periods"
      >
        <Link
          className={cn(
            "inline-flex min-h-11 min-w-[72px] shrink-0 items-center whitespace-nowrap text-ink no-underline",
            filters.category === "all" && "font-semibold text-primary",
          )}
          href={hrefFor(pathname, filters, { category: "all" })}
          aria-pressed={filters.category === "all"}
        >
          All
        </Link>
        {MEAL_PERIODS.map((period) => (
          <Link
            key={period}
            className={cn(
              "inline-flex min-h-11 min-w-[72px] shrink-0 items-center whitespace-nowrap text-ink no-underline",
              filters.category === period && "font-semibold text-primary",
            )}
            href={hrefFor(pathname, filters, { category: period })}
            aria-pressed={filters.category === period}
          >
            {mealPeriodLabel(period)}
          </Link>
        ))}
      </nav>

      <div
        className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]"
        aria-label="Filters"
      >
        {DIETARY_OPTIONS.map((option) => {
          const selected = filters.dietary.includes(option.code);
          return (
            <Link
              key={option.code}
              className={cn(
                chipLinkClass,
                selected ? chipSelectedClass : chipIdleClass,
              )}
              href={hrefFor(pathname, filters, {
                dietary: toggleValue(filters.dietary, option.code),
              })}
              aria-pressed={selected}
            >
              {option.label}
            </Link>
          );
        })}
        {ALLERGEN_OPTIONS.map((option) => {
          const selected = filters.allergens.includes(option.code);
          return (
            <Link
              key={option.code}
              className={cn(
                chipLinkClass,
                selected ? chipSelectedClass : chipIdleClass,
              )}
              href={hrefFor(pathname, filters, {
                allergens: toggleValue(filters.allergens, option.code),
              })}
              aria-pressed={selected}
            >
              No {option.label.toLowerCase()}
            </Link>
          );
        })}
        {[0.5, 1, 2, 5].map((miles) => {
          const selected = filters.distanceMiles === miles;
          return (
            <Link
              key={miles}
              className={cn(
                chipLinkClass,
                selected ? chipSelectedClass : chipIdleClass,
              )}
              href={hrefFor(pathname, filters, {
                distanceMiles: selected ? null : (miles as 0.5 | 1 | 2 | 5),
              })}
              aria-pressed={selected}
            >
              Under {miles} mi
            </Link>
          );
        })}
        <Link
          className={cn(
            chipLinkClass,
            filters.time.includes("open_now") ? chipSelectedClass : chipIdleClass,
          )}
          href={hrefFor(pathname, filters, {
            time: toggleValue(filters.time, "open_now") as DiscoveryFilters["time"],
          })}
          aria-pressed={filters.time.includes("open_now")}
        >
          Open now
        </Link>
        <Link
          className={cn(
            chipLinkClass,
            filters.time.includes("ending_soon")
              ? chipSelectedClass
              : chipIdleClass,
          )}
          href={hrefFor(pathname, filters, {
            time: toggleValue(filters.time, "ending_soon") as DiscoveryFilters["time"],
          })}
          aria-pressed={filters.time.includes("ending_soon")}
        >
          Ending soon
        </Link>
        {discoveryFiltersAreActive(filters) ? (
          <Link className={cn(chipLinkClass, chipIdleClass)} href={pathname}>
            Clear
          </Link>
        ) : null}
      </div>
      {filterCount > 0 ? (
        <p className={metaClass}>{filterCount} filters applied</p>
      ) : null}

      <DiscoveryResults
        feed={feed}
        view={view}
        location={location}
        filtersActive={discoveryFiltersAreActive(filters)}
        pathname={pathname}
      />
    </div>
  );
}

function DiscoveryResults({
  feed,
  view,
  location,
  filtersActive,
  pathname,
}: {
  feed: DiscoveryFeedResult;
  view: "list" | "map";
  location: DiscoveryLocation | null;
  filtersActive: boolean;
  pathname: string;
}) {
  if (!location || feed.status === "location_empty") {
    return (
      <section className="flex flex-col gap-3 rounded-card border border-border p-5">
        <h2 className="m-0 text-section text-ink">
          Set your Baltimore location to see meals nearby.
        </h2>
        <p className="m-0 text-body text-ink">
          Choose a Baltimore street, ZIP, or current location.
        </p>
      </section>
    );
  }

  if (feed.status === "outside_baltimore") {
    return (
      <section className="flex flex-col gap-3 rounded-card border border-border p-5">
        <h2 className="m-0 text-section text-ink">{feed.message}</h2>
        <p className="m-0 text-body text-ink">
          Discovery stays blocked until the selected location is in Baltimore.
        </p>
      </section>
    );
  }

  if (feed.cards.length === 0) {
    return (
      <section className="flex flex-col gap-3 rounded-card border border-border p-5">
        <h2 className="m-0 text-section text-ink">No meals match these filters.</h2>
        <p className="m-0 text-body text-ink">
          Widen distance, clear filters, or share a paid meal.
        </p>
        <Link
          className="inline-flex min-h-11 items-center text-body-strong text-ink"
          href={filtersActive ? pathname : "/share"}
        >
          {filtersActive ? "Clear filters" : "Share food"}
        </Link>
      </section>
    );
  }

  if (view === "map") {
    return <DiscoveryMap cards={feed.cards} location={location} />;
  }

  return (
    <section
      className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
      aria-label="Open meals"
    >
      {feed.cards.map((card) => (
        <BroadcastCard key={card.id} card={card} />
      ))}
    </section>
  );
}

function BroadcastCard({ card }: { card: PublicDiscoveryCard }) {
  return (
    <Link
      className="flex flex-col overflow-hidden rounded-card border border-border bg-canvas text-ink no-underline shadow-card"
      href={`/listings/${card.id}`}
      aria-label={`${card.title}, ${card.distanceLabel}, ${card.remainingPortions} portions left`}
    >
      <div className="relative">
        {card.photoUrl ? (
          // Public discovery photos are served only for open paid broadcasts.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="aspect-video w-full bg-surface-strong object-cover"
            src={card.photoUrl}
            alt=""
          />
        ) : (
          <div className="aspect-video w-full bg-surface-strong" />
        )}
        <span
          className={cn(overlayBadgeClass, freshnessBadgeClass[card.freshnessTone])}
        >
          {card.freshnessLabel}
        </span>
      </div>
      <div className="flex flex-col gap-2 px-3 pt-3 pb-4">
        <h2 className={cardTitleClass}>{card.title}</h2>
        <p className={`${metaClass} fs-numeric`}>
          {card.distanceLabel} · {formatTimeRemaining(card.timeRemainingMs)}
        </p>
        <p className={`${metaClass} fs-numeric`}>
          {card.remainingPortions} portions left
        </p>
        <p className={metaClass}>
          {card.kitchen.brandName}
          {card.licenseBadge ? (
            <span className="font-semibold text-fresh"> · {card.licenseBadge}</span>
          ) : null}
        </p>
        <p className={`${metaClass} fs-numeric`}>
          {formatUsd(card.priceCents)} · Kitchen fee {formatUsd(card.kitchenFeeCents)}
        </p>
      </div>
    </Link>
  );
}

function DiscoveryMap({
  cards,
  location,
}: {
  cards: PublicDiscoveryCard[];
  location: DiscoveryLocation;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const subscribeMapWidth = useCallback((onStoreChange: () => void) => {
    const node = canvasRef.current;
    const observer = node ? new ResizeObserver(onStoreChange) : null;
    if (node && observer) {
      observer.observe(node);
    }
    window.addEventListener("resize", onStoreChange);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", onStoreChange);
    };
  }, []);
  const mapWidth = useSyncExternalStore(
    subscribeMapWidth,
    () => canvasRef.current?.clientWidth || 720,
    () => 720,
  );
  const [selectedId, setSelectedId] = useState(cards[0]?.id ?? "");
  const viewport = useMemo(
    () =>
      buildOsmViewport({
        lat: location.lat,
        lng: location.lng,
        width: mapWidth,
        height: 420,
      }),
    [location.lat, location.lng, mapWidth],
  );
  const pins = useMemo(() => {
    return cards.map((card) => ({
      card,
      ...projectPoint(card.publicPin, viewport),
    }));
  }, [cards, viewport]);
  const selected = cards.find((card) => card.id === selectedId) ?? cards[0];

  return (
    <section
      className="relative min-h-[420px] overflow-hidden rounded-card bg-surface"
      aria-label="Meal map"
    >
      <div className="relative h-[420px] w-full overflow-hidden" ref={canvasRef}>
        {viewport.tiles.map((tile) => (
          // OpenStreetMap tiles are the public basemap. Pins use jittered points.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${tile.x}-${tile.y}`}
            className="absolute h-64 w-64 max-w-none"
            src={tile.url}
            alt=""
            width={256}
            height={256}
            style={{ left: tile.left, top: tile.top }}
          />
        ))}
        {pins.map(({ card, left, top }) => (
          <button
            key={card.id}
            type="button"
            className={cn(
              "absolute h-7 min-w-7 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 border-canvas px-1.5 text-label text-on-primary",
              selected?.id === card.id ? "bg-ink" : "bg-primary",
            )}
            style={{ left, top }}
            aria-pressed={selected?.id === card.id}
            aria-label={`${card.title}, ${card.remainingPortions} portions left`}
            onClick={() => setSelectedId(card.id)}
          >
            {card.remainingPortions}
          </button>
        ))}
      </div>
      {selected ? (
        <Link
          className="absolute right-3 bottom-5 left-3 z-[2] flex flex-col gap-2 rounded-card border border-border bg-canvas p-3 text-ink no-underline shadow-card"
          href={`/listings/${selected.id}`}
        >
          <strong>{selected.title}</strong>
          <span className="fs-numeric">
            {selected.distanceLabel} · {selected.remainingPortions} portions left
          </span>
          <span>
            {selected.kitchen.brandName}
            {selected.licenseBadge ? ` · ${selected.licenseBadge}` : ""}
          </span>
        </Link>
      ) : null}
      <p className="absolute right-2 bottom-2 z-[3] m-0 bg-canvas px-1.5 py-0.5 text-label text-ink-secondary">
        ©{" "}
        <a href="https://www.openstreetmap.org/copyright" rel="noreferrer">
          OpenStreetMap
        </a>{" "}
        contributors
      </p>
    </section>
  );
}

export function DiscoverySkeleton() {
  return (
    <div className={pageClass} aria-busy="true">
      <div className="sticky top-16 z-30 flex flex-wrap items-center gap-2 bg-canvas py-3 md:top-[72px]">
        <span className={pillControlClass}>Locating…</span>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <article
            key={index}
            className="flex flex-col overflow-hidden rounded-card border border-border bg-canvas shadow-card"
            aria-hidden="true"
          >
            <div className="aspect-video w-full bg-surface-strong" />
            <div className="mx-3 mt-3 h-3 w-[70%] rounded-pill bg-surface-strong" />
            <div className="mx-3 mt-3 mb-3 h-3 w-[40%] rounded-pill bg-surface-strong" />
          </article>
        ))}
      </div>
    </div>
  );
}
