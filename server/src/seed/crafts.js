// Owner: Maryam. Same crafts as the front-end (src/data/crafts.js)
import { Craft } from "../models/index.js";

const crafts = [
  { slug: "pottery", name: "Pottery" },
  { slug: "weaving", name: "Weaving" },
  { slug: "sewing", name: "Sewing" },
  { slug: "photography", name: "Photography" },
  { slug: "calligraphy", name: "Calligraphy" },
  { slug: "woodwork", name: "Woodwork" },
  { slug: "jewelry", name: "Jewelry making" },
  { slug: "embroidery", name: "Embroidery" },
  { slug: "knitting", name: "Knitting" },
  { slug: "painting", name: "Painting" },
  { slug: "leatherwork", name: "Leatherwork" },
  { slug: "candle-making", name: "Candle making" },
  { slug: "baking", name: "Baking" },
];

// Returns { pottery: <Craft>, weaving: <Craft>, ... } so other files can use crafts.pottery._id
export async function seedCrafts({ create }) {
  const docs = await create(
    Craft,
    crafts.map((c) => ({ ...c, image: `/images/${c.slug}.png` }))
  );
  return Object.fromEntries(docs.map((d) => [d.slug, d]));
}
