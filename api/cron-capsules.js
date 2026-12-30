"use strict";

/**
 * Florist Odyssia — Time-Capsule Email Notification Cron (Resend REST API)
 * Reads ONLY process.env.RESEND_API_KEY and Supabase env vars from server environment.
 * Triggered daily via Vercel Cron (vercel.json -> /api/cron-capsules).
 */

const CANONICAL_BASE = "https://floristodyssia.vercel.app";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getSupabaseConfig() {
  const url = String(
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).trim().replace(/\/+$/, "");
  const key = String(
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    ""
  ).trim();
  return { url, key };
}

function escHtml(raw) {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function buildCapsuleEmailHtml({ recipient, sender, bouquetUrl, openDateLabel }) {
  const safeRec = escHtml(recipient || "Kamu");
  const safeSender = escHtml(sender || "Florist Odyssia");
  const safeUrl = escHtml(bouquetUrl);
  const safeDate = escHtml(openDateLabel || "Hari Ini");

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0" />
  <title>Kapsul Waktumu Telah Terbuka — Florist Odyssia</title>
</head>
<body style="margin:0;padding:0;background:#080305;color:#f8ecee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#080305;padding:36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#18060c;border:1px solid #d4af77;border-radius:18px;overflow:hidden;box-shadow:0 18px 48px rgba(0,0,0,0.65);">
          <tr>
            <td style="padding:36px 32px 24px;text-align:center;border-bottom:1px solid rgba(212,175,119,0.22);">
              <div style="font-size:10px;letter-spacing:0.28em;text-transform:uppercase;color:#f3d6a4;margin-bottom:10px;">
                MAISON DE SANG &middot; TIME-CAPSULE
              </div>
              <h1 style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:500;line-height:1.25;color:#f8ecee;">
                Kapsul Waktumu Telah Terbuka
              </h1>
              <p style="margin:12px 0 0;font-size:13px;color:#c49ba3;">
                Jadwal buka: ${safeDate}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px 32px;text-align:center;">
              <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#f8ecee;">
                Halo <strong style="color:#f3d6a4;">${safeRec}</strong>,
              </p>
              <p style="margin:0 0 26px;font-size:14px;line-height:1.7;color:#d6b8bf;">
                Sebuah buket bunga cahaya 3D beserta surat yang disimpan oleh <strong style="color:#f8ecee;">${safeSender}</strong> kini telah tiba pada waktunya. Pecahkan segel lilin untuk melihat pesan dan melodi yang dijaga khusus untuk hari ini.
              </p>
              <a href="${safeUrl}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:linear-gradient(135deg,#9e1b37,#610d20);border:1px solid #f3d6a4;color:#fff7e8;text-decoration:none;font-size:14px;font-weight:600;letter-spacing:0.03em;">
                &#10022; Buka Kapsul Waktumu Sekarang
              </a>
              <p style="margin:24px 0 0;font-size:11.5px;color:#9f7a83;word-break:break-all;">
                Atau salin tautan ini: <a href="${safeUrl}" style="color:#f3d6a4;text-decoration:underline;">${safeUrl}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 24px;text-align:center;background:#100408;border-top:1px solid rgba(212,175,119,0.16);font-size:11px;color:#9f7a83;letter-spacing:0.08em;">
              FLORIST ODYSSIA &middot; DIGITAL BOTANICAL ATELIER
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

module.exports = async function handler(req, res) {
  res.setHeader("Allow", "GET, POST, OPTIONS");
  const method = String(req.method || "GET").toUpperCase();

  if (method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }
  if (method !== "GET" && method !== "POST") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  const cronSecret = String(process.env.CRON_SECRET || "").trim();
  if (cronSecret) {
    const authHeader = String((req.headers && (req.headers.authorization || req.headers.Authorization)) || "").trim();
    if (authHeader !== `Bearer ${cronSecret}`) {
      return sendJson(res, 401, { ok: false, error: "Unauthorized" });
    }
  }

  const resendApiKey = String(process.env.RESEND_API_KEY || "").trim();
  if (!resendApiKey) {
    return sendJson(res, 503, { ok: false, error: "RESEND_API_KEY environment variable is not configured" });
  }
  const resendFrom = String(process.env.RESEND_FROM_EMAIL || "Florist Odyssia <onboarding@resend.dev>").trim();

  const { url, key } = getSupabaseConfig();
  if (!url || !key) {
    return sendJson(res, 503, { ok: false, error: "Supabase environment variables are not configured" });
  }

  const nowIso = new Date().toISOString();
  const dbHeaders = {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };

  try {
    const queryUrl =
      `${url}/rest/v1/bouquets` +
      `?capsule_open_at=lte.${encodeURIComponent(nowIso)}` +
      `&capsule_notify_email=not.is.null` +
      `&capsule_notified=eq.false` +
      `&select=id,payload,capsule_open_at,capsule_notify_email` +
      `&order=capsule_open_at.asc&limit=25`;

    const listResp = await fetch(queryUrl, { method: "GET", headers: dbHeaders });
    if (!listResp.ok) {
      const detail = await listResp.text().catch(() => "");
      console.error("[api/cron-capsules] Supabase list error:", listResp.status, detail.slice(0, 200));
      return sendJson(res, 502, { ok: false, error: "Upstream read error", status: listResp.status });
    }

    const rows = await listResp.json().catch(() => []);
    const dueRows = Array.isArray(rows) ? rows : [];
    let sent = 0;
    let failed = 0;

    for (const row of dueRows) {
      const email = String((row && row.capsule_notify_email) || "").trim().toLowerCase();
      if (!row || !row.id || !email || !EMAIL_RE.test(email)) {
        failed++;
        continue;
      }

      const pl = row.payload && typeof row.payload === "object" ? row.payload : {};
      const recipient = String(pl.r || pl.recipient || "Kamu").trim().slice(0, 48) || "Kamu";
      const sender = String(pl.fr || pl.sender || "Florist Odyssia").trim().slice(0, 40) || "Florist Odyssia";
      const bouquetUrl = `${CANONICAL_BASE}/g/${encodeURIComponent(row.id)}`;
      let openDateLabel = "Hari Ini";
      try {
        if (row.capsule_open_at) {
          openDateLabel = new Date(row.capsule_open_at).toLocaleString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Jakarta",
          }) + " WIB";
        }
      } catch (_) {}

      const html = buildCapsuleEmailHtml({ recipient, sender, bouquetUrl, openDateLabel });
      try {
        const emailResp = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: resendFrom,
            to: [email],
            subject: `✨ Kapsul Waktu untuk ${recipient} Telah Terbuka — Florist Odyssia`,
            html,
          }),
        });

        if (!emailResp.ok) {
          const eDetail = await emailResp.text().catch(() => "");
          console.error("[api/cron-capsules] Resend error for", row.id, emailResp.status, eDetail.slice(0, 200));
          failed++;
          continue;
        }

        const patchResp = await fetch(`${url}/rest/v1/bouquets?id=eq.${encodeURIComponent(row.id)}`, {
          method: "PATCH",
          headers: Object.assign({}, dbHeaders, { Prefer: "return=minimal" }),
          body: JSON.stringify({ capsule_notified: true }),
        });
        if (!patchResp.ok) {
          console.error("[api/cron-capsules] Failed to mark notified for", row.id, patchResp.status);
          failed++;
          continue;
        }
        sent++;
      } catch (sendErr) {
        console.error("[api/cron-capsules] Send loop error for", row.id, sendErr && sendErr.message ? sendErr.message : sendErr);
        failed++;
      }
    }

    return sendJson(res, 200, { ok: true, checked: dueRows.length, sent, failed });
  } catch (err) {
    console.error("[api/cron-capsules] Fatal error:", err && err.message ? err.message : err);
    return sendJson(res, 502, { ok: false, error: "Network error" });
  }
};
