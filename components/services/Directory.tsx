"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore, useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  FilePlus2,
  MapPin,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { agencies, categories, services } from "@/data/catalog";
import { useAuth } from "@/lib/auth/context";
import Carousel from "@/components/Carousel";
import { GuestApplyDialog } from "./GuestApplyAlert";
import { serviceIcons } from "./service-icons";
import styles from "./services.module.css";

interface DirectoryFilters {
  q: string;
  kategori: string;
  instansi: string;
}

const blank: DirectoryFilters = { q: "", kategori: "", instansi: "" };

function filteredServices({ q, kategori, instansi }: DirectoryFilters) {
  const terms = q.trim().toLocaleLowerCase("id").split(/\s+/).filter(Boolean);
  return services.filter((service) => {
    if (kategori && service.category !== kategori) return false;
    if (instansi && service.agencyId !== instansi) return false;
    const text = [
      service.title,
      service.summary,
      service.buildingName,
      service.category,
      service.authority,
      agencies[service.agencyId],
      ...service.keywords,
      ...service.relatedAuthorities,
    ]
      .join(" ")
      .toLocaleLowerCase("id");
    return terms.every((term) => text.includes(term));
  });
}

function subscribeToSearch(refresh: () => void) {
  window.addEventListener("popstate", refresh);
  window.addEventListener("civitown-directory-search", refresh);
  return () => {
    window.removeEventListener("popstate", refresh);
    window.removeEventListener("civitown-directory-search", refresh);
  };
}

function currentSearch() {
  return window.location.search.slice(1);
}

export default function Directory({ initialSearch }: { initialSearch: string }) {
  const search = useSyncExternalStore(subscribeToSearch, currentSearch, () => initialSearch);
  const params = new URLSearchParams(search);
  const agency = params.get("instansi") || "";
  const filters = {
    q: params.get("q") || "",
    kategori: categories.find((category) => category === params.get("kategori")) || "",
    instansi: Object.hasOwn(agencies, agency) ? agency : "",
  };
  const results = filteredServices(filters);
  const active = Boolean(filters.q || filters.kategori || filters.instansi);

  function update(next: DirectoryFilters) {
    const url = new URL(window.location.href);
    for (const [param, value] of Object.entries(next)) {
      if (value) url.searchParams.set(param, value);
      else url.searchParams.delete(param);
    }
    window.history.replaceState(null, "", url);
    window.dispatchEvent(new Event("civitown-directory-search"));
  }

  function resetFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    update(blank);
  }

  return (
    <>
      <form
        action="/layanan"
        method="get"
        role="search"
        aria-label="Pencarian direktori"
        className={styles.searchTools}
        data-animate="rise"
        data-delay="120"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className={styles.searchRow}>
          <label className={styles.searchBox}>
            <Search size={19} aria-hidden="true" />
            <input
              type="search"
              name="q"
              aria-label="Cari layanan"
              placeholder="Cari NIB, halal, SPP-IRT, atau layanan lain"
              autoComplete="off"
              value={filters.q}
              onChange={(event) => update({ ...filters, q: event.target.value })}
            />
          </label>
          <label className={styles.selectBox}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span className={styles.selectValue} aria-hidden="true">
              {filters.instansi ? agencies[filters.instansi as keyof typeof agencies] : "Semua instansi"}
            </span>
            <select
              name="instansi"
              aria-label="Filter instansi"
              value={filters.instansi}
              onChange={(event) => update({ ...filters, instansi: event.target.value })}
            >
              <option value="">Semua instansi</option>
              {Object.entries(agencies).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} aria-hidden="true" />
          </label>
        </div>
        <fieldset className={styles.filters}>
          <legend className={styles.srOnly}>Kategori layanan</legend>
          {["", ...categories].map((category) => (
            <label className={styles.filterLabel} key={category}>
              <input
                type="radio"
                name="kategori"
                value={category}
                checked={filters.kategori === category}
                onChange={() => update({ ...filters, kategori: category })}
              />
              <span>{category || "Semua layanan"}</span>
            </label>
          ))}
        </fieldset>
        <noscript>
          <button className={styles.primary} type="submit">
            Tampilkan hasil
          </button>
        </noscript>
      </form>

      <div className={styles.resultHeading} data-animate="rise" data-delay="160">
        <p role="status" aria-live="polite">
          <strong>{results.length}</strong> layanan ditemukan
          {!active && <span className={styles.resultSub}> · Tersusun berdasarkan alur legalitas usaha</span>}
        </p>
        {active && (
          <form method="get" action="/layanan" onSubmit={resetFilters}>
            <button type="submit">
              <X size={14} aria-hidden="true" />
              Hapus filter
            </button>
          </form>
        )}
      </div>

      {results.length ? (
        <>
          <Discovery key={search} results={results} />
          <noscript>
            {results.map((item) => (
              <p key={item.id}>
                <a href={item.actions.guide}>{item.title}</a>
              </p>
            ))}
          </noscript>
        </>
      ) : (
        <div className={styles.empty} data-animate="rise">
          <SearchX size={30} strokeWidth={1.6} aria-hidden="true" />
          <h2>Layanan belum ditemukan</h2>
          <p>Coba kata kunci yang lebih singkat atau tampilkan semua layanan yang tersedia.</p>
          <form method="get" action="/layanan" onSubmit={resetFilters}>
            <button className={styles.primary} type="submit">
              Tampilkan semua layanan
            </button>
          </form>
        </div>
      )}
    </>
  );
}

function Discovery({ results }: { results: ReturnType<typeof filteredServices> }) {
  const auth = useAuth();
  const [index, select] = useState(0);
  const [guestPrompt, setGuestPrompt] = useState<{ title: string; loginReturn: string } | null>(null);
  return (
    <>
    <Carousel
      label="Daftar layanan"
      index={index}
      select={select}
      loop
      slides={results.map((service) => {
        const Icon = serviceIcons[service.buildingId];
        return {
          id: service.id,
          title: service.title,
          content: (
            <article data-service={service.id} className={styles.spread}>
              <div className={styles.plate}>
                <Image
                  src={`/world/${service.buildingId}.webp`}
                  alt=""
                  width={420}
                  height={300}
                  sizes="(max-width:760px) 75vw, 420px"
                />
                <Link href={service.actions.village} aria-label={`Lihat ${service.buildingName} di desa`}>
                  <MapPin size={15} />
                  {service.buildingName}
                </Link>
              </div>
              <div className={styles.copy}>
                <small>
                  <Icon size={16} />
                  {service.category}
                </small>
                <h2>
                  <Link href={service.actions.guide}>{service.title}</Link>
                </h2>
                <p>{service.summary}</p>
                <strong>{agencies[service.agencyId]}</strong>
                <div>
                  <Link
                    className={styles.primary}
                    href={service.actions.guide}
                    aria-label={`Buka panduan ${service.title}`}
                  >
                    Buka layanan <ArrowRight size={16} />
                  </Link>
                  {!auth ? (
                    <button
                      type="button"
                      onClick={() =>
                        setGuestPrompt({
                          title: service.title,
                          loginReturn: `/masuk?kembali=${encodeURIComponent(service.actions.guide)}`,
                        })
                      }
                    >
                      <FilePlus2 size={14} />
                      Ajukan
                    </button>
                  ) : (
                    <Link href={service.actions.apply}>
                      <FilePlus2 size={14} />
                      Ajukan
                    </Link>
                  )}
                  <a href={service.portal.url} target="_blank" rel="noopener noreferrer">
                    Portal <ArrowUpRight size={14} />
                  </a>
                </div>
              </div>
            </article>
          ),
        };
      })}
    />
    <GuestApplyDialog
      open={Boolean(guestPrompt)}
      serviceTitle={guestPrompt?.title ?? ""}
      loginReturn={guestPrompt?.loginReturn ?? "/masuk"}
      onClose={() => setGuestPrompt(null)}
    />
    </>
  );
}
