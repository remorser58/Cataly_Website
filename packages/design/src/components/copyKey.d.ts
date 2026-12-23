/** A command as it is shown, in a <code> that breaks only at a space or after a slash. */
export function commandHtml(command: string): string;
/** The key that takes a command along; `name` says what the command is to a reader who hears the key. */
export function copyKey(command: string, name: string, lang?: "en" | "ko"): string;
