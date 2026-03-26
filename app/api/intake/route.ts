import { NextResponse } from "next/server";
import { parseNaprapatIntake } from "@/lib/naprapat-intake";

export const runtime = "nodejs";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function POST(request: Request) {
  try {
    const rawPayload = await request.json();
    const { data, errors } = parseNaprapatIntake(rawPayload);

    if (!data) {
      return NextResponse.json(
        {
          ok: false,
          error: "Validering misslyckades.",
          fieldErrors: errors,
        },
        { status: 400 }
      );
    }

    if (!process.env.RESEND_API_KEY) {
      console.error("[api/intake] Missing RESEND_API_KEY");
      return NextResponse.json(
        {
          ok: false,
          error:
            "RESEND_API_KEY saknas. Skapa .env.local och lägg in din Resend-nyckel.",
          code: "missing_resend_api_key",
        },
        { status: 500 }
      );
    }

    const subjectAreas =
      data.bodyAreas.length > 2
        ? `${data.bodyAreas.slice(0, 2).join(", ")} + fler`
        : data.bodyAreas.join(", ");
    const subject = `Ny naprapatförfrågan - ${subjectAreas}`;
    const summaryLines = [
      `Namn: ${data.fullName}`,
      `E-post: ${data.email}`,
      `Telefon: ${data.phone || "Ej angivet"}`,
      `Områden: ${data.bodyAreas.join(", ")}`,
      `Typ av besvär: ${data.symptomTypes.join(", ")}`,
      `Varaktighet: ${data.duration}`,
      `Smärtnivå: ${data.painLevel}/10`,
      `Samtycke: Ja`,
      `Source: ${data.source}`,
      "",
      "Fri beskrivning:",
      data.notes,
    ];

    const normalizedPayload = escapeHtml(JSON.stringify(data, null, 2));
    const summaryMarkup = summaryLines
      .map((line) => `<div>${escapeHtml(line)}</div>`)
      .join("");

    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "MOVR Naprapat <noreply@movrlabs.io>",
        to: ["samed@movrlabs.io", "tomas@movrlabs.io"],
        reply_to: data.email,
        subject,
        html: `
          <div style="font-family: Arial, sans-serif; line-height: 1.7; color: #122017;">
            <h2 style="margin-bottom: 12px;">Ny naprapatförfrågan</h2>
            ${summaryMarkup}
            <h3 style="margin-top: 24px; margin-bottom: 8px;">Normaliserad payload</h3>
            <pre style="white-space: pre-wrap; background: #f4faf5; border: 1px solid #d7eee0; border-radius: 16px; padding: 16px;">${normalizedPayload}</pre>
          </div>
        `,
        text: `${subject}\n\n${summaryLines.join("\n")}\n\nNormaliserad payload:\n${JSON.stringify(
          data,
          null,
          2
        )}`,
      }),
    });

    if (!resendResponse.ok) {
      const errorText = await resendResponse.text();
      console.error("[api/intake] Resend error", {
        status: resendResponse.status,
        body: errorText,
      });
      return NextResponse.json(
        {
          ok: false,
          error: `Resend error (${resendResponse.status}): ${errorText}`,
          code: "resend_request_failed",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[api/intake] Unexpected error", error);
    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error ? error.message : "Unknown server error",
        code: "unexpected_error",
      },
      { status: 500 }
    );
  }
}
