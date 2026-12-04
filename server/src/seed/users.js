// Owner: Maryam. Demo accounts
import { User } from "../models/index.js";

// Same password for every demo account (listed in the README as demo logins)
export const DEMO_PASSWORD = "Anamil-demo-2026";

// Craftspeople from the front-end sample data (src/data/craftspeople.js)
const craftspeople = [
  { key: "noura", email: "noura@anamil.test", name: "Noura Alqahtani", craft: "pottery", city: "Riyadh", rating: 4.8, reviewCount: 32, priceFrom: 150, bg: "#F6DCCB", verification: "approved" },
  { key: "lina", email: "lina@anamil.test", name: "Lina Haddad", craft: "weaving", city: "Amman", rating: 4.9, reviewCount: 41, priceFrom: 180, bg: "#F3E3C3", verification: "approved" },
  { key: "omar", email: "omar@anamil.test", name: "Omar Alsharif", craft: "calligraphy", city: "Jeddah", rating: 4.7, reviewCount: 18, priceFrom: 120, bg: "#E4E1F0", verification: "approved" },
  { key: "sara_m", email: "saram@anamil.test", name: "Sara Mansour", craft: "photography", city: "Dubai", rating: 4.9, reviewCount: 56, priceFrom: 200, bg: "#D6E4F0", verification: "approved" },
  { key: "huda", email: "huda@anamil.test", name: "Huda Alzahrani", craft: "sewing", city: "Riyadh", rating: 4.6, reviewCount: 23, priceFrom: 100, bg: "#F6D9E1", verification: "pending" },
  { key: "khalid", email: "khalid@anamil.test", name: "Khalid Alghamdi", craft: "woodwork", city: "Dammam", rating: 4.8, reviewCount: 15, priceFrom: 200, bg: "#DCE6D4", verification: "approved" },
];

// Returns { admin, sara, fatima, noura, lina, omar, sara_m, huda, khalid } (key -> User document)
export async function seedUsers({ create, crafts }) {
  const people = [
    { key: "admin", name: "Anamil Admin", email: "admin@anamil.test", role: "admin", city: "Dammam" },
    { key: "sara", name: "Sara Ahmed", email: "sara@anamil.test", role: "learner", city: "Dammam", phone: "0501234567" },
    { key: "fatima", name: "Fatima Ali", email: "fatima@anamil.test", role: "learner", city: "Khobar", phone: "0551234567" },
    ...craftspeople.map((c) => {
      const craftName = crafts[c.craft].name.toLowerCase();
      return {
        key: c.key,
        name: c.name,
        email: c.email,
        role: "craftsperson",
        city: c.city,
        craftspersonProfile: {
          craft: crafts[c.craft]._id,
          experience: `Several years of ${craftName} experience`,
          teaching: `Beginner ${craftName} workshops`,
          bio: `${c.name.split(" ")[0]} teaches ${craftName} in ${c.city}.`,
          image: `/images/${c.craft}.png`,
          bg: c.bg,
          priceFrom: c.priceFrom,
          rating: c.rating,
          reviewCount: c.reviewCount,
          verification: { status: c.verification },
        },
      };
    }),
  ];

  const docs = await create(
    User,
    people.map(({ key, ...rest }) => ({ ...rest, password: DEMO_PASSWORD }))
  );
  return Object.fromEntries(people.map((p, i) => [p.key, docs[i]]));
}
