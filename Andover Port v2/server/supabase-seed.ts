import { sbFacilities, sbActivity } from "./supabase";

const FACILITIES = [
  {
    facility_number: 1,
    location_name: "Gradum Andover",
    address: "177 N Main St Suite 301, Middleton, MA 01949",
    city: "Middleton",
    state: "MA",
    zip: "01949",
    email: "andover@gradumgswing.com",
    phone: "(978) 880-1482",
    ig_account: "@gradumandover",
    lat: 42.5990,
    lng: -71.0150,
    status: "active",
  },
  {
    facility_number: 2,
    location_name: "Gradum Portsmouth",
    address: "124 Heritage Ave #7, Portsmouth, NH 03801",
    city: "Portsmouth",
    state: "NH",
    zip: "03801",
    email: "portsmouth@gradumgswing.com",
    phone: "(603) 380-8269",
    ig_account: "@gradumportsmouth",
    lat: 43.0817,
    lng: -70.7948,
    status: "active",
  },
];

export async function seedSupabase() {
  try {
    const existing = await sbFacilities.count();
    if (existing > 0) {
      console.log(`Supabase: ${existing} facilities already seeded, skipping`);
      return;
    }

    console.log("Seeding Supabase with facility data...");
    await sbFacilities.insert(FACILITIES);
    console.log(`Seeded ${FACILITIES.length} facilities to Supabase`);

    await sbActivity.insert([
      { type: "system", message: "Gradum Andover + Portsmouth Command Center initialized", count: FACILITIES.length },
    ]);

    console.log("Supabase seeded successfully");
  } catch (err) {
    console.error("Supabase seed error:", err);
    // Don't crash — fall back to SQLite
  }
}
