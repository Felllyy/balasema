"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { authenticate, InputError, registerAccount } from "@/lib/assistance/store";
import { isInstitutionId } from "@/lib/platform/institutions";
import {
  authenticateInstitutionAdmin,
  authenticateSuperAdmin,
  ensureLocalPlatformSeed,
  findDemoAdmin,
  findDemoCitizen,
  PlatformAccessError,
  PlatformInputError,
} from "@/lib/platform/store";
import {
  clearAllAuthCookies,
  openCitizenSession,
  openInstitutionAdminSession,
  openSuperAdminSession,
  safeReturnPath,
} from "./session";

export interface AuthActionState {
  message?: string;
  values?: Record<string, string>;
}

function str(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

export async function centralCitizenAuthAction(
  _previous: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  await ensureLocalPlatformSeed();
  const mode = str(form, "mode") === "daftar" ? "daftar" : "masuk";
  let destination = "/";
  try {
    const account =
      mode === "daftar"
        ? await registerAccount(form.get("name"), form.get("username"), form.get("password"))
        : await authenticate(form.get("username"), form.get("password"));
    await openCitizenSession(account.id);
    const requested = safeReturnPath(form.get("kembali"), "/");
    // Petugas bekerja di ruang pendampingan; halaman warga tidak berguna sebagai tujuan masuk mereka.
    destination =
      account.role === "petugas" && !requested.startsWith("/pendampingan") ? "/pendampingan" : requested;
  } catch (error) {
    if (error instanceof InputError) {
      return {
        message: error.message,
        values: {
          name: str(form, "name").slice(0, 80),
          username: str(form, "username").slice(0, 50),
        },
      };
    }
    throw error;
  }
  revalidatePath("/", "layout");
  redirect(destination);
}

export async function centralAdminAuthAction(
  _previous: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  await ensureLocalPlatformSeed();
  const institutionId = str(form, "institutionId");
  if (!isInstitutionId(institutionId)) {
    return { message: "Pilih salah satu instansi pemerintah CIVITOWN yang valid." };
  }

  let verifiedInstitution = institutionId;
  try {
    // Strictly verifies username + password + registered institutionId against SQLite.
    // Selecting an institution on the client NEVER grants access without matching DB credentials.
    const admin = await authenticateInstitutionAdmin(
      institutionId,
      form.get("username"),
      form.get("password"),
    );
    verifiedInstitution = admin.institutionId;
    await openInstitutionAdminSession(admin);
  } catch (error) {
    if (error instanceof PlatformInputError || error instanceof PlatformAccessError) {
      return {
        message: error.message,
        values: {
          institutionId,
          username: str(form, "username").slice(0, 50),
        },
      };
    }
    throw error;
  }

  revalidatePath("/", "layout");
  redirect(`/admin/${verifiedInstitution}`);
}

/**
 * Dipakai halaman /system-access. Keamanan tidak bergantung pada URL itu: action ini memverifikasi
 * kredensial tabel super_admins di server, membatasi percobaan, dan mencatat login ke audit.
 */
export async function centralSuperAdminAuthAction(
  _previous: AuthActionState,
  form: FormData,
): Promise<AuthActionState> {
  await ensureLocalPlatformSeed();
  try {
    const superAdmin = await authenticateSuperAdmin(form.get("username"), form.get("password"));
    await openSuperAdminSession(superAdmin);
  } catch (error) {
    if (error instanceof PlatformInputError || error instanceof PlatformAccessError) {
      return {
        message: error.message,
        values: {
          username: str(form, "username").slice(0, 50),
        },
      };
    }
    throw error;
  }

  revalidatePath("/", "layout");
  redirect("/admin/super");
}

/**
 * Membuka akun contoh tanpa kata sandi. Hanya berfungsi dalam mode demo, yang diperiksa di server
 * lewat findDemo*; di luar mode itu akun contoh tidak pernah ditemukan.
 */
export async function demoLoginAction(form: FormData) {
  await ensureLocalPlatformSeed();
  const role = str(form, "role");
  const institutionId = str(form, "institutionId");
  let destination: string | undefined;

  if (role === "warga" || role === "petugas") {
    const account = findDemoCitizen(role);
    if (account) {
      await openCitizenSession(account.id);
      destination = role === "petugas" ? "/pendampingan" : safeReturnPath(form.get("kembali"), "/");
    }
  } else if (role === "admin" && isInstitutionId(institutionId)) {
    const admin = findDemoAdmin(institutionId);
    if (admin) {
      await openInstitutionAdminSession(admin);
      destination = `/admin/${institutionId}`;
    }
  }
  // Tidak ada jalur demo tanpa kata sandi untuk Super Admin: akses istimewa selalu lewat
  // centralSuperAdminAuthAction (kredensial + batas percobaan + catatan audit).

  if (!destination) redirect("/masuk");
  revalidatePath("/", "layout");
  redirect(destination);
}

export async function unifiedLogoutAction() {
  await clearAllAuthCookies();
  revalidatePath("/", "layout");
  redirect("/masuk");
}
