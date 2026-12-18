import { provisionStaff } from "../lib/assistance/store.ts";

try {
  await provisionStaff(process.env.CIVITOWN_STAFF_USERNAME, process.env.CIVITOWN_STAFF_PASSWORD, process.env.CIVITOWN_STAFF_NAME || "Petugas BALESEMA");
  console.log("Akun petugas siap digunakan.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Gagal menyiapkan petugas.");
  process.exitCode = 1;
}
