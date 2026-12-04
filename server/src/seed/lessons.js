// Owner: Walaa. Lessons from the front-end sample data (src/data/lessons.js)
import { Lesson } from "../models/index.js";

const slots = (list) => list.map(([date, time, seatsLeft]) => ({ date, time, seatsLeft }));

// Returns { wheel, handbuilding, glazing, loom, calligraphy, camera }
export async function seedLessons({ create, users, crafts }) {
  const lessons = [
    {
      key: "wheel",
      craftsperson: users.noura._id,
      craft: crafts.pottery._id,
      title: "Wheel throwing for beginners",
      description:
        "Learn to centre clay on the wheel, open it up and pull your first cup. No experience needed. All clay and tools are provided in class.",
      level: "Beginner",
      duration: "2 hours",
      price: 150,
      maxLearners: 6,
      location: "Al Olaya studio, Riyadh",
      image: "/images/pottery.png",
      rating: 4.8,
      reviewCount: 12,
      slots: slots([
        ["2026-12-10", "4:00 - 6:00 PM", 3],
        ["2026-12-10", "6:30 - 8:30 PM", 1],
        ["2026-12-12", "10:00 AM - 12:00 PM", 0],
        ["2026-12-12", "4:00 - 6:00 PM", 4],
        ["2026-12-17", "6:30 - 8:30 PM", 2],
        ["2026-12-19", "10:00 AM - 12:00 PM", 5],
      ]),
      checklist: [
        { name: "Apron", description: "Protects your clothes from wet clay.", price: 40 },
        { name: "Small towel", description: "Keeps your hands dry between steps.", price: 15 },
        { name: "Trimming tool set", description: "Used to shape and trim the base of your cup.", price: 60 },
        { name: "Natural sponge", description: "Smooths the surface while throwing.", price: 10 },
        { name: "Clay (2 kg)", description: "Provided by the craftsperson in your first lesson.", price: 0, provided: true },
      ],
    },
    { key: "handbuilding", craftsperson: users.noura._id, craft: crafts.pottery._id, title: "Hand-building: bowls and cups", level: "Beginner", duration: "2 hours", price: 180, location: "Riyadh", slots: slots([["2026-12-14", "4:00 - 6:00 PM", 6]]) },
    { key: "glazing", craftsperson: users.noura._id, craft: crafts.pottery._id, title: "Glazing and finishing", level: "Intermediate", duration: "3 hours", price: 200, location: "Riyadh", slots: slots([["2026-12-21", "4:00 - 7:00 PM", 5]]) },
    { key: "loom", craftsperson: users.lina._id, craft: crafts.weaving._id, title: "Intro to loom weaving", level: "Beginner", duration: "2 hours", price: 180, location: "Amman", slots: slots([["2026-12-05", "5:00 - 7:00 PM", 2], ["2026-12-15", "5:00 - 7:00 PM", 4]]) },
    { key: "calligraphy", craftsperson: users.omar._id, craft: crafts.calligraphy._id, title: "Arabic calligraphy basics", level: "Beginner", duration: "1.5 hours", price: 120, location: "Jeddah", slots: slots([["2026-12-16", "3:00 - 4:30 PM", 6]]) },
    { key: "camera", craftsperson: users.sara_m._id, craft: crafts.photography._id, title: "Camera basics: shoot in manual", level: "Beginner", duration: "2 hours", price: 200, location: "Dubai", slots: slots([["2026-12-08", "6:00 - 8:00 PM", 3]]) },
  ];

  const docs = await create(Lesson, lessons.map(({ key, ...rest }) => rest));
  return Object.fromEntries(lessons.map((l, i) => [l.key, docs[i]]));
}
