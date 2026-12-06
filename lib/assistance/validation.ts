import { textValidator } from "../utils/validation.ts";
import { InputError } from "./records.ts";

export const cleanText = textValidator(InputError);
