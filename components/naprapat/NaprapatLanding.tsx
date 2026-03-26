"use client";

import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { motion } from "framer-motion";
import type { ComponentType, SVGProps } from "react";
import { useRef, useState } from "react";
import ClinicBackground from "./ClinicBackground";
import {
  BODY_AREAS,
  DURATIONS,
  SYMPTOM_TYPES,
  createEmptyNaprapatIntakeDraft,
  type NaprapatIntakeDraft,
  type NaprapatIntakeErrors,
  type SymptomType,
  validateNaprapatIntake,
} from "@/lib/naprapat-intake";

const stepTitles = ["Kontakt", "Område", "Besvär", "Samtycke"] as const;

const stepFields: Array<Array<keyof NaprapatIntakeDraft>> = [
  ["fullName", "email"],
  ["bodyArea"],
  ["symptomTypes", "duration", "painLevel", "notes"],
  ["consent"],
];

const heroMetrics = [
  { value: "4 steg", label: "Från besvär till nästa steg" },
  { value: "Manuellt", label: "Varje formulär gås igenom av teamet" },
  { value: "På sikt smartare", label: "Förberett för bättre matchning" },
];

const insightCards = [
  {
    icon: ShieldCheck,
    title: "Trygg första kontakt",
    text: "Du lämnar bara det som behövs för att vi ska kunna förstå dina besvär och återkomma.",
  },
  {
    icon: Stethoscope,
    title: "Strukturerad bedömning",
    text: "Område, smärtnivå, varaktighet och typ av besvär samlas in i ett format som går att arbeta vidare med.",
  },
  {
    icon: Sparkles,
    title: "Byggt för framtida matchning",
    text: "I dag görs bedömningen manuellt. Nästa steg är att använda samma struktur för att hitta rätt naprapat snabbare.",
  },
];

const processSteps = [
  "Du beskriver dina besvär i ett kort, stegvis formulär.",
  "MOVR går igenom svaret manuellt och ser vilket område som är mest relevant.",
  "Du får återkoppling via e-post eller telefon med nästa rekommenderade steg.",
];

function cn(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function glassPanelClass(extra?: string) {
  return cn(
    "rounded-[30px] border border-white/70 bg-white/70 shadow-[0_30px_90px_rgba(56,80,61,0.10)] backdrop-blur-2xl",
    extra
  );
}

type CardProps = {
  title: string;
  text: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

function InsightCard({ title, text, icon: Icon }: CardProps) {
  return (
    <div className={glassPanelClass("p-6")}>
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-5 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-7 text-slate-600">{text}</p>
    </div>
  );
}

function errorClass(hasError: boolean) {
  return hasError
    ? "border-rose-300 bg-rose-50/80 text-slate-900"
    : "border-emerald-100/80 bg-white/75 text-slate-900";
}

export default function NaprapatLanding() {
  const intakeRef = useRef<HTMLElement | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [formData, setFormData] = useState(() =>
    createEmptyNaprapatIntakeDraft()
  );
  const [errors, setErrors] = useState<NaprapatIntakeErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function scrollToIntake() {
    intakeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function updateField<K extends keyof NaprapatIntakeDraft>(
    key: K,
    value: NaprapatIntakeDraft[K]
  ) {
    setFormData((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setSubmitError(null);
  }

  function toggleSymptomType(symptom: SymptomType) {
    setFormData((current) => {
      const nextSymptoms = current.symptomTypes.includes(symptom)
        ? current.symptomTypes.filter((entry) => entry !== symptom)
        : [...current.symptomTypes, symptom];

      return { ...current, symptomTypes: nextSymptoms };
    });
    setErrors((current) => ({ ...current, symptomTypes: undefined }));
    setSubmitError(null);
  }

  function getStepErrors(index: number) {
    const validation = validateNaprapatIntake(formData);
    const nextErrors: NaprapatIntakeErrors = {};

    for (const field of stepFields[index]) {
      if (validation[field]) {
        nextErrors[field] = validation[field];
      }
    }

    return nextErrors;
  }

  function goToNextStep() {
    const nextErrors = getStepErrors(stepIndex);
    if (Object.keys(nextErrors).length > 0) {
      setErrors((current) => ({ ...current, ...nextErrors }));
      return;
    }

    setStepIndex((current) => Math.min(current + 1, stepTitles.length - 1));
  }

  function goToPreviousStep() {
    setStepIndex((current) => Math.max(current - 1, 0));
  }

  async function submitForm() {
    const validation = validateNaprapatIntake(formData);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const body = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (body?.fieldErrors) {
          setErrors((current) => ({ ...current, ...body.fieldErrors }));
        }
        throw new Error(
          body?.error || "Kunde inte skicka formuläret just nu."
        );
      }

      setSubmitted(true);
      setStepIndex(0);
      setFormData(createEmptyNaprapatIntakeDraft());
      setErrors({});
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Något gick fel vid inskickning."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden text-slate-900">
      <ClinicBackground />

      <div className="relative z-10">
        <header className="mx-auto max-w-7xl px-5 pt-6 sm:px-6">
          <div className="flex items-center justify-between gap-4 rounded-full border border-white/70 bg-white/[0.72] px-4 py-3 shadow-[0_18px_60px_rgba(56,80,61,0.08)] backdrop-blur-xl sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-base font-semibold text-white">
                M
              </div>
              <div>
                <div className="text-sm uppercase tracking-[0.24em] text-emerald-700/80">
                  MOVR
                </div>
                <div className="text-base font-semibold text-slate-900">
                  Naprapat
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={scrollToIntake}
              className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              Beskriv dina besvär
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-5 pb-16 pt-12 sm:px-6 md:pb-24">
          <section className="grid gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
            <div>
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: "easeOut" }}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/75 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800/80 shadow-[0_12px_40px_rgba(34,197,94,0.08)]"
              >
                <Sparkles className="h-4 w-4" />
                Lugn, strukturerad första kontakt
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: "easeOut", delay: 0.05 }}
                className="mt-6 max-w-4xl font-display text-[3.25rem] leading-[0.92] tracking-tight text-slate-950 sm:text-[4rem] lg:text-[5.2rem]"
              >
                Beskriv dina besvär.
                <span className="block text-emerald-700">
                  Få rätt nästa steg för din kropp.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: "easeOut", delay: 0.12 }}
                className="mt-6 max-w-2xl text-lg leading-8 text-slate-600"
              >
                Skicka in dina besvär i ett lugnt, strukturerat formulär. I dag
                går MOVR igenom varje svar manuellt och återkommer med nästa
                steg. På sikt ska samma struktur hjälpa oss att hitta rätt
                naprapat för rätt område snabbare.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: "easeOut", delay: 0.18 }}
                className="mt-8 flex flex-col gap-3 sm:flex-row"
              >
                <button
                  type="button"
                  onClick={scrollToIntake}
                  className="inline-flex h-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 px-6 text-base font-semibold text-white shadow-[0_20px_50px_rgba(21,128,61,0.22)] transition hover:from-emerald-700 hover:to-emerald-800"
                >
                  Beskriv dina besvär
                  <ArrowRight className="ml-2 h-4 w-4" />
                </button>
                <a
                  href="#process"
                  className="inline-flex h-12 items-center justify-center rounded-2xl border border-emerald-200 bg-white/75 px-6 text-base font-semibold text-slate-800 transition hover:border-emerald-300 hover:bg-white"
                >
                  Så fungerar det
                </a>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: "easeOut", delay: 0.26 }}
                className="mt-10 grid gap-3 sm:grid-cols-3"
              >
                {heroMetrics.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-[26px] border border-white/70 bg-white/[0.72] px-5 py-4 shadow-[0_20px_50px_rgba(56,80,61,0.08)] backdrop-blur-xl"
                  >
                    <div className="text-lg font-semibold text-slate-900">
                      {item.value}
                    </div>
                    <div className="mt-1 text-sm leading-6 text-slate-600">
                      {item.label}
                    </div>
                  </div>
                ))}
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: "easeOut", delay: 0.1 }}
              className={glassPanelClass("relative overflow-hidden p-7 sm:p-8")}
            >
              <div className="absolute inset-x-6 top-0 h-32 rounded-b-[40px] bg-[radial-gradient(circle_at_top,rgba(74,222,128,0.24),transparent_75%)]" />
              <div className="relative">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">
                  Manuell triage i dag
                </div>
                <h2 className="mt-5 max-w-md font-display text-4xl leading-tight text-slate-950">
                  En exklusiv första kontakt, utan att göra processen tung.
                </h2>
                <p className="mt-4 max-w-lg text-base leading-7 text-slate-600">
                  Vi samlar in precis det som behövs för att förstå ditt
                  besvärsområde, hur länge du haft det och hur det känns just nu.
                </p>

                <div className="mt-7 space-y-4">
                  {processSteps.map((step, index) => (
                    <div
                      key={step}
                      className="flex gap-4 rounded-[24px] border border-emerald-100 bg-white/70 px-4 py-4"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                        {index + 1}
                      </div>
                      <p className="text-sm leading-7 text-slate-600">{step}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-7 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[24px] border border-emerald-100 bg-emerald-50/80 p-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-700">
                      Kontakt
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-sm text-slate-700">
                      <Mail className="h-4 w-4 text-emerald-700" />
                      samed@movrlabs.io
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-sm text-slate-700">
                      <Mail className="h-4 w-4 text-emerald-700" />
                      tomas@movrlabs.io
                    </div>
                  </div>

                  <div className="rounded-[24px] border border-emerald-100 bg-white/[0.78] p-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-700">
                      Framtidsbild
                    </div>
                    <p className="mt-2 text-sm leading-7 text-slate-600">
                      Samma fält ska senare användas för att matcha rätt
                      naprapat mot rätt område och typ av besvär.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          <section
            id="process"
            className="mt-16 grid gap-5 md:mt-20 md:grid-cols-3"
          >
            {insightCards.map((card, index) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.55, ease: "easeOut", delay: index * 0.07 }}
              >
                <InsightCard {...card} />
              </motion.div>
            ))}
          </section>

          <section
            ref={intakeRef}
            id="intake-form"
            className="mt-16 grid gap-8 md:mt-20 lg:grid-cols-[0.82fr_1.18fr] lg:items-start"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              className="space-y-5 lg:sticky lg:top-8"
            >
              <div className={glassPanelClass("p-7")}>
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
                  Formulär
                </div>
                <h2 className="mt-5 font-display text-4xl leading-tight text-slate-950">
                  Berätta vad som gör ont just nu.
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-600">
                  Formuläret är uppdelat i fyra steg så att du kan fylla i lugnt
                  och tydligt utan att tappa överblicken.
                </p>
              </div>

              <div className={glassPanelClass("p-6")}>
                <div className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">
                  Det här frågar vi om
                </div>
                <ul className="mt-4 space-y-3 text-sm leading-7 text-slate-600">
                  <li>Kontaktuppgifter för återkoppling.</li>
                  <li>Vilket område som påverkas mest.</li>
                  <li>Typ av besvär, smärtnivå och hur länge det pågått.</li>
                  <li>Ditt samtycke till intern hantering via mejl.</li>
                </ul>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: "easeOut", delay: 0.06 }}
              className={glassPanelClass("p-6 sm:p-8")}
            >
              {submitted ? (
                <div className="rounded-[28px] border border-emerald-100 bg-emerald-50/80 p-6 sm:p-8">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h3 className="mt-5 font-display text-4xl leading-tight text-slate-950">
                    Tack. Vi har tagit emot dina besvär.
                  </h3>
                  <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
                    Teamet går igenom formuläret manuellt och återkommer till
                    dig via e-post eller telefon. I den här versionen skickas
                    allt direkt till samed@movrlabs.io och tomas@movrlabs.io.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setFormData(createEmptyNaprapatIntakeDraft());
                      setErrors({});
                      setSubmitError(null);
                      setStepIndex(0);
                    }}
                    className="mt-8 inline-flex h-12 items-center justify-center rounded-2xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                  >
                    Skicka en ny förfrågan
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {stepTitles.map((title, index) => {
                      const isActive = index === stepIndex;
                      const isComplete = index < stepIndex;

                      return (
                        <div
                          key={title}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em]",
                            isActive &&
                              "bg-emerald-600 text-white shadow-[0_14px_30px_rgba(21,128,61,0.24)]",
                            !isActive &&
                              isComplete &&
                              "bg-emerald-100 text-emerald-800",
                            !isActive &&
                              !isComplete &&
                              "bg-slate-100 text-slate-500"
                          )}
                        >
                          <span>{index + 1}</span>
                          <span>{title}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-5 h-2 rounded-full bg-emerald-100">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700 transition-all duration-300"
                      style={{
                        width: `${((stepIndex + 1) / stepTitles.length) * 100}%`,
                      }}
                    />
                  </div>

                  <div className="mt-8">
                    {stepIndex === 0 && (
                      <div className="space-y-5">
                        <div>
                          <label
                            htmlFor="fullName"
                            className="text-sm font-semibold text-slate-800"
                          >
                            Fullständigt namn
                          </label>
                          <input
                            id="fullName"
                            type="text"
                            value={formData.fullName}
                            onChange={(event) =>
                              updateField("fullName", event.target.value)
                            }
                            placeholder="Ditt namn"
                            className={cn(
                              "mt-2 h-12 w-full rounded-2xl border px-4 outline-none transition focus:border-emerald-400",
                              errorClass(Boolean(errors.fullName))
                            )}
                          />
                          {errors.fullName && (
                            <p className="mt-2 text-sm text-rose-500">
                              {errors.fullName}
                            </p>
                          )}
                        </div>

                        <div className="grid gap-5 md:grid-cols-2">
                          <div>
                            <label
                              htmlFor="email"
                              className="text-sm font-semibold text-slate-800"
                            >
                              E-post
                            </label>
                            <input
                              id="email"
                              type="email"
                              value={formData.email}
                              onChange={(event) =>
                                updateField("email", event.target.value)
                              }
                              placeholder="namn@email.se"
                              className={cn(
                                "mt-2 h-12 w-full rounded-2xl border px-4 outline-none transition focus:border-emerald-400",
                                errorClass(Boolean(errors.email))
                              )}
                            />
                            {errors.email && (
                              <p className="mt-2 text-sm text-rose-500">
                                {errors.email}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="phone"
                              className="text-sm font-semibold text-slate-800"
                            >
                              Telefon (valfritt)
                            </label>
                            <input
                              id="phone"
                              type="tel"
                              value={formData.phone}
                              onChange={(event) =>
                                updateField("phone", event.target.value)
                              }
                              placeholder="+46..."
                              className="mt-2 h-12 w-full rounded-2xl border border-emerald-100/80 bg-white/75 px-4 text-slate-900 outline-none transition focus:border-emerald-400"
                            />
                          </div>
                        </div>

                        <div className="rounded-[24px] border border-emerald-100 bg-emerald-50/70 p-4 text-sm leading-7 text-slate-600">
                          Vi använder dina kontaktuppgifter enbart för att kunna
                          återkomma om dina besvär och nästa steg.
                        </div>
                      </div>
                    )}

                    {stepIndex === 1 && (
                      <div>
                        <div className="max-w-2xl text-sm leading-7 text-slate-600">
                          Välj det område som känns mest relevant just nu. Om du
                          har flera besvär, utgå från det som påverkar dig mest.
                        </div>
                        <div className="mt-5 grid gap-3 sm:grid-cols-2">
                          {BODY_AREAS.map((area) => {
                            const selected = formData.bodyArea === area;

                            return (
                              <label
                                key={area}
                                className={cn(
                                  "cursor-pointer rounded-[24px] border p-4 transition",
                                  selected
                                    ? "border-emerald-500 bg-emerald-50 shadow-[0_18px_40px_rgba(34,197,94,0.12)]"
                                    : "border-emerald-100/80 bg-white/75 hover:border-emerald-300"
                                )}
                              >
                                <input
                                  type="radio"
                                  name="bodyArea"
                                  checked={selected}
                                  onChange={() => updateField("bodyArea", area)}
                                  className="sr-only"
                                />
                                <div className="text-sm font-semibold text-slate-900">
                                  {area}
                                </div>
                                <div className="mt-1 text-sm leading-6 text-slate-600">
                                  Primärt område för den här förfrågan.
                                </div>
                              </label>
                            );
                          })}
                        </div>
                        {errors.bodyArea && (
                          <p className="mt-3 text-sm text-rose-500">
                            {errors.bodyArea}
                          </p>
                        )}
                      </div>
                    )}

                    {stepIndex === 2 && (
                      <div className="space-y-7">
                        <div>
                          <div className="text-sm font-semibold text-slate-800">
                            Typ av besvär
                          </div>
                          <div className="mt-3 flex flex-wrap gap-3">
                            {SYMPTOM_TYPES.map((symptom) => {
                              const selected =
                                formData.symptomTypes.includes(symptom);

                              return (
                                <label
                                  key={symptom}
                                  className={cn(
                                    "cursor-pointer rounded-full border px-4 py-3 text-sm font-medium transition",
                                    selected
                                      ? "border-emerald-500 bg-emerald-600 text-white shadow-[0_16px_36px_rgba(21,128,61,0.22)]"
                                      : "border-emerald-100/80 bg-white/75 text-slate-700 hover:border-emerald-300"
                                  )}
                                >
                                  <input
                                    type="checkbox"
                                    checked={selected}
                                    onChange={() => toggleSymptomType(symptom)}
                                    className="sr-only"
                                  />
                                  {symptom}
                                </label>
                              );
                            })}
                          </div>
                          {errors.symptomTypes && (
                            <p className="mt-3 text-sm text-rose-500">
                              {errors.symptomTypes}
                            </p>
                          )}
                        </div>

                        <div>
                          <div className="text-sm font-semibold text-slate-800">
                            Hur länge har det pågått?
                          </div>
                          <div className="mt-3 flex flex-wrap gap-3">
                            {DURATIONS.map((duration) => {
                              const selected = formData.duration === duration;

                              return (
                                <label
                                  key={duration}
                                  className={cn(
                                    "cursor-pointer rounded-full border px-4 py-3 text-sm font-medium transition",
                                    selected
                                      ? "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-[0_16px_36px_rgba(21,128,61,0.12)]"
                                      : "border-emerald-100/80 bg-white/75 text-slate-700 hover:border-emerald-300"
                                  )}
                                >
                                  <input
                                    type="radio"
                                    name="duration"
                                    checked={selected}
                                    onChange={() =>
                                      updateField("duration", duration)
                                    }
                                    className="sr-only"
                                  />
                                  {duration}
                                </label>
                              );
                            })}
                          </div>
                          {errors.duration && (
                            <p className="mt-3 text-sm text-rose-500">
                              {errors.duration}
                            </p>
                          )}
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-4">
                            <div className="text-sm font-semibold text-slate-800">
                              Smärtnivå
                            </div>
                            <div className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
                              {formData.painLevel ?? "-"} / 10
                            </div>
                          </div>
                          <div className="mt-3 grid grid-cols-5 gap-3 sm:grid-cols-10">
                            {Array.from({ length: 10 }, (_, index) => index + 1).map(
                              (level) => {
                                const selected = formData.painLevel === level;

                                return (
                                  <button
                                    key={level}
                                    type="button"
                                    onClick={() =>
                                      updateField("painLevel", level)
                                    }
                                    className={cn(
                                      "h-11 rounded-2xl border text-sm font-semibold transition",
                                      selected
                                        ? "border-emerald-500 bg-emerald-600 text-white shadow-[0_16px_36px_rgba(21,128,61,0.22)]"
                                        : "border-emerald-100/80 bg-white/75 text-slate-700 hover:border-emerald-300"
                                    )}
                                  >
                                    {level}
                                  </button>
                                );
                              }
                            )}
                          </div>
                          {errors.painLevel && (
                            <p className="mt-3 text-sm text-rose-500">
                              {errors.painLevel}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="notes"
                            className="text-sm font-semibold text-slate-800"
                          >
                            Beskriv dina besvär kort
                          </label>
                          <textarea
                            id="notes"
                            value={formData.notes}
                            onChange={(event) =>
                              updateField("notes", event.target.value)
                            }
                            placeholder="Exempel: Ont i ländryggen efter styrketräning, tydligast på morgonen och när jag böjer mig framåt."
                            rows={6}
                            className={cn(
                              "mt-2 w-full rounded-[24px] border px-4 py-4 outline-none transition focus:border-emerald-400",
                              errorClass(Boolean(errors.notes))
                            )}
                          />
                          {errors.notes && (
                            <p className="mt-3 text-sm text-rose-500">
                              {errors.notes}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {stepIndex === 3 && (
                      <div className="space-y-6">
                        <div className="rounded-[28px] border border-emerald-100 bg-emerald-50/70 p-5">
                          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-700">
                            Sammanfattning
                          </div>
                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-[20px] bg-white/80 p-4">
                              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                                Kontakt
                              </div>
                              <div className="mt-2 text-sm font-semibold text-slate-900">
                                {formData.fullName || "-"}
                              </div>
                              <div className="mt-1 text-sm text-slate-600">
                                {formData.email || "-"}
                              </div>
                              <div className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                                <Phone className="h-4 w-4 text-emerald-700" />
                                {formData.phone || "Telefon ej angiven"}
                              </div>
                            </div>

                            <div className="rounded-[20px] bg-white/80 p-4">
                              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                                Besvär
                              </div>
                              <div className="mt-2 text-sm font-semibold text-slate-900">
                                {formData.bodyArea || "-"}
                              </div>
                              <div className="mt-1 text-sm text-slate-600">
                                {formData.symptomTypes.join(", ") || "-"}
                              </div>
                              <div className="mt-1 text-sm text-slate-600">
                                {formData.duration || "-"} • smärtnivå{" "}
                                {formData.painLevel ?? "-"} / 10
                              </div>
                            </div>
                          </div>
                        </div>

                        <label className="flex gap-4 rounded-[28px] border border-emerald-100 bg-white/[0.78] p-5">
                          <input
                            type="checkbox"
                            checked={formData.consent}
                            onChange={(event) =>
                              updateField("consent", event.target.checked)
                            }
                            className="mt-1 h-5 w-5 rounded border-emerald-300 text-emerald-600"
                          />
                          <span className="text-sm leading-7 text-slate-600">
                            Jag samtycker till att uppgifterna i formuläret
                            skickas internt via mejl till MOVR för manuell
                            genomgång och kontakt om nästa steg.
                          </span>
                        </label>
                        {errors.consent && (
                          <p className="text-sm text-rose-500">
                            {errors.consent}
                          </p>
                        )}

                        <div className="rounded-[24px] border border-emerald-100 bg-emerald-50/70 p-4 text-sm leading-7 text-slate-600">
                          Vi samlar inte in personnummer eller andra onödiga
                          uppgifter i den här versionen.
                        </div>
                      </div>
                    )}
                  </div>

                  {submitError && (
                    <div className="mt-6 rounded-[22px] border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                      {submitError}
                    </div>
                  )}

                  <div className="mt-8 flex flex-col gap-3 border-t border-emerald-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm text-slate-500">
                      Steg {stepIndex + 1} av {stepTitles.length}
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      {stepIndex > 0 && (
                        <button
                          type="button"
                          onClick={goToPreviousStep}
                          className="inline-flex h-12 items-center justify-center rounded-2xl border border-emerald-200 bg-white/80 px-5 text-sm font-semibold text-slate-800 transition hover:border-emerald-300"
                        >
                          <ChevronLeft className="mr-2 h-4 w-4" />
                          Tillbaka
                        </button>
                      )}

                      {stepIndex < stepTitles.length - 1 ? (
                        <button
                          type="button"
                          onClick={goToNextStep}
                          className="inline-flex h-12 items-center justify-center rounded-2xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                        >
                          Nästa steg
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void submitForm()}
                          disabled={submitting}
                          className="inline-flex h-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 px-5 text-sm font-semibold text-white transition hover:from-emerald-700 hover:to-emerald-800 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                          {submitting ? "Skickar..." : "Skicka formuläret"}
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </section>

          <footer className="mt-16 border-t border-emerald-100/80 pt-6 text-center text-sm text-slate-500">
            © 2026 MOVR Naprapat. Strukturerad intake i dag, smartare matchning
            på sikt.
          </footer>
        </main>
      </div>
    </div>
  );
}
