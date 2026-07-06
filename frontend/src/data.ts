import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, updateDoc, deleteDoc,
  query, where, orderBy, limit, onSnapshot, serverTimestamp, arrayUnion,
  writeBatch, Timestamp, QueryConstraint,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { db, storage } from "./firebase";

// -------------------- Collections --------------------
export const COL = {
  users: "users",
  providers: "providers",
  categories: "categories",
  services: "services",
  bookings: "bookings",
  reviews: "reviews",
  offers: "offers",
  notifications: "notifications",
};

// -------------------- Types --------------------
export type Role = "customer" | "provider";
export interface UserDoc {
  id: string; role: Role; name?: string; email?: string; phone?: string;
  address?: string; profile_photo?: string;
  wallet_balance?: number; loyalty_points?: number;
  // provider fields
  category_id?: string | null; skills?: string[]; experience_years?: number;
  bio?: string; available?: boolean; rating?: number; reviews_count?: number;
  earnings_total?: number;
  created_at?: Timestamp | any;
}
export interface BookingDoc {
  id?: string;
  customer_id: string; customer_name?: string; customer_phone?: string;
  service_id: string; service_name: string;
  provider_id: string; provider_name: string;
  scheduled_at: string; address: string; description: string;
  photos: string[]; emergency: boolean;
  payment_method: "cash" | "upi" | "wallet";
  status: string; price: number;
  created_at?: any; timeline: { status: string; at: string }[];
}

// -------------------- Helpers --------------------
async function getAll<T = any>(col: string, ...constraints: QueryConstraint[]): Promise<T[]> {
  const snap = await getDocs(constraints.length ? query(collection(db, col), ...constraints) : collection(db, col));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as T));
}

async function getOne<T = any>(col: string, id: string): Promise<T | null> {
  const s = await getDoc(doc(db, col, id));
  return s.exists() ? ({ id: s.id, ...s.data() } as T) : null;
}

// -------------------- Users --------------------
export const usersApi = {
  async create(uid: string, data: Partial<UserDoc>) {
    await setDoc(doc(db, COL.users, uid), {
      ...data,
      created_at: serverTimestamp(),
      wallet_balance: data.wallet_balance ?? 0,
      loyalty_points: data.loyalty_points ?? 0,
    }, { merge: true });
    return this.get(uid);
  },
  async get(uid: string): Promise<UserDoc | null> {
    return getOne<UserDoc>(COL.users, uid);
  },
  async update(uid: string, patch: Partial<UserDoc>) {
    const clean: any = {};
    Object.entries(patch).forEach(([k, v]) => { if (v !== undefined) clean[k] = v; });
    await updateDoc(doc(db, COL.users, uid), clean);
    return this.get(uid);
  },
};

// -------------------- Catalog --------------------
export const catalogApi = {
  categories: () => getAll(COL.categories, orderBy("name", "asc")),
  services: async (categoryId?: string) => {
    if (categoryId) return getAll(COL.services, where("category_id", "==", categoryId));
    return getAll(COL.services);
  },
  service: (id: string) => getOne(COL.services, id),
  offers: () => getAll(COL.offers),
};

// -------------------- Providers --------------------
export const providersApi = {
  list: async (categoryId?: string) => {
    if (categoryId) return getAll(COL.providers, where("category_id", "==", categoryId), orderBy("distance_km", "asc"));
    return getAll(COL.providers, orderBy("distance_km", "asc"));
  },
  get: (id: string) => getOne(COL.providers, id),
};

// -------------------- Bookings --------------------
export const bookingsApi = {
  async create(payload: Omit<BookingDoc, "id" | "status" | "created_at" | "timeline"> & { status?: string }): Promise<BookingDoc> {
    const nowIso = new Date().toISOString();
    const data = {
      ...payload,
      status: "confirmed",
      created_at: serverTimestamp(),
      timeline: [{ status: "confirmed", at: nowIso }],
    };
    const r = await addDoc(collection(db, COL.bookings), data);
    return { id: r.id, ...data } as BookingDoc;
  },
  async listMine(customerId: string) {
    return getAll<BookingDoc>(COL.bookings, where("customer_id", "==", customerId), orderBy("created_at", "desc"));
  },
  async availableForProvider(_providerId?: string) {
    // For MVP any provider sees confirmed bookings (open pool)
    return getAll<BookingDoc>(COL.bookings, where("status", "==", "confirmed"), orderBy("created_at", "desc"));
  },
  async listForProvider(providerId: string) {
    return getAll<BookingDoc>(COL.bookings, where("provider_id", "==", providerId), orderBy("created_at", "desc"));
  },
  get: (id: string) => getOne<BookingDoc>(COL.bookings, id),
  async updateStatus(id: string, status: string) {
    const entry = { status, at: new Date().toISOString() };
    await updateDoc(doc(db, COL.bookings, id), { status, timeline: arrayUnion(entry) });
    return this.get(id);
  },
  async cancel(id: string) { return this.updateStatus(id, "cancelled"); },
  subscribe(id: string, cb: (b: BookingDoc | null) => void) {
    return onSnapshot(doc(db, COL.bookings, id), (s) => {
      cb(s.exists() ? ({ id: s.id, ...s.data() } as BookingDoc) : null);
    });
  },
  subscribeMine(customerId: string, cb: (list: BookingDoc[]) => void) {
    const q = query(collection(db, COL.bookings), where("customer_id", "==", customerId), orderBy("created_at", "desc"));
    return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as BookingDoc))));
  },
  subscribeAvailable(cb: (list: BookingDoc[]) => void) {
    const q = query(collection(db, COL.bookings), where("status", "==", "confirmed"), orderBy("created_at", "desc"));
    return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as BookingDoc))));
  },
};

// -------------------- Reviews --------------------
export const reviewsApi = {
  async create(data: { booking_id: string; provider_id: string; customer_id: string; customer_name?: string; rating: number; comment?: string }) {
    const r = await addDoc(collection(db, COL.reviews), { ...data, created_at: serverTimestamp() });
    return { id: r.id, ...data };
  },
  listForProvider: (providerId: string) =>
    getAll(COL.reviews, where("provider_id", "==", providerId), orderBy("created_at", "desc")),
};

// -------------------- Storage --------------------
export const storageApi = {
  async uploadImage(pathPrefix: string, uri: string): Promise<string> {
    const res = await fetch(uri);
    const blob = await res.blob();
    const key = `${pathPrefix}/${Date.now()}.jpg`;
    const r = ref(storage, key);
    await uploadBytes(r, blob);
    return getDownloadURL(r);
  },
};

// -------------------- Seed --------------------
const CATEGORIES = [
  { id: "cat-electrician", name: "Electrician", slug: "electrician", icon: "flash", color: "#F5A623",
    image: "https://images.unsplash.com/photo-1751486289947-4f5f5961b3aa?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwxfHxlbGVjdHJpY2lhbiUyMHJlcGFpcmluZyUyMGhvbWUlMjB3aXJpbmd8ZW58MHx8fHwxNzgzMjc2NDI1fDA&ixlib=rb-4.1.0&q=85" },
  { id: "cat-plumber", name: "Plumber", slug: "plumber", icon: "water", color: "#4A7C59",
    image: "https://images.pexels.com/photos/6419128/pexels-photo-6419128.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940" },
];

const SERVICES = [
  { name: "House Wiring", price: 1500, duration: "3-5 hrs", cat: "cat-electrician", icon: "flash-outline" },
  { name: "Fan Installation", price: 400, duration: "45 min", cat: "cat-electrician", icon: "sync-outline" },
  { name: "Switch Repair", price: 200, duration: "30 min", cat: "cat-electrician", icon: "toggle-outline" },
  { name: "MCB Repair", price: 350, duration: "45 min", cat: "cat-electrician", icon: "hardware-chip-outline" },
  { name: "Inverter Installation", price: 800, duration: "1-2 hrs", cat: "cat-electrician", icon: "battery-charging-outline" },
  { name: "AC Wiring", price: 900, duration: "1-2 hrs", cat: "cat-electrician", icon: "snow-outline" },
  { name: "Geyser Installation", price: 600, duration: "1 hr", cat: "cat-electrician", icon: "flame-outline" },
  { name: "Motor Repair", price: 700, duration: "1-2 hrs", cat: "cat-electrician", icon: "cog-outline" },
  { name: "Short Circuit Repair", price: 500, duration: "1 hr", cat: "cat-electrician", icon: "warning-outline" },
  { name: "Emergency Electrical Service", price: 1200, duration: "ASAP", cat: "cat-electrician", icon: "alert-circle-outline" },
  { name: "Tap Repair", price: 250, duration: "30 min", cat: "cat-plumber", icon: "water-outline" },
  { name: "Pipe Leakage", price: 400, duration: "1 hr", cat: "cat-plumber", icon: "warning-outline" },
  { name: "Water Tank Cleaning", price: 800, duration: "2 hrs", cat: "cat-plumber", icon: "cube-outline" },
  { name: "Bathroom Fitting", price: 1500, duration: "3-4 hrs", cat: "cat-plumber", icon: "construct-outline" },
  { name: "Kitchen Plumbing", price: 1200, duration: "2-3 hrs", cat: "cat-plumber", icon: "restaurant-outline" },
  { name: "Toilet Repair", price: 500, duration: "1 hr", cat: "cat-plumber", icon: "medkit-outline" },
  { name: "Water Motor Installation", price: 900, duration: "1-2 hrs", cat: "cat-plumber", icon: "cog-outline" },
  { name: "Drain Cleaning", price: 600, duration: "1 hr", cat: "cat-plumber", icon: "trash-outline" },
  { name: "Water Heater Connection", price: 700, duration: "1 hr", cat: "cat-plumber", icon: "flame-outline" },
  { name: "Emergency Plumbing Service", price: 1200, duration: "ASAP", cat: "cat-plumber", icon: "alert-circle-outline" },
];

const PROVIDERS = [
  { name: "Rajesh Kumar", cat: "cat-electrician", rating: 4.8, reviews: 142, exp: 8, distance_km: 1.2, verified: true },
  { name: "Amit Sharma", cat: "cat-electrician", rating: 4.7, reviews: 98, exp: 6, distance_km: 2.4, verified: true },
  { name: "Suresh Patel", cat: "cat-electrician", rating: 4.6, reviews: 76, exp: 5, distance_km: 3.1, verified: true },
  { name: "Vijay Singh", cat: "cat-electrician", rating: 4.9, reviews: 210, exp: 12, distance_km: 4.5, verified: true },
  { name: "Ramesh Yadav", cat: "cat-plumber", rating: 4.8, reviews: 156, exp: 10, distance_km: 0.9, verified: true },
  { name: "Manoj Verma", cat: "cat-plumber", rating: 4.7, reviews: 89, exp: 7, distance_km: 2.1, verified: true },
  { name: "Deepak Gupta", cat: "cat-plumber", rating: 4.5, reviews: 64, exp: 4, distance_km: 3.6, verified: true },
  { name: "Anil Mishra", cat: "cat-plumber", rating: 4.9, reviews: 178, exp: 11, distance_km: 5.0, verified: true },
];

const OFFERS = [
  { id: "off-1", title: "20% OFF First Booking", code: "WELCOME20", discount: 20, color: "#4A7C59" },
  { id: "off-2", title: "Flat ₹100 OFF Electrical", code: "ELEC100", discount: 100, color: "#F5A623" },
  { id: "off-3", title: "Emergency Service Discount", code: "SOS10", discount: 10, color: "#FF3B30" },
];

const AVATARS = [
  "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=400",
  "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400",
  "https://images.unsplash.com/photo-1521119989659-a83eee488004?w=400",
];

export async function ensureSeed() {
  // Skip if categories already exist
  const catSnap = await getDocs(collection(db, COL.categories));
  if (catSnap.size > 0) return;

  const batch = writeBatch(db);
  CATEGORIES.forEach((c) => batch.set(doc(db, COL.categories, c.id), c));
  SERVICES.forEach((s, i) => {
    const id = `svc-${String(i + 1).padStart(2, "0")}`;
    batch.set(doc(db, COL.services, id), {
      name: s.name, category_id: s.cat, base_price: s.price, duration: s.duration,
      icon: s.icon, description: `Professional ${s.name.toLowerCase()} service by verified experts.`,
    });
  });
  PROVIDERS.forEach((p, i) => {
    const id = `prv-${String(i + 1).padStart(2, "0")}`;
    batch.set(doc(db, COL.providers, id), {
      user_id: null, name: p.name, category_id: p.cat, rating: p.rating,
      reviews_count: p.reviews, experience_years: p.exp, distance_km: p.distance_km,
      verified: p.verified, available: true, photo: AVATARS[i % AVATARS.length],
      bio: `Experienced professional with ${p.exp} years of expertise.`,
      skills: [], phone: `+9198${1000000 + i * 11}`,
    });
  });
  OFFERS.forEach((o) => batch.set(doc(db, COL.offers, o.id), o));
  await batch.commit();
}
