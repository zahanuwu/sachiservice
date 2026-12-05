export function isDiscordId(value: string) {
  return /^\d{17,20}$/.test(value.trim());
}
