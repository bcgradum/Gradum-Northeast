import { db } from "./db";
import { facilities, activityLog, users } from "@shared/schema";
import { count } from "drizzle-orm";
import * as bcrypt from "bcryptjs";

const FACILITIES_DATA = [
  {
    facilityNumber: 1,
    locationName: "Gradum Andover",
    address: "177 N Main St Suite 301, Middleton, MA 01949",
    city: "Middleton",
    state: "MA",
    zip: "01949",
    email: "andover@gradumgswing.com",
    phone: "(978) 880-1482",
    igAccount: "@gradumandover",
    lat: 42.5990,
    lng: -71.0150,
    status: "active",
  },
  {
    facilityNumber: 2,
    locationName: "Gradum Portsmouth",
    address: "124 Heritage Ave #7, Portsmouth, NH 03801",
    city: "Portsmouth",
    state: "NH",
    zip: "03801",
    email: "portsmouth@gradumgswing.com",
    phone: "(603) 380-8269",
    igAccount: "@gradumportsmouth",
    lat: 43.0817,
    lng: -70.7948,
    status: "active",
  },
];

export async function seedDatabase() {
  const existing = db.select({ count: count() }).from(facilities).get();
  if (existing && existing.count > 0) {
    // Facilities already seeded — check if athletes need to come in from JSON (no-op if file missing)
    await seedAthletesFromJson();
    return;
  }

  console.log("Seeding database...");

  // Insert facilities
  FACILITIES_DATA.forEach(f => db.insert(facilities).values(f).returning().get());

  // Seed a single generic activity so the activity feed isn't empty on first load
  db.insert(activityLog).values({
    type: "system",
    message: "Command center initialized",
    details: "Andover + Portsmouth facilities seeded",
    count: FACILITIES_DATA.length,
    facilityId: null,
  }).run();

  // Seed admin user
  const hashedAdminPassword = bcrypt.hashSync("gradum2024", 10);
  db.insert(users).values({
    name: "Admin",
    email: "media@gradumgswing.com",
    password: hashedAdminPassword,
    role: "admin",
    assignedFacilities: "[]",
  }).run();

  // Seed staff user (username stored in email field)
  const hashedStaffPassword = bcrypt.hashSync("MediaLNS1!", 10);
  db.insert(users).values({
    name: "Teamgradum",
    email: "Teamgradum",
    password: hashedStaffPassword,
    role: "staff",
    assignedFacilities: "[]",
  }).run();

  console.log("Database seeded successfully!");
}

export async function seedAthletesFromJson() {
  try {
    const { db: sqliteDb } = await import("./db");
    const { athletes: athletesTable } = await import("@shared/schema");
    const { count: countFn } = await import("drizzle-orm");
    const { sql: sqlFn } = await import("drizzle-orm");
    const path = (await import("path")).default;
    const fs = (await import("fs")).default;

    // Check current athlete count
    const existing = sqliteDb.select({ count: countFn() }).from(athletesTable).get();
    const currentCount = existing?.count ?? 0;

    // If we already have 5000+ athletes, skip
    if (currentCount >= 5000) {
      console.log(`Athletes already seeded: ${currentCount}`);
      return;
    }

    const seedPath = path.join(process.cwd(), "server", "athlete-seed.json");
    if (!fs.existsSync(seedPath)) {
      console.log("No athlete-seed.json found, skipping athlete seeding");
      return;
    }

    console.log(`Seeding athletes from JSON (current: ${currentCount})...`);
    const athletes = JSON.parse(fs.readFileSync(seedPath, "utf-8")) as any[];

    // Clear existing athletes first
    sqliteDb.run(sqlFn`DELETE FROM facility_athletes`);
    sqliteDb.run(sqlFn`DELETE FROM athletes`);

    const now = new Date().toISOString();
    let imported = 0;

    for (const a of athletes) {
      sqliteDb.run(sqlFn`INSERT INTO athletes
        (first_name, last_name, full_name, grad_year, school_name, city, state,
         position, sport, sources, ig_status, ig_handle, ig_confidence,
         nearest_facility_id, nearest_ig_account, priority_score, handle_status,
         created_at, updated_at)
        VALUES (${a.fn},${a.ln},${a.n},${a.gy},${a.sc},${a.ci},${a.st},
                ${a.po},${a.sp||"baseball"},${"[\"Airtable\"]"},${a.is||"not_found"},
                ${a.ig},${a.ic},${a.nf},${a.na},${a.ps||60},${a.hs},${now},${now})`);

      const rowid = (sqliteDb.get(sqlFn`SELECT last_insert_rowid() as id`) as any)?.id;

      if (rowid && a.fids) {
        for (const fid of a.fids) {
          try {
            sqliteDb.run(sqlFn`INSERT OR IGNORE INTO facility_athletes
              (facility_id, athlete_id, zone, is_nearest, added_at)
              VALUES (${fid},${rowid},'primary',${fid === a.nf ? 1 : 0},${now})`);
          } catch {}
        }
      }
      imported++;
      if (imported % 1000 === 0) console.log(`  ${imported} athletes seeded...`);
    }

    console.log(`Athletes seeded from JSON: ${imported}`);
  } catch (err) {
    console.error("Error seeding athletes from JSON:", err);
  }
}
