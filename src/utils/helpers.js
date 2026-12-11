export const TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel'];
export const OVERPACKED_MINUTES = 720;

// Costs are stored in L.E. and only converted for display (fixed sample rates).
export const CURRENCIES = {
  EGP: { label: 'L.E.', rate: 1 },
  USD: { label: 'USD', rate: 1 / 50 },
  EUR: { label: 'EUR', rate: 1 / 55 },
};

export const newId = () => crypto.randomUUID(); // UUID v4

export function formatMoney(egp, currency) {
  const { label, rate } = CURRENCIES[currency];
  const amount = (egp * rate).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${amount} ${label}`;
}

export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function dayTotals(cards) {
  return cards.reduce(
    (total, card) => ({
      minutes: total.minutes + card.duration,
      cost: total.cost + card.cost,
    }),
    { minutes: 0, cost: 0 },
  );
}

export function tripTotals({ days, cardsByDay }) {
  let spend = 0;
  let scheduled = 0;
  let total = 0;
  for (const day of days) {
    if (day.archived) continue;
    const cards = cardsByDay[day.id] ?? [];
    spend += dayTotals(cards).cost;
    total += cards.length;
    if (!day.unscheduled) scheduled += cards.length;
  }
  return { spend, scheduled, total };
}

export function filterCards(cards, query, tags) {
  const q = query.trim().toLowerCase();
  if (!q && tags.length === 0) return cards;
  return cards.filter(
    (card) =>
      (!q || `${card.title} ${card.notes}`.toLowerCase().includes(q)) &&
      (tags.length === 0 || card.tags.some((tag) => tags.includes(tag))),
  );
}

export function readFilters(search) {
  const params = new URLSearchParams(search);
  return {
    query: params.get('q') ?? '',
    tags: params.getAll('tag').filter((tag) => TAGS.includes(tag)),
  };
}

export function writeFilters(search, { query, tags }) {
  const params = new URLSearchParams(search);
  params.delete('q');
  params.delete('tag');
  tags.forEach((tag) => params.append('tag', tag));
  if (query) params.set('q', query);
  const text = params.toString();
  return text ? `?${text}` : '';
}

const stamp = () => ({ version: 1, lastModifiedAt: new Date().toISOString() });

const makeDay = (title, extra) => ({
  id: newId(),
  title,
  archived: false,
  unscheduled: false,
  ...stamp(),
  ...extra,
});

const makeCard = (title, duration, cost, tags, notes = '') => ({
  id: newId(),
  title,
  notes,
  duration,
  cost,
  tags,
  ...stamp(),
});

function makeTrip(days, cardLists) {
  return {
    meta: { id: newId(), name: 'Egypt Winter Trip', ...stamp() },
    budget: 20000,
    days,
    cardsByDay: Object.fromEntries(days.map((day, i) => [day.id, cardLists[i] ?? []])),
  };
}

export function makeSampleTrip() {
  return makeTrip(
    [
      makeDay('Unscheduled Ideas', { unscheduled: true }),
      makeDay('Day 1: Arrival'),
      makeDay('Day 2: Cairo'),
    ],
    [
      [makeCard('Nile felucca ride', 60, 300, ['Sightseeing'])],
      [
        makeCard('Airport transfer', 60, 450, ['Transit']),
        makeCard('Hotel check-in', 30, 2500, ['Hotel']),
        makeCard('Koshary dinner', 90, 180, ['Food'], 'Downtown'),
      ],
      [
        makeCard('Egyptian Museum', 180, 550, ['Sightseeing'], 'Buy tickets online'),
        makeCard('Khan el-Khalili walk', 120, 200, ['Sightseeing', 'Food']),
      ],
    ],
  );
}

const PLACES = [
  'Giza Pyramids',
  'Egyptian Museum',
  'Al-Azhar Park',
  'Citadel of Saladin',
  'Coptic Cairo',
  'Cairo Tower',
  'Luxor Temple',
  'Karnak Temple',
  'Philae Temple',
  'Alexandria Library',
];
const KINDS = [
  ['Visit', 'Sightseeing'],
  ['Lunch near', 'Food'],
  ['Taxi to', 'Transit'],
  ['Hotel stay by', 'Hotel'],
];

// Data for the performance test: `count` realistic activities in 8 columns.
export function makeSeedTrip(count = 520) {
  const days = [makeDay('Unscheduled Ideas', { unscheduled: true })];
  for (let i = 1; i <= 7; i += 1) days.push(makeDay(`Day ${i}`));
  const lists = days.map(() => []);
  for (let i = 0; i < count; i += 1) {
    const [verb, tag] = KINDS[i % KINDS.length];
    const place = PLACES[(i * 7) % PLACES.length];
    lists[i % days.length].push(
      makeCard(
        `${verb} ${place} #${i + 1}`,
        15 + (i % 6) * 15,
        50 + (i % 20) * 25,
        [tag],
        `Sample activity near ${place}`,
      ),
    );
  }
  return makeTrip(days, lists);
}
