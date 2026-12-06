import { resolve } from "node:path";
export function dbLocation() {
  return resolve(/* turbopackIgnore: true */ process.env.CIVITOWN_DB_PATH || ".civitown/assistance.sqlite");
}
