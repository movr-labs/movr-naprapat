export const BODY_AREAS = [
  "Nacke",
  "Axel/skuldra",
  "Bröstrygg",
  "Ländrygg",
  "Höft/säte",
  "Knä",
  "Fot/ankel",
  "Arm/armbåge/handled",
  "Huvud/käke",
  "Annat",
] as const;

export const SYMPTOM_TYPES = [
  "Smärta",
  "Stelhet",
  "Domningar/strålning",
  "Huvudvärk",
  "Idrottsskada",
  "Överbelastning",
  "Annat",
] as const;

export const DURATIONS = ["0-2 veckor", "2-6 veckor", "6+ veckor"] as const;

export type BodyArea = (typeof BODY_AREAS)[number];
export type SymptomType = (typeof SYMPTOM_TYPES)[number];
export type DurationOption = (typeof DURATIONS)[number];

export type NaprapatIntakePayload = {
  fullName: string;
  email: string;
  phone: string;
  bodyAreas: BodyArea[];
  symptomTypes: SymptomType[];
  duration: DurationOption;
  painLevel: number;
  notes: string;
  consent: true;
  source: string;
};

export type NaprapatIntakeDraft = {
  fullName: string;
  email: string;
  phone: string;
  bodyAreas: BodyArea[];
  symptomTypes: SymptomType[];
  duration: DurationOption | "";
  painLevel: number | null;
  notes: string;
  consent: boolean;
  source: string;
};

export type NaprapatIntakeErrors = Partial<
  Record<keyof NaprapatIntakeDraft, string>
>;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function createEmptyNaprapatIntakeDraft(
  source = "movr-naprapat-landing-v1"
): NaprapatIntakeDraft {
  return {
    fullName: "",
    email: "",
    phone: "",
    bodyAreas: [],
    symptomTypes: [],
    duration: "",
    painLevel: null,
    notes: "",
    consent: false,
    source,
  };
}

function normalizeString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeSymptomTypes(value: unknown): SymptomType[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeString(entry))
    .filter((entry): entry is SymptomType =>
      SYMPTOM_TYPES.includes(entry as SymptomType)
    );
}

function normalizeBodyAreas(value: unknown): BodyArea[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((entry) => normalizeString(entry))
    .filter(
      (entry, index, array): entry is BodyArea =>
        BODY_AREAS.includes(entry as BodyArea) && array.indexOf(entry) === index
    );
}

export function sanitizeNaprapatIntake(input: unknown): NaprapatIntakeDraft {
  if (!input || typeof input !== "object") {
    return createEmptyNaprapatIntakeDraft();
  }

  const value = input as Record<string, unknown>;
  const duration = normalizeString(value.duration);
  const parsedPainLevel =
    typeof value.painLevel === "number"
      ? value.painLevel
      : Number(normalizeString(value.painLevel));
  const normalizedSource =
    normalizeString(value.source) || "movr-naprapat-landing-v1";
  const legacyBodyArea = normalizeString(value.bodyArea);
  const bodyAreas = normalizeBodyAreas(value.bodyAreas);

  return {
    fullName: normalizeString(value.fullName),
    email: normalizeString(value.email).toLowerCase(),
    phone: normalizeString(value.phone),
    bodyAreas:
      bodyAreas.length > 0
        ? bodyAreas
        : BODY_AREAS.includes(legacyBodyArea as BodyArea)
          ? [legacyBodyArea as BodyArea]
          : [],
    symptomTypes: normalizeSymptomTypes(value.symptomTypes),
    duration: DURATIONS.includes(duration as DurationOption)
      ? (duration as DurationOption)
      : "",
    painLevel: Number.isFinite(parsedPainLevel) ? parsedPainLevel : null,
    notes: normalizeString(value.notes),
    consent: value.consent === true,
    source: normalizedSource,
  };
}

export function validateNaprapatIntake(
  draft: Partial<NaprapatIntakeDraft>
): NaprapatIntakeErrors {
  const errors: NaprapatIntakeErrors = {};

  if (!normalizeString(draft.fullName)) {
    errors.fullName = "Ange ditt namn.";
  }

  const email = normalizeString(draft.email).toLowerCase();
  if (!email) {
    errors.email = "Ange din e-postadress.";
  } else if (!emailRegex.test(email)) {
    errors.email = "Ange en giltig e-postadress.";
  }

  if (!Array.isArray(draft.bodyAreas) || draft.bodyAreas.length === 0) {
    errors.bodyAreas = "Välj minst ett område.";
  }

  if (!Array.isArray(draft.symptomTypes) || draft.symptomTypes.length === 0) {
    errors.symptomTypes = "Välj minst en typ av besvär.";
  }

  const duration = normalizeString(draft.duration);
  if (!DURATIONS.includes(duration as DurationOption)) {
    errors.duration = "Välj hur länge du har haft besvären.";
  }

  if (
    !Number.isInteger(draft.painLevel) ||
    Number(draft.painLevel) < 1 ||
    Number(draft.painLevel) > 10
  ) {
    errors.painLevel = "Ange smärtnivå mellan 1 och 10.";
  }

  if (!normalizeString(draft.notes)) {
    errors.notes = "Beskriv kort dina besvär.";
  }

  if (normalizeString(draft.notes).length > 2000) {
    errors.notes = "Beskrivningen får vara högst 2000 tecken.";
  }

  if (draft.consent !== true) {
    errors.consent = "Du måste samtycka innan du skickar.";
  }

  if (!normalizeString(draft.source)) {
    errors.source = "Source saknas.";
  }

  return errors;
}

export function parseNaprapatIntake(
  input: unknown
): { data: NaprapatIntakePayload | null; errors: NaprapatIntakeErrors } {
  const sanitized = sanitizeNaprapatIntake(input);
  const errors = validateNaprapatIntake(sanitized);

  if (Object.keys(errors).length > 0) {
    return { data: null, errors };
  }

  return {
    data: {
      fullName: sanitized.fullName,
      email: sanitized.email,
      phone: sanitized.phone,
      bodyAreas: sanitized.bodyAreas,
      symptomTypes: sanitized.symptomTypes,
      duration: sanitized.duration as DurationOption,
      painLevel: sanitized.painLevel as number,
      notes: sanitized.notes,
      consent: true,
      source: sanitized.source,
    },
    errors: {},
  };
}
