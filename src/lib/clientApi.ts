import { GoogleGenAI, Type } from "@google/genai";

const STORAGE_KEY = "mizan_gemini_api_key";
const PRIMARY_MODEL = "gemini-2.5-flash";
const FALLBACK_MODEL = "gemini-2.0-flash";
const WIKI_API = "https://tr.wikipedia.org/w/api.php";

export function getStoredApiKey(): string {
  try {
    return (localStorage.getItem(STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
}

export function setStoredApiKey(key: string): void {
  try {
    const clean = key.trim();
    if (clean) localStorage.setItem(STORAGE_KEY, clean);
    else localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event("mizan-api-key-changed"));
  } catch {
    // ignore
  }
}

export function promptApiKeyModal(): Promise<string> {
  return new Promise((resolve) => {
    const existing = document.getElementById("gemini-key-modal");
    if (existing) existing.remove();

    const currentKey = getStoredApiKey();
    const overlay = document.createElement("div");
    overlay.id = "gemini-key-modal";
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:99999;background:rgba(26,25,24,0.65);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;";

    overlay.innerHTML = [
      '<div style="background:#FAF9F6;border:1px solid #d6d3d1;max-width:430px;width:100%;padding:24px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.2);">',
      '<h3 style="margin:0 0 8px;font-size:18px;font-weight:600;color:#1A1918;">Çalışma Modu ve API Anahtarı</h3>',
      '<p style="margin:0 0 14px;font-size:13px;line-height:1.5;color:#57534e;">Anahtar girmezseniz uygulama <strong>Ücretsiz Açık Arşiv Modunda</strong> kotasız çalışır. İsterseniz kendi Gemini anahtarınızı ekleyebilirsiniz.</p>',
      '<div style="position:relative;margin-bottom:14px;">',
      '<input id="gemini-key-input" type="password" placeholder="AIzaSy... (İsteğe bağlı)" style="width:100%;box-sizing:border-box;padding:10px 64px 10px 12px;border:1px solid #a8a29e;background:#fff;font-size:14px;font-family:monospace;" />',
      '<button id="gemini-key-toggle" type="button" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:4px 8px;border:1px solid #d6d3d1;background:#f5f5f4;color:#44403c;font-size:11px;cursor:pointer;">Göster</button>',
      "</div>",
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
      '<button id="gemini-key-free" type="button" style="padding:8px 12px;border:1px solid #d6d3d1;background:#f5f5f4;color:#1A1918;font-size:12px;cursor:pointer;">Anahtarsız Kullan</button>',
      '<div style="display:flex;gap:8px;margin-left:auto;">',
      '<button id="gemini-key-cancel" type="button" style="padding:8px 14px;border:1px solid #d6d3d1;background:#fff;color:#44403c;font-size:13px;cursor:pointer;">Kapat</button>',
      '<button id="gemini-key-save" type="button" style="padding:8px 16px;border:none;background:#1B3B6F;color:#fff;font-size:13px;font-weight:500;cursor:pointer;">Kaydet</button>',
      "</div></div></div>",
    ].join("");

    document.body.appendChild(overlay);
    const input = document.getElementById("gemini-key-input") as HTMLInputElement;
    const toggleBtn = document.getElementById("gemini-key-toggle") as HTMLButtonElement;
    const freeBtn = document.getElementById("gemini-key-free") as HTMLButtonElement;
    const cancelBtn = document.getElementById("gemini-key-cancel") as HTMLButtonElement;
    const saveBtn = document.getElementById("gemini-key-save") as HTMLButtonElement;

    if (input) input.value = currentKey;

    toggleBtn.onclick = () => {
      const hidden = input.type === "password";
      input.type = hidden ? "text" : "password";
      toggleBtn.textContent = hidden ? "Gizle" : "Göster";
    };

    freeBtn.onclick = () => {
      setStoredApiKey("");
      overlay.remove();
      resolve("");
    };

    cancelBtn.onclick = () => {
      overlay.remove();
      resolve(getStoredApiKey());
    };

    saveBtn.onclick = () => {
      const val = input.value.trim();
      setStoredApiKey(val);
      overlay.remove();
      resolve(val);
    };
  });
}

function cleanJson(raw: string): string {
  const trimmed = (raw || "{}")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  return first !== -1 && last > first ? trimmed.slice(first, last + 1) : trimmed;
}

// --- ÜCRETSİZ AÇIK ARŞİV MOTORU (ANAHTARSIZ & KOTASIZ) ---

function simplifyHistoricalQuery(raw: string): string {
  return raw
    .replace(/[?!.,;:()"'’]/g, " ")
    .replace(
      /\b(nedir|nelerdir|nasıldır|kimdir|hakkında|tarihsel|arka|planı|etkileri|önemi|özetle|incele|analiz|et|olayının|konusunun|klasik|kaynaklardaki|kaynaklardakı|yeri|döneminin|döneminde|siyasi|ilmi|sonuçları|yürütülen|faaliyetlerinin|kurumsal|işleyişi|hangi|nasıl|neden|niçin)\b/gi,
      " "
    )
    .replace(/\b(vakıası|vakası|hadisesi)\b/gi, "olayı")
    .replace(/\s+/g, " ")
    .trim();
}

async function queryWikiRaw(searchTerm: