"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { services } from "@/data/catalog";
import { currentAccount, returnPath } from "./session";
import { createRequest, InputError, updateRequest } from "./store";

export type FormState = { message?: string; values?: Record<string, string> };
function value(form: FormData, field: string) {
  const entry = form.get(field);
  return typeof entry === "string" ? entry : "";
}
function formError(error: unknown, form: FormData, fields: string[]): FormState {
  if (!(error instanceof InputError)) throw error;
  return { message: error.message, values: Object.fromEntries(fields.map((key) => [key, value(form, key).slice(0, 3000)])) };
}

export async function newRequestAction(_previous: FormState, form: FormData): Promise<FormState> {
  const account = await currentAccount();
  if (!account) redirect("/masuk?kembali=%2Fpendampingan");
  let id: string;
  try {
    const service = value(form, "service");
    if (!services.some((item) => item.id === service)) throw new InputError("Pilih salah satu layanan yang tersedia.");
    id = createRequest(account, service, form.get("subject"), form.get("body"), form.get("key"));
  } catch (error) {
    return formError(error, form, ["service", "subject", "body"]);
  }
  revalidatePath("/pendampingan");
  redirect("/pendampingan/" + id + "?dikirim=1");
}

export async function replyAction(_previous: FormState, form: FormData): Promise<FormState> {
  const account = await currentAccount();
  const id = value(form, "id");
  if (!account) redirect("/masuk?kembali=" + encodeURIComponent(returnPath("/pendampingan/" + id)));
  try {
    updateRequest(account, id, value(form, "tindakan"), form.get("body"), value(form, "status"), form.get("key"));
  } catch (error) {
    return formError(error, form, ["tindakan", "body"]);
  }
  revalidatePath("/pendampingan");
  redirect("/pendampingan/" + id);
}
