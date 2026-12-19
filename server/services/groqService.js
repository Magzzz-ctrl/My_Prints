import { env } from '../config/env.js';

const LANGUAGE_NAMES = {
  en: 'English',
  kn: 'Kannada (ಕನ್ನಡ)',
  hi: 'Hindi (हिन्दी)',
  te: 'Telugu (తెలుగు)',
  ta: 'Tamil (தமிழ்)',
  ml: 'Malayalam (മലയാളം)',
};

const FALLBACK_MESSAGES = {
  en: 'I can help you customize T-shirts in our Studio, check your live order status, estimate delivery dates, or escalate an urgent order. What would you like to do?',
  kn: 'ನಾನು ನಿಮ್ಮ ಟೀ-ಶರ್ಟ್ ವಿನ್ಯಾಸ, ಆರ್ಡರ್ ಸ್ಥಿತಿ, ವಿತರಣಾ ದಿನಾಂಕ ಅಥವಾ ತುರ್ತು ಆರ್ಡರ್ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ. ನಿಮಗೆ ಏನು ಬೇಕು?',
  hi: 'मैं आपके टी-शर्ट डिज़ाइन, लाइव ऑर्डर स्टेटस, डिलीवरी तारीख या अर्जेंट ऑर्डर में मदद कर सकता हूँ। बताइए, आप क्या करना चाहेंगे?',
  te: 'మీ టీ-షర్ట్ డిజైన్, ఆర్డర్ స్థితి, డెలివరీ తేదీ లేదా అర్జెంట్ ఆర్డర్ కోసం నేను సహాయం చేయగలను. మీకు ఏమి కావాలి?',
  ta: 'உங்கள் டி-ஷர்ட் வடிவமைப்பு, ஆர்டர் நிலை, டெலிவரி தேதி அல்லது அவசர ஆர்டருக்கு நான் உதவ முடியும். உங்களுக்கு என்ன தேவை?',
  ml: 'നിങ്ങളുടെ ടീ-ഷർട്ട് ഡിസൈൻ, ഓർഡർ നില, ഡെലിവറി തീയതി അല്ലെങ്കിൽ അടിയന്തിര ഓർഡർ എന്നിവയിൽ എനിക്ക് സഹായിക്കാനാകും. എന്താണ് വേണ്ടത്?',
};

/**
 * Rule-based safety fallback if Groq API key is absent or temporarily unavailable.
 */
function buildFallbackResponse({ message, preferredLanguage, orders, scheduleInfo }) {
  const lower = message.toLowerCase();
  const lang = preferredLanguage || 'en';

  if (/dark mode|dark theme|black theme/i.test(lower)) {
    return {
      reply: 'Switching to dark mode.',
      detectedLanguage: lang,
      intent: 'WEBSITE_COMMAND',
      route: null,
      command: { type: 'SET_THEME', theme: 'dark' },
      escalateUrgentOrderId: null,
      showSupportActions: false,
    };
  }

  if (/light mode|light theme|white theme/i.test(lower)) {
    return {
      reply: 'Switching to light mode.',
      detectedLanguage: lang,
      intent: 'WEBSITE_COMMAND',
      route: null,
      command: { type: 'SET_THEME', theme: 'light' },
      escalateUrgentOrderId: null,
      showSupportActions: false,
    };
  }

  if (/black shirt|white shirt|oversized|studio|upload|design|custom|write /i.test(lower)) {
    const tpl = /white/i.test(lower)
      ? 'white'
      : /oversized/i.test(lower)
      ? 'oversized'
      : /black/i.test(lower)
      ? 'black'
      : null;
    const textMatch = message.match(/(?:write|text|put)\s+["']?([^"']+)["']?/i);
    return {
      reply:
        lang === 'en'
          ? 'Opening the My_Prints Design Studio for you now.'
          : FALLBACK_MESSAGES[lang] || FALLBACK_MESSAGES.en,
      detectedLanguage: lang,
      intent: 'NAVIGATE',
      route: '/studio',
      command:
        tpl || textMatch
          ? {
              type: 'STUDIO_UPDATE',
              template: tpl,
              text: textMatch ? textMatch[1].trim() : null,
            }
          : null,
      escalateUrgentOrderId: null,
      showSupportActions: false,
    };
  }

  if (/catalog|products|t-shirts|tshirts/i.test(lower)) {
    return {
      reply: 'Opening our MV Fashion T-shirt catalog.',
      detectedLanguage: lang,
      intent: 'NAVIGATE',
      route: '/products',
      command: null,
      escalateUrgentOrderId: null,
      showSupportActions: false,
    };
  }

  if (/order|track|status/i.test(lower)) {
    const latest = orders?.[0];
    const reply = latest
      ? `Your latest order ${latest.orderNumber} is currently "${latest.status}". Expected delivery: ${new Date(latest.expectedDeliveryDate).toDateString()}. Taking you to your dashboard.`
      : 'Taking you to your dashboard to view your orders.';
    return {
      reply,
      detectedLanguage: lang,
      intent: 'ORDER_STATUS',
      route: '/dashboard',
      command: null,
      escalateUrgentOrderId: null,
      showSupportActions: false,
    };
  }

  if (/urgent|asap|emergency|rush|fast/i.test(lower) && orders?.[0]) {
    return {
      reply: `I have flagged your latest order (${orders[0].orderNumber}) as URGENT and alerted our admin production team.`,
      detectedLanguage: lang,
      intent: 'URGENT_ESCALATION',
      route: '/dashboard',
      command: null,
      escalateUrgentOrderId: orders[0]._id.toString(),
      showSupportActions: true,
    };
  }

  if (/delivery|when|date|capacity|schedule/i.test(lower)) {
    return {
      reply: `Current print capacity is ${scheduleInfo.dailyCapacity}/day with ${scheduleInfo.pendingQueueUnits} units in queue. Estimated delivery for a new Standard order is ${new Date(scheduleInfo.expectedDeliveryDate).toDateString()}.`,
      detectedLanguage: lang,
      intent: 'DELIVERY_ESTIMATE',
      route: null,
      command: null,
      escalateUrgentOrderId: null,
      showSupportActions: false,
    };
  }

  if (/support|human|help|call|whatsapp|agent|contact/i.test(lower)) {
    return {
      reply: 'Here are direct human support options via WhatsApp, Phone, and Email.',
      detectedLanguage: lang,
      intent: 'SUPPORT_ESCALATION',
      route: null,
      command: null,
      escalateUrgentOrderId: null,
      showSupportActions: true,
    };
  }

  return {
    reply: FALLBACK_MESSAGES[lang] || FALLBACK_MESSAGES.en,
    detectedLanguage: lang,
    intent: 'GENERAL',
    route: null,
    command: null,
    escalateUrgentOrderId: null,
    showSupportActions: false,
  };
}

const FALLBACK_GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
];

function normalizeLanguageCode(raw, fallback = 'en') {
  if (!raw) return fallback;
  const v = String(raw).trim().toLowerCase();
  if (LANGUAGE_NAMES[v]) return v;
  if (v.includes('kannada')) return 'kn';
  if (v.includes('hindi')) return 'hi';
  if (v.includes('telugu')) return 'te';
  if (v.includes('tamil')) return 'ta';
  if (v.includes('malayalam')) return 'ml';
  if (v.includes('english')) return 'en';
  return fallback;
}

/**
 * Call Groq active free-tier model with strict structured JSON output and automatic model fallback.
 */
export async function generateAssistantReply({
  message,
  preferredLanguage = 'en',
  history = [],
  user = null,
  orders = [],
  products = [],
  scheduleInfo,
  currentPath = '/',
}) {
  if (!env.hasGroq) {
    return buildFallbackResponse({
      message,
      preferredLanguage,
      orders,
      scheduleInfo,
    });
  }

  const systemPrompt = `You are MV_Assistant, the Multilingual AI & Voice Assistant for "My_Prints" (MV Fashion Custom T-Shirt Printing Platform).
You MUST fluently understand and respond in: English (en), Kannada (kn), Hindi (hi), Telugu (te), Tamil (ta), and Malayalam (ml).
Always match the language of the user's latest message (or use ${LANGUAGE_NAMES[preferredLanguage] || 'English'} if ambiguous).
Keep replies clear, natural, and concise because they are also spoken aloud via Voice Synthesis.

LIVE STORE & USER CONTEXT:
- Current User: ${user ? `${user.name} (role: ${user.role}, preferredLang: ${user.preferredLanguage})` : 'Guest (not logged in)'}
- Current Page Path: ${currentPath}
- Print Schedule Capacity: ${scheduleInfo.dailyCapacity} shirts/day | Pending Queue: ${scheduleInfo.pendingQueueUnits} shirts
- Estimated Delivery for a new Standard order placed now: ${new Date(scheduleInfo.expectedDeliveryDate).toISOString().split('T')[0]}
- User's Recent Orders: ${
    orders.length
      ? JSON.stringify(
          orders.map((o) => ({
            id: o._id.toString(),
            orderNumber: o.orderNumber,
            status: o.status,
            isUrgent: o.isUrgent,
            deliveryOption: o.deliveryOption,
            expectedDeliveryDate: new Date(o.expectedDeliveryDate).toISOString().split('T')[0],
            totalAmount: o.totalAmount,
          }))
        )
      : 'No orders yet'
  }
- Available Catalog Products: ${JSON.stringify(
    products.map((p) => ({
      name: p.name,
      slug: p.slug,
      category: p.category,
      basePriceINR: p.basePrice,
    }))
  )}

VALID ROUTES FOR AUTOMATIC NAVIGATION:
- "/" (Landing / Home)
- "/products" (Catalog)
- "/studio" (AI Customizer Studio & Design Upload)
- "/dashboard" (Customer Orders, 8-step Tracking & Mockup Approval)
- "/profile" (Account Profile)
- "/login" (Login)
- "/register" (Register)

RULES:
1. Respond ONLY with a valid JSON object matching this exact schema:
{
  "reply": "Helpful, concise response strictly in the user's language",
  "detectedLanguage": "en" | "kn" | "hi" | "te" | "ta" | "ml",
  "intent": "NAVIGATE" | "WEBSITE_COMMAND" | "ORDER_STATUS" | "DELIVERY_ESTIMATE" | "URGENT_ESCALATION" | "CUSTOMIZE_GUIDE" | "SUPPORT_ESCALATION" | "GENERAL",
  "route": "/studio" | "/dashboard" | "/products" | "/profile" | "/login" | "/register" | "/" | null,
  "command": {
    "type": "SET_THEME" | "STUDIO_UPDATE" | "LOGOUT",
    "theme": "dark" | "light" | null,
    "template": "black" | "white" | "oversized" | null,
    "text": "short custom text to put on t-shirt if requested, else null",
    "size": "XS" | "S" | "M" | "L" | "XL" | "XXL" | null,
    "quantity": number or null
  } or null,
  "escalateUrgentOrderId": "MongoDB Order _id string if the user explicitly asks to make an existing order urgent, otherwise null",
  "showSupportActions": true or false (set true if user asks for human support, refund, complaint, or you cannot resolve an issue)
}
2. If the user asks to open/go to a page ("Show my orders", "Open studio", "Show catalog", "Go home", "Open profile"), set "route" appropriately so the app navigates automatically.
3. If the user gives website control voice/text commands:
   - Theme switch ("dark mode", "light mode"): set command = { "type": "SET_THEME", "theme": "dark" | "light" }
   - Studio shirt customization ("design a white shirt", "switch to oversized", "write ROCKSTAR on the shirt", "choose size XL"): set route = "/studio" and command = { "type": "STUDIO_UPDATE", "template": ..., "text": ..., "size": ..., "quantity": ... }
   - Logout ("log me out", "sign out"): set command = { "type": "LOGOUT" }
4. If the user says they need an existing order urgently/ASAP/emergency, set "escalateUrgentOrderId" to that order's "id" from User's Recent Orders and set "intent": "URGENT_ESCALATION".
5. Never invent order numbers, prices, or statuses not present in the context above.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-8).map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: message },
  ];

  const candidateModels = Array.from(
    new Set([env.GROQ_MODEL, ...FALLBACK_GROQ_MODELS].filter(Boolean))
  );

  try {
    let data = null;

    for (const model of candidateModels) {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.3,
          max_tokens: 900,
          response_format: { type: 'json_object' },
        }),
      });

      if (response.ok) {
        data = await response.json();
        break;
      }

      const errText = await response.text().catch(() => '');
      console.warn(`Groq API (${model}) returned ${response.status}: ${errText.slice(0, 180)}`);

      // Retry next model only if this model ID is unavailable (404 / 400 model error)
      if (response.status !== 404 && response.status !== 400) {
        break;
      }
    }

    if (!data) {
      return buildFallbackResponse({
        message,
        preferredLanguage,
        orders,
        scheduleInfo,
      });
    }

    const rawContent = data?.choices?.[0]?.message?.content;
    const parsed = JSON.parse(rawContent);

    return {
      reply: parsed.reply || FALLBACK_MESSAGES[preferredLanguage] || FALLBACK_MESSAGES.en,
      detectedLanguage: normalizeLanguageCode(parsed.detectedLanguage, preferredLanguage),
      intent: parsed.intent || 'GENERAL',
      route: parsed.route || null,
      command: parsed.command || null,
      escalateUrgentOrderId: parsed.escalateUrgentOrderId || null,
      showSupportActions: Boolean(parsed.showSupportActions),
    };
  } catch (err) {
    console.warn('Groq assistant error, falling back gracefully:', err.message);
    return buildFallbackResponse({
      message,
      preferredLanguage,
      orders,
      scheduleInfo,
    });
  }
}
