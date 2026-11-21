import type {
  DaunJerukOption,
  FlavorOption,
  OrderStatus,
  Product,
  SpicyLevel,
} from "@/types";

export const BRAND_INFO = {
  name: "Tahu Walik",
  tagline: "Street Food Snacks",
  instagram: "@tahuwaliku",
  instagramUrl: "https://instagram.com/tahuwaliku",
  location: "Telkom University Jakarta - Kampus Minangkabau (C)",
  contactName: "Anarta",
  whatsappDisplay: "+62 812-8239-7512",
  whatsappNumber: "6281282397512",
  pickupDay: "Kamis",
  qrisImage: "/qris.jpg",
  mascotImage: "/maskot.png",
  defaultProductImage: "/produk-tahu-walik.jpg",
} as const;

export const FLAVOR_OPTIONS: { value: FlavorOption; description: string }[] = [
  { value: "Bojot", description: "Gurih wangi khas bumbu bojot" },
  { value: "Balado", description: "Pedas manis bumbu balado mantap" },
  { value: "BBQ", description: "Smoky gurih ala barbeque" },
  { value: "Jagung Bakar", description: "Manis gurih aroma jagung bakar" },
];

export const SPICY_LEVEL_OPTIONS: {
  level: SpicyLevel;
  label: string;
  surcharge: number;
  badge: string;
}[] = [
  { level: 1, label: "Level 1", surcharge: 0, badge: "+Rp0" },
  { level: 2, label: "Level 2", surcharge: 0, badge: "+Rp0" },
  { level: 3, label: "Level 3", surcharge: 0, badge: "+Rp0" },
  { level: 4, label: "Level 4", surcharge: 1000, badge: "+Rp1.000/porsi" },
  { level: 5, label: "Level 5", surcharge: 1000, badge: "+Rp1.000/porsi" },
];

export const DAUN_JERUK_OPTIONS: DaunJerukOption[] = [
  "Pakai Daun Jeruk",
  "Tanpa Daun Jeruk",
];

export const PICKUP_DAY_OPTIONS = ["Kamis"] as const;

export const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "SELESAI",
  "DIBATALKAN",
];

export const SEED_PRODUCTS: Product[] = [
  {
    id: "seed-1",
    name: "Tahu Walik Original",
    price: 15000,
    description:
      "Sensasi gurih renyah Tahu Walik isi bakso padat, disajikan lengkap bersama Basreng dan Otak-otak.",
    image_url: "/produk-tahu-walik.jpg",
    is_available: true,
    sort_order: 1,
  },
  {
    id: "seed-2",
    name: "Paket Tahu Walik + Air Mineral",
    price: 17000,
    description:
      "Paket hemat Tahu Walik isi bakso padat bersama Basreng dan Otak-otak, lengkap dengan Air Mineral segar.",
    image_url: "/produk-tahu-walik.jpg",
    is_available: true,
    sort_order: 2,
  },
  {
    id: "seed-3",
    name: "Paket Tahu Walik + Teh Pucuk",
    price: 19000,
    description:
      "Paket spesial Tahu Walik isi bakso padat bersama Basreng dan Otak-otak, makin mantap ditemani Teh Pucuk Harum dingin.",
    image_url: "/produk-tahu-walik.jpg",
    is_available: true,
    sort_order: 3,
  },
];
