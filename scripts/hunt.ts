#!/usr/bin/env npx tsx
/**
 * CLI hunt cycle — blocked while HUNTING_ENABLED is not true.
 */
import { isHuntingEnabled, isSupabaseConfigured } from "../src/lib/supabase/admin";

async function main() {
  if (!isSupabaseConfigured()) {
    console.error("Supabase no configurado. Define NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.");
    process.exit(1);
  }
  if (!isHuntingEnabled()) {
    console.log(
      JSON.stringify(
        {
          disabled: true,
          reason: "hunting_disabled",
          message: "HUNTING_ENABLED no es true. No se buscan empleos.",
        },
        null,
        2,
      ),
    );
    return;
  }
  console.error("Hunting runtime aún no re-cableado a Supabase en esta iteración.");
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
