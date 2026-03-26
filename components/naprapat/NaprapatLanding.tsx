"use client";

import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Phone,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import ClinicBackground from "./ClinicBackground";
import {
  BODY_AREAS,
  DURATIONS,
  SYMPTOM_TYPES,
  createEmptyNaprapatIntakeDraft,
  type BodyArea,
  type NaprapatIntakeDraft,
  type NaprapatIntakeErrors,
  type SymptomType,
  validateNaprapatIntake,
} from "@/lib/naprapat-intake";

const stepTitles = ["Kontakt", "Område", "Besvär", "Samtycke"] as const;

const stepFields: Array<Array<keyof NaprapatIntakeDraft>> = [
  ["fullName", "email"],
  ["bodyAreas"],
  ["symptomTypes", "duration", "painLevel", "notes"],
  ["consent"],
];

const heroMetrics = [
  { value: "Trygg första kontakt", label: "Du lämnar bara det som behövs för att vi ska kunna förstå dina besvär och återkomma." },
  { value: "Strukturerad bedömning", label: "Område, smärtnivå, varaktighet och typ av besvär samlas in i ett format som går att arbeta vidare med." },
];

const processSteps = [
  "Du beskriver dina besvär i ett kort, stegvis formulär.",
  "MOVR går igenom svaret manuellt och ser vilka områden som är mest relevanta.",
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

function errorClass(hasError: boolean) {
  return hasError
    ? "border-rose-300 bg-rose-50/80 text-slate-900"
    : "border-emerald-100/80 bg-white/75 text-slate-900";
}

export default function NaprapatLanding() {
  const intakeRef = useRef<HTMLElement | null>(null);
  const intakeCardRef = useRef<HTMLDivElement | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [formData, setFormData] = useState(() =>
    createEmptyNaprapatIntakeDraft()
  );
  const [errors, setErrors] = useState<NaprapatIntakeErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isIntakeVisible, setIsIntakeVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setIsIntakeVisible(true);
      return;
    }

    const node = intakeCardRef.current;
    if (!node) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return;
        }

        setIsIntakeVisible(true);
        observer.disconnect();
      },
      {
        threshold: 0.16,
        rootMargin: "0px 0px -10% 0px",
      }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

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

  function toggleBodyArea(area: BodyArea) {
    setFormData((current) => {
      const nextAreas = current.bodyAreas.includes(area)
        ? current.bodyAreas.filter((entry) => entry !== area)
        : [...current.bodyAreas, area];

      return { ...current, bodyAreas: nextAreas };
    });
    setErrors((current) => ({ ...current, bodyAreas: undefined }));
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
        <header className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
          <div className="flex flex-col gap-3 rounded-[28px] border border-white/70 bg-white/[0.72] px-4 py-4 shadow-[0_18px_60px_rgba(56,80,61,0.08)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:rounded-full sm:px-6 sm:py-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700">
                <Image
                  src="/loggautantext.png"
                  alt="MOVR logo"
                  width={68}
                  height={68}
                  className="h-[4.25rem] w-[4.25rem] translate-x-[1px] translate-y-[5px] object-cover object-center"
                  priority
                />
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
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:w-auto"
            >
              Beskriv dina besvär
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 md:pb-24">
          <section className="grid gap-8 sm:gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:items-stretch">
            <div>
              <h1
                style={{ animationDelay: "40ms" }}
                className="animate-smooth-enter mt-2 max-w-4xl font-display text-[2.45rem] leading-[0.96] tracking-tight text-slate-950 sm:mt-6 sm:text-[4rem] lg:text-[5.2rem]"
              >
                Beskriv dina besvär.
                <span className="block text-emerald-700">
                  Få rätt nästa steg för din kropp.
                </span>
              </h1>

              <p
                style={{ animationDelay: "110ms" }}
                className="animate-smooth-enter mt-4 max-w-2xl text-[0.98rem] leading-7 text-slate-600 sm:mt-6 sm:text-lg sm:leading-8"
              >
                Skicka in dina besvär i ett lugnt, strukturerat formulär. I dag
                går MOVR igenom varje svar manuellt och återkommer med nästa
                steg.
              </p>

              <div
                style={{ animationDelay: "180ms" }}
                className="animate-smooth-enter mt-8 flex flex-col gap-3 sm:flex-row"
              >
                <button
                  type="button"
                  onClick={scrollToIntake}
                  className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 px-6 text-base font-semibold text-white shadow-[0_20px_50px_rgba(21,128,61,0.22)] transition hover:from-emerald-700 hover:to-emerald-800 sm:w-auto"
                >
                  Beskriv dina besvär
                  <ArrowRight className="ml-2 h-4 w-4" />
                </button>
                <a
                  href="#process"
                  className="inline-flex h-12 w-full items-center justify-center rounded-2xl border border-emerald-200 bg-white/75 px-6 text-base font-semibold text-slate-800 transition hover:border-emerald-300 hover:bg-white sm:w-auto"
                >
                  Så fungerar det
                </a>
              </div>

              <div
                style={{ animationDelay: "240ms" }}
                className="animate-smooth-enter mt-8 grid max-w-xl gap-3 sm:mt-10 sm:grid-cols-2"
              >
                {heroMetrics.map((item) => (
                  <div
                    key={item.label}
                    className="rounded-[26px] border border-white/70 bg-white/[0.72] px-4 py-4 shadow-[0_20px_50px_rgba(56,80,61,0.08)] backdrop-blur-xl sm:px-5"
                  >
                    <div className="text-lg font-semibold text-slate-900">
                      {item.value}
                    </div>
                    <div className="mt-1 text-sm leading-6 text-slate-600">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{ animationDelay: "90ms" }}
              className={glassPanelClass("relative overflow-hidden p-5 animate-smooth-enter sm:p-8 lg:h-full")}
            >
              <div className="absolute inset-x-6 top-0 h-32 rounded-b-[40px] bg-[radial-gradient(circle_at_top,rgba(74,222,128,0.24),transparent_75%)]" />
              <div className="relative flex h-full flex-col">
                <h2 className="mt-3 max-w-md font-display text-[2rem] leading-[1.05] text-slate-950 sm:mt-5 sm:text-4xl">
                  En exklusiv första kontakt, utan att göra processen tung.
                </h2>
                <p className="mt-4 max-w-lg text-sm leading-7 text-slate-600 sm:text-base">
                  Vi samlar in precis det som behövs för att förstå ditt
                  besvärsområde, hur länge du haft det och hur det känns just nu.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:gap-4 lg:flex-1">
                  {processSteps.map((step, index) => (
                    <div
                      key={step}
                      className="flex gap-3 rounded-[24px] border border-emerald-100 bg-white/70 px-4 py-4 sm:gap-4 lg:flex-1 lg:items-center"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                        {index + 1}
                      </div>
                      <p className="text-sm leading-7 text-slate-950">{step}</p>
                    </div>
                  ))}
                </div>

              </div>
            </div>
          </section>

          <section
            ref={intakeRef}
            id="intake-form"
            className="mt-14 sm:mt-16 md:mt-20"
          >
            <div
              ref={intakeCardRef}
              className={glassPanelClass(
                cn(
                  "w-full p-4 sm:p-8 lg:p-10",
                  "reveal-on-scroll",
                  isIntakeVisible && "is-visible"
                )
              )}
            >
              {submitted ? (
                <div className="rounded-[28px] border border-emerald-100 bg-emerald-50/80 p-5 sm:p-8">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h3 className="mt-5 font-display text-[2rem] leading-tight text-slate-950 sm:text-4xl">
                    Tack. Vi har tagit emot dina besvär.
                  </h3>
                  <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
                    Teamet går igenom formuläret manuellt och återkommer till
                    dig via e-post eller telefon.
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
                    className="mt-8 inline-flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:w-auto"
                  >
                    Skicka en ny förfrågan
                  </button>
                </div>
              ) : (
                <>
                  <div className="border-b border-emerald-100 pb-7 sm:pb-8">
                    <div className="max-w-3xl">
                      <h2 className="font-display text-[1.95rem] leading-[1.07] text-slate-950 sm:text-[2.5rem] lg:text-[2.85rem]">
                        Berätta vad som gör ont just nu.
                      </h2>
                      <p className="mt-4 max-w-3xl text-[0.98rem] leading-7 text-slate-600 sm:text-base">
                        Formuläret är uppdelat i fyra steg så att du kan fylla i
                        lugnt och tydligt utan att tappa överblicken.
                      </p>
                    </div>

                    <div className="no-scrollbar -mx-1 mt-7 flex gap-2 overflow-x-auto px-1 pb-2 sm:mx-0 sm:mt-8 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                      {stepTitles.map((title, index) => {
                        const isActive = index === stepIndex;
                        const isComplete = index < stepIndex;

                        return (
                          <div
                            key={title}
                            className={cn(
                              "inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em]",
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

                    <div className="mt-7 border-t border-emerald-100 sm:mt-8" />
                  </div>
                  
                  <div className="mt-7 sm:mt-8">
                    {stepIndex === 0 && (
                      <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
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

                        <div className="hidden md:block" />

                        <div className="rounded-[24px] border border-emerald-100 bg-emerald-50/70 p-4 text-sm leading-7 text-slate-600 md:col-span-2">
                          Vi använder dina kontaktuppgifter enbart för att kunna
                          återkomma om dina besvär och nästa steg.
                        </div>
                      </div>
                    )}

                    {stepIndex === 1 && (
                      <div>
                        <div className="max-w-2xl text-sm leading-7 text-slate-600">
                          Välj ett eller flera områden som stämmer in på dina
                          besvär just nu. Du kan markera flera samtidigt.
                        </div>
                        <div className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-2 xl:grid-cols-4">
                          {BODY_AREAS.map((area) => {
                            const selected = formData.bodyAreas.includes(area);

                            return (
                              <label
                                key={area}
                                className={cn(
                                  "cursor-pointer rounded-[24px] border p-3.5 transition sm:p-4",
                                  selected
                                    ? "border-emerald-500 bg-emerald-50 shadow-[0_18px_40px_rgba(34,197,94,0.12)]"
                                    : "border-emerald-100/80 bg-white/75 hover:border-emerald-300"
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={() => toggleBodyArea(area)}
                                  className="sr-only"
                                />
                                <div className="text-sm font-semibold text-slate-900">
                                  {area}
                                </div>
                                <div className="mt-1 text-sm leading-6 text-slate-600">
                                  Lägg till området i din förfrågan.
                                </div>
                              </label>
                            );
                          })}
                        </div>
                        {errors.bodyAreas && (
                          <p className="mt-3 text-sm text-rose-500">
                            {errors.bodyAreas}
                          </p>
                        )}
                      </div>
                    )}

                    {stepIndex === 2 && (
                      <div className="grid gap-6 sm:gap-8 xl:grid-cols-[1.15fr_0.85fr]">
                        <div className="space-y-6 sm:space-y-7">
                          <div>
                            <div className="text-sm font-semibold text-slate-800">
                              Typ av besvär
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2 sm:gap-3">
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
                              rows={7}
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

                        <div className="space-y-6 sm:space-y-7">
                          <div>
                            <div className="text-sm font-semibold text-slate-800">
                              Hur länge har det pågått?
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2 sm:gap-3">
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
                            <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10 sm:gap-3 xl:grid-cols-5">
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
                        </div>
                      </div>
                    )}

                    {stepIndex === 3 && (
                      <div className="space-y-5 sm:space-y-6">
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
                                {formData.bodyAreas.join(", ") || "-"}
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

                        <label className="flex gap-3 rounded-[28px] border border-emerald-100 bg-white/[0.78] p-4 sm:gap-4 sm:p-5">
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

                  <div className="mt-7 flex flex-col gap-4 border-t border-emerald-100 pt-5 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:pt-6">
                    <div className="text-sm text-slate-500">
                      Steg {stepIndex + 1} av {stepTitles.length}
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      {stepIndex > 0 && (
                        <button
                          type="button"
                          onClick={goToPreviousStep}
                          className="inline-flex h-12 w-full items-center justify-center rounded-2xl border border-emerald-200 bg-white/80 px-5 text-sm font-semibold text-slate-800 transition hover:border-emerald-300 sm:w-auto"
                        >
                          <ChevronLeft className="mr-2 h-4 w-4" />
                          Tillbaka
                        </button>
                      )}

                      {stepIndex < stepTitles.length - 1 ? (
                        <button
                          type="button"
                          onClick={goToNextStep}
                          className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-emerald-600 px-5 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:w-auto"
                        >
                          Nästa steg
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void submitForm()}
                          disabled={submitting}
                          className="inline-flex h-12 w-full items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-700 px-5 text-sm font-semibold text-white transition hover:from-emerald-700 hover:to-emerald-800 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
                        >
                          {submitting ? "Skickar..." : "Skicka formuläret"}
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          <footer className="mt-16 border-t border-emerald-100/80 pt-6 text-center text-sm text-slate-500">
            © 2026 MOVR Naprapat
          </footer>
        </main>
      </div>
    </div>
  );
}
