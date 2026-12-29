/** Account rules shared by the Settings forms and the server actions. */

export const NAME_MAX_LENGTH = 50;

/** What the learner must type to confirm deleting their account. */
export const DELETE_CONFIRMATION = "DELETE";

/** Trim a display name and check it. Exactly one of the results is set. */
export function parseName(
  input: string,
): { name: string; error?: never } | { name?: never; error: string } {
  const name = input.normalize("NFC").replace(/\s+/g, " ").trim();
  // Needs a visible character: zero-width characters alone look empty.
  if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(name)) {
    return { error: "Enter your name." };
  }
  if ([...name].length > NAME_MAX_LENGTH) {
    return { error: `Use ${NAME_MAX_LENGTH} characters or fewer.` };
  }
  if (/\p{Cc}/u.test(name)) {
    return { error: "Your name contains characters that can't be used." };
  }
  return { name };
}
