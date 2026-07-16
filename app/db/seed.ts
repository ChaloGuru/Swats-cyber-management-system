import { config } from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import bcrypt from "bcryptjs";
import * as schema from "./schema";

config({ path: ".env.local" });
config();

const connectionUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionUrl) throw new Error("DIRECT_URL (or DATABASE_URL) is not set");
const sql = neon(connectionUrl);
const db = drizzle(sql, { schema });

const SERVICES: {
  name: string;
  category: string;
  pricingType: "fixed" | "per_page" | "per_hour" | "per_unit";
  price: string;
}[] = [
  { name: "Printing (B&W)", category: "Printing", pricingType: "per_page", price: "10" },
  { name: "Printing (Colour)", category: "Printing", pricingType: "per_page", price: "20" },
  { name: "Photocopying", category: "Printing", pricingType: "per_page", price: "5" },
  { name: "Scanning", category: "Printing", pricingType: "per_page", price: "20" },
  { name: "Lamination", category: "Printing", pricingType: "per_unit", price: "50" },
  { name: "Binding", category: "Printing", pricingType: "fixed", price: "100" },
  { name: "Spiral Binding", category: "Printing", pricingType: "fixed", price: "150" },
  { name: "Passport Photos", category: "Photo", pricingType: "fixed", price: "200" },
  { name: "Instant Photo Printing", category: "Photo", pricingType: "per_unit", price: "30" },
  { name: "Passport Photo Soft Copy", category: "Photo", pricingType: "fixed", price: "100" },
  { name: "Passport & Visa Photo Editing", category: "Photo", pricingType: "fixed", price: "150" },
  { name: "CV Writing & Revamping", category: "Applications", pricingType: "fixed", price: "300" },
  { name: "Cover Letter Writing", category: "Applications", pricingType: "fixed", price: "200" },
  { name: "Job Applications", category: "Applications", pricingType: "fixed", price: "150" },
  { name: "KRA PIN Registration & Returns", category: "Government", pricingType: "fixed", price: "300" },
  { name: "SHA Registration", category: "Government", pricingType: "fixed", price: "200" },
  { name: "NSSF Services", category: "Government", pricingType: "fixed", price: "200" },
  { name: "eCitizen Services", category: "Government", pricingType: "fixed", price: "250" },
  { name: "HELB Applications", category: "Government", pricingType: "fixed", price: "250" },
  { name: "KUCCPS Applications", category: "Government", pricingType: "fixed", price: "250" },
  { name: "NTSA Services", category: "Government", pricingType: "fixed", price: "300" },
  { name: "NHIF/Medical Registration", category: "Government", pricingType: "fixed", price: "200" },
  { name: "Birth Certificate Applications", category: "Government", pricingType: "fixed", price: "300" },
  { name: "Good Conduct Applications", category: "Government", pricingType: "fixed", price: "500" },
  { name: "Driving Licence Renewal", category: "Government", pricingType: "fixed", price: "300" },
  { name: "Business Registration", category: "Government", pricingType: "fixed", price: "1000" },
  { name: "Passport Application Assistance", category: "Government", pricingType: "fixed", price: "500" },
  { name: "Visa Application Assistance", category: "Government", pricingType: "fixed", price: "500" },
  { name: "Company Profile Design", category: "Design", pricingType: "fixed", price: "1500" },
  { name: "Logo Design", category: "Design", pricingType: "fixed", price: "1000" },
  { name: "Graphic Design", category: "Design", pricingType: "fixed", price: "500" },
  { name: "Posters/Flyers/Banners", category: "Design", pricingType: "fixed", price: "500" },
  { name: "Business Cards", category: "Design", pricingType: "fixed", price: "500" },
  { name: "Invitation Cards", category: "Design", pricingType: "fixed", price: "300" },
  { name: "Certificates Design", category: "Design", pricingType: "fixed", price: "300" },
  { name: "Typing & Document Formatting", category: "Documents", pricingType: "per_page", price: "20" },
  { name: "Data Entry", category: "Documents", pricingType: "per_hour", price: "300" },
  { name: "PDF to Word Conversion", category: "Documents", pricingType: "fixed", price: "100" },
  { name: "Document Editing", category: "Documents", pricingType: "fixed", price: "100" },
  { name: "Email Creation & Management", category: "Internet", pricingType: "fixed", price: "100" },
  { name: "Internet Browsing", category: "Internet", pricingType: "per_hour", price: "50" },
  { name: "Online Applications", category: "Internet", pricingType: "fixed", price: "150" },
  { name: "Online Exam Registration", category: "Internet", pricingType: "fixed", price: "200" },
  { name: "Computer Training", category: "Training", pricingType: "per_hour", price: "200" },
  { name: "Software Installation", category: "Technical", pricingType: "fixed", price: "200" },
  { name: "Laptop & Desktop Troubleshooting", category: "Technical", pricingType: "fixed", price: "300" },
  { name: "Phone Flashing & Software Updates", category: "Technical", pricingType: "fixed", price: "500" },
  { name: "Photocopy Notes & Books", category: "Printing", pricingType: "per_page", price: "5" },
  { name: "Plastic ID Cards", category: "Printing", pricingType: "fixed", price: "150" },
  { name: "M-Pesa Services", category: "Financial", pricingType: "fixed", price: "20" },
  { name: "Airtime & Data Purchase", category: "Financial", pricingType: "fixed", price: "0" },
];

async function main() {
  const name = process.env.SEED_SUPERADMIN_NAME ?? "Super Admin";
  const email = process.env.SEED_SUPERADMIN_EMAIL;
  const phone = process.env.SEED_SUPERADMIN_PHONE || undefined;
  const tempPassword = process.env.SEED_SUPERADMIN_PASSWORD;
  if (!email) throw new Error("SEED_SUPERADMIN_EMAIL is not set");
  if (!tempPassword) {
    throw new Error(
      "SEED_SUPERADMIN_PASSWORD is not set -- provide an explicit temporary password, it is not generated for you"
    );
  }

  const passwordHash = await bcrypt.hash(tempPassword, 12);

  await db
    .insert(schema.users)
    .values({
      name,
      email,
      phone,
      role: "superadmin",
      status: "active",
      mustResetPassword: true,
      passwordHash,
    })
    .onConflictDoNothing({ target: schema.users.email });

  await db.insert(schema.services).values(SERVICES).onConflictDoNothing();

  console.log("Seed complete.");
  console.log(`Superadmin: ${email}`);
  console.log(`Temporary password: ${tempPassword}`);
  console.log("You will be required to change this password on first login.");
}

main().then(() => process.exit(0)).catch((err) => {
  console.error(err);
  process.exit(1);
});
