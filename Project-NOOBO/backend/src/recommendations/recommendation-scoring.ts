export interface StockFit {
  jumlah: number;
  tersedia: number;
}

export interface PackageScoreInput {
  jumlah_peserta: number;
  kapasitas: number;
  kondisi: string[];
  stock: StockFit[];
  contextScore?: number;
  facilityScore?: number;
}

export interface ContextMatchResult {
  score: number;
  matched: boolean;
}

export interface FacilityMatchResult {
  score: number;
  matchedFacilities: string[];
}

const CONDITION_SCORE: Record<string, number> = {
  'Sangat Baik': 100,
  Baik: 85,
  Cukup: 70,
  Rusak: 0,
};

const WEIGHTS = {
  capacity: 0.35,
  stock: 0.25,
  context: 0.2,
  condition: 0.1,
  facility: 0.1,
};

const ROOM_CONTEXT_RULES: Array<{
  roomTerms: string[];
  eventKeywords: string[];
}> = [
  {
    roomTerms: ['laboratorium', 'lab'],
    eventKeywords: [
      'lab',
      'laboratorium',
      'praktikum',
      'coding',
      'pemrograman',
      'komputer',
      'software',
      'jaringan',
      'iot',
      'simulasi',
    ],
  },
  {
    roomTerms: ['seminar'],
    eventKeywords: [
      'seminar',
      'webinar',
      'kuliah',
      'talkshow',
      'simposium',
      'symposium',
      'workshop',
      'lokakarya',
      'pelatihan',
      'sosialisasi',
    ],
  },
  {
    roomTerms: ['rapat'],
    eventKeywords: [
      'rapat',
      'meeting',
      'diskusi',
      'musyawarah',
      'evaluasi',
      'koordinasi',
      'briefing',
      'pleno',
      'wawancara',
    ],
  },
  {
    roomTerms: ['auditorium', 'aula'],
    eventKeywords: [
      'auditorium',
      'aula',
      'wisuda',
      'konser',
      'pentas',
      'panggung',
      'akbar',
      'nasional',
      'internasional',
      'inaugurasi',
      'pkkmb',
      'expo',
    ],
  },
];

const FACILITY_STOPWORDS: Record<string, true> = {
  ruang: true,
  ruangan: true,
  unit: true,
  buah: true,
  set: true,
  yang: true,
  dan: true,
  untuk: true,
  dengan: true,
  portable: true,
  portabel: true,
  lipat: true,
  wireless: true,
  meter: true,
  kebutuhan: true,
  lain: true,
  catatan: true,
  butuh: true,
};

export function capacityScore(peserta: number, kapasitas: number): number {
  if (kapasitas <= 0 || peserta <= 0 || kapasitas < peserta) return 0;
  return round2((peserta / kapasitas) * 100);
}

export function stockScore({ jumlah, tersedia }: StockFit): number {
  if (jumlah <= 0) return 100;
  if (tersedia <= 0 || tersedia < jumlah) return 0;
  return round2((jumlah / tersedia) * 100);
}

export function conditionScore(kondisi: string): number {
  return CONDITION_SCORE[kondisi] ?? 60;
}

export function matchesFacility(fasilitas: string[], term: string): boolean {
  const normTerm = term.trim().toLowerCase();
  if (normTerm.length < 2 || fasilitas.length === 0) return false;
  const termWords = tokenize(normTerm);

  return fasilitas.some((item) => {
    const normItem = item.trim().toLowerCase();
    if (normItem.length < 2) return false;
    if (normItem.length >= 3 && (normTerm.includes(normItem) || normItem.includes(normTerm))) {
      return true;
    }
    if (termWords.has(normItem)) return true;
    const itemWords = tokenize(normItem);
    for (const word of itemWords) {
      if (word.length >= 3 && !FACILITY_STOPWORDS[word] && termWords.has(word)) {
        return true;
      }
    }
    return false;
  });
}

export function contextMatchScore(
  contextText: string,
  room: { jenis: string; nama_ruangan: string },
): ContextMatchResult {
  const normContext = contextText.toLowerCase();
  const contextWords = tokenize(normContext);
  const roomText = `${room.jenis} ${room.nama_ruangan}`.toLowerCase();

  const normJenis = room.jenis.trim().toLowerCase();
  if (normJenis.length >= 3 && normContext.includes(normJenis)) {
    return { score: 100, matched: true };
  }

  const inferredRules = ROOM_CONTEXT_RULES.filter((rule) =>
    rule.eventKeywords.some((keyword) =>
      keyword.includes(' ') ? normContext.includes(keyword) : contextWords.has(keyword),
    ),
  );

  if (inferredRules.length === 0) {
    return { score: 70, matched: false };
  }

  const roomMatches = inferredRules.some((rule) =>
    rule.roomTerms.some((term) => roomText.includes(term)),
  );
  return roomMatches ? { score: 100, matched: true } : { score: 30, matched: false };
}

export function facilityMatchScore(
  fasilitas: string[],
  requestedTerms: string[],
  contextText: string,
): FacilityMatchResult {
  if (fasilitas.length === 0) {
    return { score: 50, matchedFacilities: [] };
  }

  const terms = [...requestedTerms, contextText].filter((t) => t.trim().length > 0);
  const matchedFacilities = fasilitas.filter((item) =>
    terms.some((term) => matchesFacility([item], term)),
  );

  if (matchedFacilities.length > 0) {
    return {
      score: round2(Math.min(100, 75 + matchedFacilities.length * 12.5)),
      matchedFacilities,
    };
  }

  return { score: 60, matchedFacilities: [] };
}

export function scorePackage(input: PackageScoreInput): number {
  const capacity = capacityScore(input.jumlah_peserta, input.kapasitas);

  const stock = input.stock.length
    ? average(input.stock.map((fit) => stockScore(fit)))
    : 100;

  const condition = input.kondisi.length
    ? average(input.kondisi.map((value) => conditionScore(value)))
    : 100;

  const context = input.contextScore ?? 70;
  const facility = input.facilityScore ?? 50;

  return round2(
    capacity * WEIGHTS.capacity +
      stock * WEIGHTS.stock +
      context * WEIGHTS.context +
      condition * WEIGHTS.condition +
      facility * WEIGHTS.facility,
  );
}

function tokenize(text: string): Set<string> {
  return new Set(text.match(/[a-z0-9]+/g) ?? []);
}

function average(values: number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
