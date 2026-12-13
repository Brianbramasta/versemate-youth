export const BIBLE_BOOKS: Record<string, { testament: "pl" | "pb"; name: string }> = {
  kejadian: { testament: "pl", name: "Kejadian" },
  keluaran: { testament: "pl", name: "Keluaran" },
  imamat: { testament: "pl", name: "Imamat" },
  bilangan: { testament: "pl", name: "Bilangan" },
  ulangan: { testament: "pl", name: "Ulangan" },
  yosua: { testament: "pl", name: "Yosua" },
  hakim_hakim: { testament: "pl", name: "Hakim-hakim" },
  rut: { testament: "pl", name: "Rut" },
  "1_samuel": { testament: "pl", name: "1 Samuel" },
  "2_samuel": { testament: "pl", name: "2 Samuel" },
  "1_raja_raja": { testament: "pl", name: "1 Raja-raja" },
  "2_raja_raja": { testament: "pl", name: "2 Raja-raja" },
  "1_tawarikh": { testament: "pl", name: "1 Tawarikh" },
  "2_tawarikh": { testament: "pl", name: "2 Tawarikh" },
  ezra: { testament: "pl", name: "Ezra" },
  nehemia: { testament: "pl", name: "Nehemia" },
  ester: { testament: "pl", name: "Ester" },
  ayub: { testament: "pl", name: "Ayub" },
  mazmur: { testament: "pl", name: "Mazmur" },
  amsal: { testament: "pl", name: "Amsal" },
  pengkotbah: { testament: "pl", name: "Pengkhotbah" },
  kidung_agung: { testament: "pl", name: "Kidung Agung" },
  yesaya: { testament: "pl", name: "Yesaya" },
  yeremia: { testament: "pl", name: "Yeremia" },
  ratapan: { testament: "pl", name: "Ratapan" },
  yehezkiel: { testament: "pl", name: "Yehezkiel" },
  daniel: { testament: "pl", name: "Daniel" },
  hosea: { testament: "pl", name: "Hosea" },
  yoel: { testament: "pl", name: "Yoel" },
  amos: { testament: "pl", name: "Amos" },
  obaja: { testament: "pl", name: "Obaja" },
  yunus: { testament: "pl", name: "Yunus" },
  mikha: { testament: "pl", name: "Mikha" },
  nahum: { testament: "pl", name: "Nahum" },
  habakuk: { testament: "pl", name: "Habakuk" },
  zefanya: { testament: "pl", name: "Zefanya" },
  hagai: { testament: "pl", name: "Hagai" },
  zakaria: { testament: "pl", name: "Zakharia" },
  maleakhi: { testament: "pl", name: "Maleakhi" },
  matius: { testament: "pb", name: "Matius" },
  markus: { testament: "pb", name: "Markus" },
  lukas: { testament: "pb", name: "Lukas" },
  yohanes: { testament: "pb", name: "Yohanes" },
  kisah_para_rasul: { testament: "pb", name: "Kisah Para Rasul" },
  roma: { testament: "pb", name: "Roma" },
  "1_korintus": { testament: "pb", name: "1 Korintus" },
  "2_korintus": { testament: "pb", name: "2 Korintus" },
  galatia: { testament: "pb", name: "Galatia" },
  efesus: { testament: "pb", name: "Efesus" },
  filipi: { testament: "pb", name: "Filipi" },
  kolose: { testament: "pb", name: "Kolose" },
  "1_tesalonika": { testament: "pb", name: "1 Tesalonika" },
  "2_tesalonika": { testament: "pb", name: "2 Tesalonika" },
  "1_timotius": { testament: "pb", name: "1 Timotius" },
  "2_timotius": { testament: "pb", name: "2 Timotius" },
  titus: { testament: "pb", name: "Titus" },
  filemon: { testament: "pb", name: "Filemon" },
  ibrani: { testament: "pb", name: "Ibrani" },
  yakobus: { testament: "pb", name: "Yakobus" },
  "1_petrus": { testament: "pb", name: "1 Petrus" },
  "2_petrus": { testament: "pb", name: "2 Petrus" },
  "1_yohanes": { testament: "pb", name: "1 Yohanes" },
  "2_yohanes": { testament: "pb", name: "2 Yohanes" },
  "3_yohanes": { testament: "pb", name: "3 Yohanes" },
  yudas: { testament: "pb", name: "Yudas" },
  wahyu: { testament: "pb", name: "Wahyu" },
};

export function normalizeBibleSlug(value: string): string {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  if (BIBLE_BOOKS[normalized]) return normalized;

  for (const [slug, book] of Object.entries(BIBLE_BOOKS)) {
    if (
      book.name
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_") === normalized
    ) {
      return slug;
    }
  }

  const aliases: Record<string, string> = {
    pengkhotbah: "pengkotbah",
    zakharia: "zakaria",
  };

  return aliases[normalized] ?? normalized;
}
