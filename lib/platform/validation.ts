import { textValidator } from "../utils/validation.ts";
import { PlatformInputError } from "./records.ts";

export const cleanText = textValidator(PlatformInputError);
