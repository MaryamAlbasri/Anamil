// Owner: Hawra. Demo shop products
import { Product, Lesson } from "../models/index.js";

// Returns { vase, bowl, tools, apron, yarn, pens, board }
export async function seedProducts({ create, users, crafts, lessons }) {
  const products = [
    { key: "vase", craftsperson: users.noura._id, craft: crafts.pottery._id, name: "Handmade Pottery Vase", description: "Wheel-thrown vase with a speckled glaze.", price: 150, stock: 4, images: ["/images/pottery.png"] },
    { key: "bowl", craftsperson: users.noura._id, craft: crafts.pottery._id, name: "Handmade Ceramic Bowl", description: "Everyday bowl, food safe.", price: 90, stock: 10 },
    { key: "tools", craftsperson: users.noura._id, craft: crafts.pottery._id, name: "Trimming tool set", description: "Six tools for trimming and shaping.", price: 60, stock: 2 },
    { key: "apron", craftsperson: users.noura._id, craft: crafts.pottery._id, name: "Pottery apron", description: "Heavy cotton apron.", price: 40, stock: 0 },
    { key: "yarn", craftsperson: users.lina._id, craft: crafts.weaving._id, name: "Wool yarn bundle", description: "Five colours for your first weave.", price: 75, stock: 12 },
    { key: "pens", craftsperson: users.omar._id, craft: crafts.calligraphy._id, name: "Qalam starter pen set", description: "Three bamboo pens and ink.", price: 85, stock: 8 },
    { key: "board", craftsperson: users.khalid._id, craft: crafts.woodwork._id, name: "Olive wood serving board", description: "Hand-finished serving board.", price: 220, stock: 3 },
  ];

  const docs = await create(Product, products.map(({ key, ...rest }) => rest));
  const byKey = Object.fromEntries(products.map((p, i) => [p.key, docs[i]]));

  // Link the wheel lesson's "what to buy" items to shop products, so the
  // checklist can add them to the cart. (Lessons are seeded before products.)
  if (lessons?.wheel && byKey.apron?._id) {
    await Lesson.updateOne(
      { _id: lessons.wheel._id },
      {
        $set: {
          "checklist.$[apron].product": byKey.apron._id,
          "checklist.$[tools].product": byKey.tools._id,
        },
      },
      { arrayFilters: [{ "apron.name": "Apron" }, { "tools.name": "Trimming tool set" }] }
    );
  }

  return byKey;
}
