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
import { ALLERGEN_OPTIONS, DIETARY_OPTIONS, MEAL_PERIODS, mealPeriodLabel } from "@/lib/broadcast/types";
import { formatUsd } from "@/lib/broadcast/types";
import { formatTimeRemaining } from "@/lib/broadcast/window";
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
import styles from "./discovery.module.css";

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
    <div className={`fs-page ${styles.page}`}>
      {showSlogan ? (
        <header className={styles.hero}>
          <p className={styles.kicker}>Baltimore, MD</p>
          <h1 className={styles.slogan}>
            Home made fresh food right out of the oven.
          </h1>
        </header>
      ) : (
        <h1 className={styles.slogan}>Search Baltimore meals</h1>
      )}

      <div className={styles.topbar}>
        <button
          className={styles.locationButton}
          type="button"
          onClick={() => setSheetOpen((open) => !open)}
        >
          {locationLabel}
        </button>
        <form className={styles.search} action={pathname}>
          <label className="sr-only" htmlFor="discovery-search">
            Search nearby meals
          </label>
          <input
            id="discovery-search"
            name="q"
            defaultValue={filters.q}
            placeholder="Search dishes, kitchens, meals"
            disabled={!location?.inBaltimore}
          />
          {filters.category !== "all" ? (
            <input type="hidden" name="category" value={filters.category} />
          ) : null}
        </form>
        <div className={styles.toggle} role="tablist" aria-label="Browse mode">
          <button
            type="button"
            role="tab"
            aria-selected={view === "list"}
            onClick={() => chooseView("list")}
          >
            List
          </button>
          <button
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
        <section className={styles.sheet} aria-labelledby="location-heading">
          <h2 id="location-heading">Baltimore location</h2>
          <p>FoodShare currently serves Baltimore, MD only.</p>
          <button className={styles.gps} type="button" onClick={useCurrentLocation}>
            Use current location
          </button>
          {gpsError ? <p role="alert">{gpsError}</p> : null}
          <form action={saveZip} className={styles.row}>
            <label htmlFor="zip-only">ZIP</label>
            <input
              id="zip-only"
              className={`${styles.input} fs-numeric`}
              name="postalCode"
              inputMode="numeric"
            />
            <button className={styles.submit} type="submit" disabled={zipPending}>
              {zipPending ? "Saving ZIP…" : "Use ZIP"}
            </button>
            {zipState.status === "error" ? (
              <p role="alert">{zipState.message}</p>
            ) : null}
          </form>
          <form action={saveAddress} className={styles.row}>
            <label htmlFor="streetLine1">Street address</label>
            <input id="streetLine1" className={styles.input} name="streetLine1" />
            <input type="hidden" name="streetLine2" value="" />
            <input type="hidden" name="city" value="Baltimore" />
            <input type="hidden" name="state" value="MD" />
            <label htmlFor="postalCode">ZIP</label>
            <input
              id="postalCode"
              className={`${styles.input} fs-numeric`}
              name="postalCode"
              inputMode="numeric"
            />
            <button
              className={styles.submit}
              type="submit"
              disabled={addressPending}
            >
              {addressPending ? "Saving address…" : "Save Baltimore address"}
            </button>
            {addressState.status === "error" ? (
              <p role="alert">{addressState.message}</p>
            ) : null}
          </form>
        </section>
      ) : null}

      <nav className={styles.strip} aria-label="Meal periods">
        <Link
          className={styles.category}
          href={hrefFor(pathname, filters, { category: "all" })}
          aria-pressed={filters.category === "all"}
        >
          All
        </Link>
        {MEAL_PERIODS.map((period) => (
          <Link
            key={period}
            className={styles.category}
            href={hrefFor(pathname, filters, { category: period })}
            aria-pressed={filters.category === period}
          >
            {mealPeriodLabel(period)}
          </Link>
        ))}
      </nav>

      <div className={styles.filters} aria-label="Filters">
        {DIETARY_OPTIONS.map((option) => (
          <Link
            key={option.code}
            className={styles.chip}
            href={hrefFor(pathname, filters, {
              dietary: toggleValue(filters.dietary, option.code),
            })}
            aria-pressed={filters.dietary.includes(option.code)}
          >
            {option.label}
          </Link>
        ))}
        {ALLERGEN_OPTIONS.map((option) => (
          <Link
            key={option.code}
            className={styles.chip}
            href={hrefFor(pathname, filters, {
              allergens: toggleValue(filters.allergens, option.code),
            })}
            aria-pressed={filters.allergens.includes(option.code)}
          >
            No {option.label.toLowerCase()}
          </Link>
        ))}
        {[0.5, 1, 2, 5].map((miles) => (
          <Link
            key={miles}
            className={styles.chip}
            href={hrefFor(pathname, filters, {
              distanceMiles:
                filters.distanceMiles === miles ? null : (miles as 0.5 | 1 | 2 | 5),
            })}
            aria-pressed={filters.distanceMiles === miles}
          >
            Under {miles} mi
          </Link>
        ))}
        <Link
          className={styles.chip}
          href={hrefFor(pathname, filters, {
            time: toggleValue(filters.time, "open_now") as DiscoveryFilters["time"],
          })}
          aria-pressed={filters.time.includes("open_now")}
        >
          Open now
        </Link>
        <Link
          className={styles.chip}
          href={hrefFor(pathname, filters, {
            time: toggleValue(filters.time, "ending_soon") as DiscoveryFilters["time"],
          })}
          aria-pressed={filters.time.includes("ending_soon")}
        >
          Ending soon
        </Link>
        {discoveryFiltersAreActive(filters) ? (
          <Link className={styles.clear} href={pathname}>
            Clear
          </Link>
        ) : null}
      </div>
      {filterCount > 0 ? (
        <p className={styles.meta}>{filterCount} filters applied</p>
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
      <section className={styles.state}>
        <h2>Set your Baltimore location to see meals nearby.</h2>
        <p>Choose a Baltimore street, ZIP, or current location.</p>
      </section>
    );
  }

  if (feed.status === "outside_baltimore") {
    return (
      <section className={styles.state}>
        <h2>{feed.message}</h2>
        <p>Discovery stays blocked until the selected location is in Baltimore.</p>
      </section>
    );
  }

  if (feed.cards.length === 0) {
    return (
      <section className={styles.state}>
        <h2>No meals match these filters.</h2>
        <p>Widen distance, clear filters, or share a paid meal.</p>
        <Link href={filtersActive ? pathname : "/share"}>
          {filtersActive ? "Clear filters" : "Share food"}
        </Link>
      </section>
    );
  }

  if (view === "map") {
    return <DiscoveryMap cards={feed.cards} location={location} />;
  }

  return (
    <section className={styles.grid} aria-label="Open meals">
      {feed.cards.map((card) => (
        <BroadcastCard key={card.id} card={card} />
      ))}
    </section>
  );
}

function BroadcastCard({ card }: { card: PublicDiscoveryCard }) {
  return (
    <Link
      className={styles.card}
      href={`/listings/${card.id}`}
      aria-label={`${card.title}, ${card.distanceLabel}, ${card.remainingPortions} portions left`}
    >
      <div className={styles.cardMedia}>
        {card.photoUrl ? (
          // Public discovery photos are served only for open paid broadcasts.
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.photo} src={card.photoUrl} alt="" />
        ) : (
          <div className={styles.photo} />
        )}
        <span className={`${styles.badge} ${styles[card.freshnessTone]}`}>
          {card.freshnessLabel}
        </span>
      </div>
      <div className={styles.cardBody}>
        <h2 className={styles.title}>{card.title}</h2>
        <p className={`${styles.meta} fs-numeric`}>
          {card.distanceLabel} · {formatTimeRemaining(card.timeRemainingMs)}
        </p>
        <p className={`${styles.portions} fs-numeric`}>
          {card.remainingPortions} portions left
        </p>
        <p className={styles.brand}>
          {card.kitchen.brandName}
          {card.licenseBadge ? (
            <span className={styles.license}> · {card.licenseBadge}</span>
          ) : null}
        </p>
        <p className={`${styles.meta} fs-numeric`}>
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
    <section className={styles.map} aria-label="Meal map">
      <div className={styles.mapCanvas} ref={canvasRef}>
        {viewport.tiles.map((tile) => (
          // OpenStreetMap tiles are the public basemap. Pins use jittered points.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${tile.x}-${tile.y}`}
            className={styles.tile}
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
            className={styles.pin}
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
        <Link className={styles.mapCard} href={`/listings/${selected.id}`}>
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
      <p className={styles.attribution}>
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
    <div className={`fs-page ${styles.page}`} aria-busy="true">
      <div className={styles.topbar}>
        <span className={styles.locationButton}>Locating…</span>
      </div>
      <div className={styles.grid}>
        {Array.from({ length: 6 }).map((_, index) => (
          <article key={index} className={styles.card} aria-hidden="true">
            <div className={styles.skelMedia} />
            <div className={styles.skelTitle} />
            <div className={styles.skelMeta} />
          </article>
        ))}
      </div>
    </div>
  );
}
