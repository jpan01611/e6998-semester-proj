export const NEW_STYLE_MIN_STUDY_ID = 7;

export function parseStudyId(value: string | undefined, minimum = 1): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;

  const id = Number(value);
  return Number.isSafeInteger(id) && id >= minimum ? id : null;
}
