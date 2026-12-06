export function textValidator(InputError: new (message: string) => Error) {
  return function cleanText(value: unknown, min: number, max: number, message: string) {
    if (typeof value !== "string") throw new InputError(message);
    const text = value.trim();
    if (text.length < min || text.length > max) throw new InputError(message);
    return text;
  };
}
