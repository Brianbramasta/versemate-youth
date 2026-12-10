"use client";

import { FormEvent, useRef, useState } from "react";

type Verse = {
  reference: string;
  text: string;
  context_summary: string;
  practical_illustration: string;
};

const quickPrompts = [
  { label: "Insecure lihat teman", prompt: "Lagi insecure lihat pencapaian teman di sosial media." },
  { label: "Capek & jalan di tempat", prompt: "Capek banget sama kerjaan, ngerasa jalan di tempat." },
  { label: "Cemas masa depan", prompt: "Lagi cemas mikirin masa depan dan kuliah." },
  { label: "Kesepian", prompt: "Ngerasa kesepian dan gak ada yang ngerti." },
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [copyErrorIndex, setCopyErrorIndex] = useState<number | null>(null);
  const requestInProgress = useRef(false);

  async function searchVerses(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery || requestInProgress.current) return;

    requestInProgress.current = true;
    setLoading(true);
    setError("");
    setVerses([]);

    try {
      const response = await fetch("/api/search-verse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmedQuery }),
      });
      const data: { verses?: Verse[]; error?: string } = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Ada kendala saat mencari ayat. Coba lagi ya.");
      }

      if (!Array.isArray(data.verses) || data.verses.length !== 3) {
        throw new Error("Jawaban belum lengkap. Coba cari sekali lagi ya.");
      }

      setVerses(data.verses);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Koneksi sedang bermasalah. Coba lagi beberapa saat ya.",
      );
    } finally {
      requestInProgress.current = false;
      setLoading(false);
    }
  }

  async function copyVerse(verse: Verse, index: number) {
    const text = `${verse.reference}\n"${verse.text}"\n\nKonteks: ${verse.context_summary}\n\nIlustrasi: ${verse.practical_illustration}`;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setCopyErrorIndex(null);
      window.setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      setCopyErrorIndex(index);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-2xl px-5 py-8 sm:py-12">
      <header className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-900">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
            <path d="M12 3.5v17M6.5 9h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M5 5.5c2.6-.7 5-.3 7 1.1 2-1.4 4.4-1.8 7-1.1v12c-2.6-.7-5-.3-7 1.1-2-1.4-4.4-1.8-7-1.1v-12Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          VerseMate Youth
        </h1>
        <p className="mt-2 text-base text-stone-600">
          Ceritakan pergumulanmu, temukan ayat yang menguatkan.
        </p>
      </header>

      <form
        onSubmit={searchVerses}
        className="rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm sm:p-6"
      >
        <label htmlFor="query" className="mb-2 block text-sm font-semibold text-stone-700">
          Apa yang sedang kamu rasakan hari ini?
        </label>
        <textarea
          id="query"
          maxLength={250}
          rows={4}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Contoh: Lagi overthinking soal masa depan, ngerasa tertinggal dari teman-teman..."
          className="w-full resize-none rounded-xl border border-stone-300 bg-stone-50/50 px-4 py-3 text-base text-stone-800 placeholder:text-stone-400 transition focus:border-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-700/40"
        />
        <div className="mt-2 flex justify-end">
          <span aria-live="polite" className="text-xs text-stone-500">
            {query.length} / 250
          </span>
        </div>

        <div className="mt-4">
          <p className="mb-2 text-xs font-medium text-stone-500">Atau coba salah satu:</p>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map(({ label, prompt }) => (
              <button
                key={label}
                type="button"
                onClick={() => setQuery(prompt)}
                className="rounded-full border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-sm text-amber-900 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={!query.trim() || loading}
          className="mt-5 w-full rounded-xl bg-amber-800 py-3 text-base font-semibold text-white shadow-sm transition hover:bg-amber-900 active:bg-amber-950 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Mencari..." : "Cari Ayat untukku"}
        </button>
      </form>

      {loading && (
        <section aria-label="Sedang mencari ayat" aria-live="polite" className="mt-8 space-y-4">
          {[0, 1, 2].map((item) => (
            <div key={item} className="rounded-2xl border border-stone-200/70 bg-white p-5 sm:p-6">
              <div className="skeleton mb-3 h-5 w-32 rounded" />
              <div className="skeleton mb-2 h-4 w-full rounded" />
              <div className="skeleton mb-4 h-4 w-5/6 rounded" />
              <div className="skeleton mb-2 h-3 w-24 rounded" />
              <div className="skeleton h-3 w-full rounded" />
            </div>
          ))}
          <p className="text-center text-sm italic text-stone-500">
            Mencari ayat yang pas buat kamu...
          </p>
        </section>
      )}

      {error && !loading && (
        <section aria-live="polite" className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-center">
          <p className="font-semibold text-red-900">Ups, ada gangguan nih.</p>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void searchVerses()}
            disabled={!query.trim()}
            className="mt-4 rounded-lg bg-red-100 px-5 py-2 text-sm font-medium text-red-900 transition hover:bg-red-200 disabled:opacity-50"
          >
            Coba Lagi
          </button>
        </section>
      )}

      {!loading && verses.length > 0 && (
        <section aria-live="polite" className="mt-8 space-y-4">
          <p className="text-center text-sm text-stone-600">
            Tiga ayat yang mungkin menguatkanmu hari ini:
          </p>
          {verses.map((verse, index) => (
            <article
              key={`${verse.reference}-${index}`}
              className="fade-up rounded-2xl border border-stone-200/70 bg-white p-5 shadow-sm sm:p-6"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <h2 className="text-lg font-bold text-amber-900">{verse.reference}</h2>
              <p className="verse-text mt-2 text-[17px] italic leading-relaxed text-stone-800">
                &ldquo;{verse.text}&rdquo;
              </p>
              <div className="mt-4 space-y-3 border-t border-stone-200 pt-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Konteks</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-stone-700">{verse.context_summary}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">Ilustrasi</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-stone-700">{verse.practical_illustration}</p>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => void copyVerse(verse, index)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                    copiedIndex === index
                      ? "bg-amber-100 text-amber-900"
                      : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                  }`}
                >
                  {copiedIndex === index
                    ? "Tersalin ✓"
                    : copyErrorIndex === index
                      ? "Gagal menyalin"
                      : "Salin"}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      <footer className="mt-12 text-center text-xs text-stone-500">
        <p>VerseMate Youth · Dibuat dengan hangat untuk anak muda.</p>
      </footer>
    </main>
  );
}
