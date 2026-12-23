/**
 * Content for the standalone marketing pages: /features, /invitation-templates,
 * /how-it-works, /pricing and /faq.
 *
 * English is the source of truth; `gu` and `hi` are typed against it so a missing
 * key fails the TypeScript check. A few blocks on those pages are reused from the
 * home dictionary (feature titles + icons, step titles, plans, the closing CTA band),
 * which is why several arrays here are aligned by index with their home counterparts.
 */
import type { Lang } from "./i18n";

export type MiniCard = { icon: string; title: string; body: string };
export type Question = { q: string; a: string };

export type PagesCopy = {
  features: {
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    title: string;
    lead: string;
    /** Aligned by index with `home.features.items` (title + icon come from there). */
    details: { body: string; points: string[] }[];
    moreTitle: string;
    moreLead: string;
    more: MiniCard[];
  };
  templates: {
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    title: string;
    lead: string;
    /** Display names for the category slugs in `TEMPLATE_CATEGORIES`. */
    categoryNames: Record<string, string>;
    useCta: string;
    premiumNote: string;
    stepsTitle: string;
    stepsLead: string;
    steps: { title: string; body: string }[];
    openApp: string;
  };
  how: {
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    title: string;
    lead: string;
    /** Aligned by index with `home.how.steps` (the step title comes from there). */
    steps: { time: string; body: string; points: string[] }[];
    tipsTitle: string;
    tipsLead: string;
    tips: MiniCard[];
    readyTitle: string;
    ready: string[];
  };
  pricing: {
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    title: string;
    lead: string;
    compareTitle: string;
    compareLead: string;
    compareHead: string;
    /** Values are in plan order: Free, Starter, Premium, Business. */
    compare: { label: string; values: string[] }[];
    creditsTitle: string;
    creditsLead: string;
    credits: MiniCard[];
    faqTitle: string;
    faqLead: string;
    faqCta: string;
  };
  faq: {
    metaTitle: string;
    metaDescription: string;
    eyebrow: string;
    title: string;
    lead: string;
    groups: { icon: string; title: string; items: Question[] }[];
    moreTitle: string;
    moreLead: string;
    emailCta: string;
  };
};

/* ------------------------------------------------------------------ */
/*  English                                                            */
/* ------------------------------------------------------------------ */

const en: PagesCopy = {
  features: {
    metaTitle: "Features",
    metaDescription:
      "Design personalised invitations, import guests from Excel or CSV, share cards on WhatsApp manually, export PNG, JPG and PDF, and track RSVPs with MaroPrasang.",
    eyebrow: "Features",
    title: "Everything a host needs, in one studio",
    lead: "From the first design to the final RSVP, MaroPrasang keeps your invitation, your guest list and your replies together — in English, ગુજરાતી and हिंदी.",
    details: [
      {
        body: "Stuck on how to phrase the invitation? Describe the occasion and get complete wording in English, ગુજરાતી or हिंदी. You can also ask for a fresh look and apply a curated colour palette to the whole design in one click.",
        points: [
          "Wording for weddings, engagements, birthdays, housewarmings, pujas and corporate events",
          "Three languages, with the right tone for each",
          "One-click palettes that restyle every layer together",
        ],
      },
      {
        body: "The editor is a real invitation canvas, not a form. Drag text, shapes and images into place, resize and rotate them, change fonts and colours, and watch the card update as you go. Every change is saved automatically.",
        points: [
          "Helper variables such as {{guest_name}}, {{event_date}} and {{venue_name}} fill themselves from your event",
          "Layers panel to lock, hide, reorder or delete any element",
          "Auto-fit text keeps long names inside their box",
        ],
      },
      {
        body: "Already have a guest list? Upload an .xlsx or .csv file and map your columns to name, phone, email, guest count and group. MaroPrasang checks every row before importing and shows you what will be skipped and why.",
        points: [
          "Column mapping with a live preview",
          "Invalid and duplicate rows listed before you confirm",
          "Error report you can download and fix at your own pace",
        ],
      },
      {
        body: "Generate a separate card for every guest, with their own name, allowed guest count and unique RSVP link. Cards are rendered at print quality and exported as PNG, JPG or PDF.",
        points: [
          "One card per guest, generated in a single run",
          "PNG, JPG and PDF exports",
          "A unique RSVP link printed on every card",
        ],
      },
      {
        body: "Sharing is manual by design. Pick a guest and MaroPrasang opens WhatsApp with a ready-written message in their language. Attach the downloaded card, press send, then mark the guest as sent so your list stays accurate.",
        points: [
          "Ready messages with the guest’s name and RSVP link",
          "You always press send yourself — nothing is automated",
          "Status is recorded as “marked sent by you”, never as provider-delivered",
        ],
      },
      {
        body: "Each guest gets a personal RSVP page in their language. They reply yes or no with how many are coming, and your dashboard updates straight away with live totals.",
        points: [
          "Attending, not attending and guest count",
          "Signed links so replies can only come from invited guests",
          "Dashboard totals by group and by event",
        ],
      },
    ],
    moreTitle: "And the details that matter",
    moreLead: "Small things that make the busy week before the event easier.",
    more: [
      {
        icon: "✦",
        title: "Three languages, start to finish",
        body: "The site, the editor, the RSVP pages and the share messages all work in English, ગુજરાતી and हिंदी. Guests can reply in the language they are most comfortable with.",
      },
      {
        icon: "⛨",
        title: "Private by design",
        body: "Every event, guest list and design is visible only to its owner. Uploaded files and generated cards are served through authorised endpoints, and RSVP links use signed tokens.",
      },
      {
        icon: "◆",
        title: "No surprise charges",
        body: "Credits are shown before you generate a card. Failed generations are refunded automatically, and top-up credits never expire.",
      },
      {
        icon: "▢",
        title: "Works on your phone",
        body: "MaroPrasang runs in the browser on your phone, tablet or computer — there is nothing to install, so you can send a card from anywhere.",
      },
    ],
  },

  templates: {
    metaTitle: "Invitation Templates",
    metaDescription:
      "Browse designer-made invitation templates for weddings, engagements, birthdays, housewarmings, religious functions and corporate events — free and premium.",
    eyebrow: "Template gallery",
    title: "Designed for every prasang",
    lead: "Weddings, engagements, birthdays, housewarmings, religious gatherings and corporate events. Every template can be restyled — colours, fonts, text and photos — in the editor.",
    categoryNames: {
      wedding: "Wedding",
      engagement: "Engagement",
      birthday: "Birthday",
      anniversary: "Anniversary",
      housewarming: "Housewarming",
      "baby-shower": "Baby Shower",
      religious: "Religious",
      business: "Business",
    },
    useCta: "Use this template",
    premiumNote:
      "Free templates cost nothing to use. Premium templates cost 5 credits once, when you create an event with them. Want to change something? Every layer is editable.",
    stepsTitle: "From template to sent card in three moves",
    stepsLead: "No design skills needed.",
    steps: [
      { title: "Pick a template", body: "Choose the design closest to your occasion. Both free and premium templates are fully editable." },
      { title: "Make it yours", body: "Change colours, fonts, text and photos in the editor, add your venue and timings, and check the card on your phone." },
      { title: "Personalise and share", body: "Import your guest list, generate a card for every guest and share them on WhatsApp at your own pace." },
    ],
    openApp: "Already have an account? Open the full gallery in the app",
  },

  how: {
    metaTitle: "How it works",
    metaDescription: "See how MaroPrasang takes you from a template to personalised cards and RSVPs in four simple steps.",
    eyebrow: "How it works",
    title: "Four steps to a sent invitation",
    lead: "Most hosts finish their first card in under ten minutes. Here is exactly what happens at each step.",
    steps: [
      {
        time: "1–2 min",
        body: "Start from the template gallery. Designs are grouped by occasion — wedding, engagement, birthday, anniversary, housewarming, baby shower, religious and business — with free and premium options.",
        points: [
          "Preview any template before you choose it",
          "Free templates cost nothing; premium ones cost 5 credits once",
          "Create a new event and give it a name, date and venue",
        ],
      },
      {
        time: "5–10 min",
        body: "Open the visual editor and shape the card around your event: move, resize and restyle text, shapes and images. Type your real details over the placeholders, or let the event details fill them in for every guest.",
        points: [
          "{{guest_name}}, {{event_date}}, {{event_time}}, {{venue_name}} and {{venue_address}} fill in automatically",
          "Every change autosaves — come back any time",
          "Try AI wording and design suggestions if you want a fresh idea",
        ],
      },
      {
        time: "2–5 min",
        body: "Add guests by typing them in, or import an Excel or CSV list. Map your columns once and review anything that looks wrong before it touches your guest list.",
        points: [
          "Import .xlsx or .csv with column mapping",
          "Invalid and duplicate rows are flagged before import",
          "Set guest count, group and WhatsApp opt-in status for each guest",
        ],
      },
      {
        time: "Seconds per card",
        body: "Generate a personalised card for every guest. Share each card on WhatsApp yourself — the message is pre-written, you attach the card and press send — then mark it sent and watch RSVPs arrive on your dashboard.",
        points: [
          "Export cards as PNG, JPG or PDF",
          "A unique, signed RSVP link on every card",
          "Live totals of attending guests in your dashboard",
        ],
      },
    ],
    tipsTitle: "Tips for a smooth first event",
    tipsLead: "A few things experienced hosts do every time.",
    tips: [
      { icon: "✎", title: "Keep the guest name short", body: "Long names look best when auto-fit is on. A first name or short salutation on the card and the full name on the RSVP page works well." },
      { icon: "▤", title: "Clean your list before importing", body: "Remove blank rows and keep phone numbers in one column. The preview shows exactly what will be imported before you confirm." },
      { icon: "➤", title: "Mark cards as sent as you go", body: "It is the quickest way to see who still needs a reminder, and it keeps your records honest about what was actually sent." },
    ],
    readyTitle: "What you need before you start",
    ready: [
      "A rough guest list — even a notebook photo works",
      "Your event date, time and venue address",
      "A phone or computer with WhatsApp or WhatsApp Web",
      "A few minutes for your first card — you can finish the rest later",
    ],
  },

  pricing: {
    metaTitle: "Pricing",
    metaDescription:
      "Simple pay-per-event pricing for MaroPrasang: start free with 20 credits, upgrade from ₹99 per event, or choose Business for ₹999 a month.",
    eyebrow: "Simple pricing",
    title: "Pay per event, not per guest",
    lead: "Start free and upgrade only when your celebration grows. Every plan includes the editor, guest import, manual WhatsApp sharing and RSVP tracking.",
    compareTitle: "Compare plans",
    compareLead: "What each plan includes, side by side.",
    compareHead: "Plan",
    compare: [
      { label: "Price", values: ["₹0 forever", "₹99 per event", "₹299 per event", "₹999 per month"] },
      { label: "Credits included", values: ["20 on signup", "60", "200", "1,000"] },
      { label: "Guests per event", values: ["Up to 25", "Up to 150", "Up to 500", "Up to 5,000"] },
      { label: "Personalised cards", values: ["25", "150", "500", "Team-wide"] },
      { label: "Templates", values: ["Basic", "Premium for one event", "Premium included", "Premium included"] },
      { label: "AI invitation suite", values: ["Wording suggestions", "Wording suggestions", "Full suite", "Full suite"] },
      { label: "Export formats", values: ["PNG & JPG", "PDF, PNG & JPG", "PDF, PNG & JPG", "PDF, PNG & JPG"] },
      { label: "Teams & planners", values: ["—", "—", "—", "✓"] },
    ],
    creditsTitle: "How credits work",
    creditsLead: "Credits are the only meter in MaroPrasang. Here is everything they pay for.",
    credits: [
      { icon: "✦", title: "20 credits when you join", body: "Every new account starts with 20 credits — enough to explore the editor and generate your first cards before paying anything." },
      { icon: "✎", title: "1 credit per generated card", body: "Each personalised card you generate costs 1 credit. Restyling designs, editing text and importing guests are always free." },
      { icon: "◆", title: "5 credits once for a premium template", body: "Using a premium template costs 5 credits the first time you create an event with it. Free templates cost nothing." },
      { icon: "↺", title: "Failed generations are refunded", body: "If a card fails to generate, its credit goes straight back to your balance. Top-up credits never expire." },
    ],
    faqTitle: "Questions about plans and payments?",
    faqLead: "Refunds, top-ups, AI costs and more are answered in the FAQ.",
    faqCta: "Read the FAQ",
  },

  faq: {
    metaTitle: "FAQ",
    metaDescription:
      "Answers to common questions about MaroPrasang: WhatsApp sharing, credits and pricing, guest import, RSVP links, languages and data privacy.",
    eyebrow: "FAQ",
    title: "Questions, answered",
    lead: "Everything hosts usually ask before their first event. Can’t find your answer? Write to us — we reply to every message.",
    groups: [
      {
        icon: "➤",
        title: "Getting started",
        items: [
          { q: "Do I need to install an app?", a: "No. MaroPrasang runs in the browser on your phone, tablet or computer. Sign in, create an event, and your work is saved to your account." },
          {
            q: "How long does the first invitation take?",
            a: "Most hosts finish their first card in under ten minutes: pick a template, edit it on the canvas, add a few guests and generate. You can come back and add the rest of your list whenever you like.",
          },
          { q: "Can I try it before paying?", a: "Yes. Every new account gets 20 free credits on signup, which is enough to create your first event and generate your first personalised cards." },
        ],
      },
      {
        icon: "◆",
        title: "Credits & payments",
        items: [
          {
            q: "How do credits work?",
            a: "New accounts get 20 credits. A generated card costs 1 credit, premium templates cost 5 credits, and AI wording suggestions in this build are free. Failed generations are refunded automatically. You can top up from Billing.",
          },
          { q: "What happens if a card fails to generate?", a: "The credit for that card is returned to your balance automatically, so you never pay for a card you did not receive." },
          {
            q: "How do payments work in this demo?",
            a: "In this demo build, checkouts run in mock mode and no real money is charged. Live payments use Razorpay once it is configured on the server. See the Pricing page for plan prices and what each plan includes.",
          },
        ],
      },
      {
        icon: "☎",
        title: "Guests & WhatsApp",
        items: [
          {
            q: "Does MaroPrasang send WhatsApp messages for me?",
            a: "Not by default. Sharing is manual: we open WhatsApp with a pre-filled message and a unique RSVP link, and you attach the downloaded card and press send. Manual shares are recorded as “marked sent by you” — never as provider-delivered. An official WhatsApp Cloud API adapter is included for when a business is ready to connect its own verified number.",
          },
          {
            q: "Can I import my existing guest list?",
            a: "Yes. Upload an .xlsx or .csv file, map columns such as name, phone, email, guest count and group, then validate. Invalid and duplicate rows are shown before you confirm, so your list stays clean.",
          },
          {
            q: "Does a phone number mean a guest has opted in to WhatsApp?",
            a: "No. A phone number on your guest list is never treated as WhatsApp consent. You choose whom to message and share the card yourself, and guests reply through their personal RSVP link.",
          },
          {
            q: "How do guests RSVP?",
            a: "Every card carries a unique, signed RSVP link. Guests open it in their browser, choose attending or not attending, add how many are coming and submit — the totals on your dashboard update straight away.",
          },
        ],
      },
      {
        icon: "ⓘ",
        title: "Design, languages & privacy",
        items: [
          { q: "Which languages are supported?", a: "English, ગુજરાતી (Gujarati) and हिंदी (Hindi). Event details, RSVP messages and share text follow each guest’s language." },
          { q: "Which formats can I export cards in?", a: "Generated cards can be exported as PNG, JPG or PDF, so you can attach them in WhatsApp, print them or share them on social media." },
          { q: "Is my data private?", a: "Every event, guest list and design is visible only to its owner. Uploaded files and generated cards are served through authorised endpoints, and RSVP links use signed tokens." },
        ],
      },
    ],
    moreTitle: "Still have a question?",
    moreLead: "Send us a message and we will get back to you. For how we handle your information, see our Privacy Policy.",
    emailCta: "Email support",
  },
};

/* ------------------------------------------------------------------ */
/*  ગુજરાતી                                                             */
/* ------------------------------------------------------------------ */

const gu: PagesCopy = {
  features: {
    metaTitle: "સુવિધાઓ",
    metaDescription:
      "MaroPrasang સાથે વ્યક્તિગત આમંત્રણો ડિઝાઇન કરો, Excel કે CSV માંથી મહેમાનો આયાત કરો, WhatsApp પર કાર્ડ જાતે શેર કરો, PNG, JPG અને PDF માં એક્સપોર્ટ કરો અને RSVP ટ્રેક કરો.",
    eyebrow: "સુવિધાઓ",
    title: "હોસ્ટને જોઈતું બધું, એક જ સ્ટુડિયોમાં",
    lead: "પહેલી ડિઝાઇનથી લઈને છેલ્લા RSVP સુધી, MaroPrasang તમારું આમંત્રણ, મહેમાન યાદી અને જવાબો એકસાથે રાખે છે — English, ગુજરાતી અને हिंदी માં.",
    details: [
      {
        body: "આમંત્રણની ભાષા કેવી રીતે લખવી એ સૂઝતું નથી? પ્રસંગ વિશે લખો અને English, ગુજરાતી કે हिंदी માં સંપૂર્ણ શબ્દરચના મેળવો. નવો લુક પણ માંગી શકો અને એક ક્લિકે આખી ડિઝાઇન પર પસંદ કરેલો રંગ-પેલેટ લગાવી શકો.",
        points: [
          "લગ્ન, સગાઈ, જન્મદિવસ, ગૃહપ્રવેશ, પૂજા અને કોર્પોરેટ કાર્યક્રમો માટે શબ્દરચના",
          "ત્રણ ભાષાઓ, દરેક માટે યોગ્ય અંદાજ",
          "એક ક્લિકના પેલેટ જે દરેક લેયરને સાથે બદલે છે",
        ],
      },
      {
        body: "એડિટર એ ખરેખરું આમંત્રણ કેનવાસ છે, કોઈ ફોર્મ નહીં. ટેક્સ્ટ, આકાર અને ઇમેજને જગ્યાએ ખેંચો, માપ બદલો, ફેરવો, ફોન્ટ અને રંગ બદલો — અને કાર્ડ તરત અપડેટ થતું જુઓ. દરેક ફેરફાર આપોઆપ સેવ થાય છે.",
        points: [
          "{{guest_name}}, {{event_date}} અને {{venue_name}} જેવા ચલ તમારા પ્રસંગની વિગતોથી આપોઆપ ભરાય છે",
          "કોઈપણ લેયરને લૉક, છુપાવ, ક્રમ બદલ કે ડિલીટ કરવા લેયર્સ પેનલ",
          "ઓટો-ફિટ ટેક્સ્ટ લાંબા નામને પણ બોક્સમાં જ રાખે છે",
        ],
      },
      {
        body: "મહેમાન યાદી પહેલેથી છે? .xlsx કે .csv ફાઇલ અપલોડ કરો અને કૉલમને નામ, ફોન, ઈમેલ, મહેમાન સંખ્યા અને ગ્રુપ સાથે મેપ કરો. આયાત કરતાં પહેલાં MaroPrasang દરેક પંક્તિ ચકાસે છે અને શું છોડવામાં આવશે તેમજ કેમ, તે બતાવે છે.",
        points: [
          "લાઇવ પ્રિવ્યૂ સાથે કૉલમ મેપિંગ",
          "કન્ફર્મ કરતાં પહેલાં અમાન્ય અને ડુપ્લિકેટ પંક્તિઓની યાદી",
          "એરર રિપોર્ટ ડાઉનલોડ કરીને પછી સુધારી શકાય",
        ],
      },
      {
        body: "દરેક મહેમાન માટે અલગ કાર્ડ બનાવો — તેમના નામ, મહેમાન સંખ્યા અને અનન્ય RSVP લિંક સાથે. કાર્ડ પ્રિન્ટ ગુણવત્તામાં તૈયાર થાય છે અને PNG, JPG કે PDF માં એક્સપોર્ટ થાય છે.",
        points: ["એક જ વારમાં દરેક મહેમાન માટે એક કાર્ડ", "PNG, JPG અને PDF એક્સપોર્ટ", "દરેક કાર્ડ પર અનન્ય RSVP લિંક"],
      },
      {
        body: "શેરિંગ જાણી જોઈને મેન્યુઅલ રાખ્યું છે. મહેમાન પસંદ કરો અને MaroPrasang તેમની ભાષામાં તૈયાર લખાણ સાથે WhatsApp ખોલે છે. ડાઉનલોડ કરેલું કાર્ડ અટેચ કરો, સેન્ડ દબાવો, પછી મહેમાનને “મોકલ્યું” ગણો જેથી યાદી સાચી રહે.",
        points: [
          "મહેમાનના નામ અને RSVP લિંક સાથે તૈયાર સંદેશા",
          "સેન્ડ તમે જ દબાવો છો — કંઈ પણ આપોઆપ મોકલાતું નથી",
          "સ્થિતિ “તમે મોકલ્યું ગણ્યું” તરીકે નોંધાય છે, પ્રોવાઇડરે ડિલિવર કર્યું નહીં",
        ],
      },
      {
        body: "દરેક મહેમાનને તેમની ભાષામાં પોતાનું RSVP પેજ મળે છે. તેઓ હા કે ના અને કેટલા આવી રહ્યા છે તે જણાવે છે, અને તમારું ડેશબોર્ડ લાઇવ ગણતરી સાથે તરત અપડેટ થાય છે.",
        points: [
          "આવી રહ્યા છે, આવી રહ્યા નથી અને મહેમાન સંખ્યા",
          "સહી કરેલી લિંક, જેથી જવાબ ફક્ત આમંત્રિત મહેમાન જ આપી શકે",
          "ગ્રુપ અને પ્રસંગ પ્રમાણે ડેશબોર્ડ ગણતરી",
        ],
      },
    ],
    moreTitle: "અને મહત્ત્વની નાની વિગતો",
    moreLead: "પ્રસંગ પહેલાંનું વ્યસ્ત અઠવાડિયું સહેલું બનાવતી નાની બાબતો.",
    more: [
      {
        icon: "✦",
        title: "શરૂથી અંત સુધી ત્રણ ભાષાઓ",
        body: "સાઇટ, એડિટર, RSVP પેજ અને શેર સંદેશા બધું English, ગુજરાતી અને हिंदी માં ચાલે છે. મહેમાન પોતાને અનુકૂળ ભાષામાં જવાબ આપી શકે છે.",
      },
      {
        icon: "⛨",
        title: "ડિઝાઇનથી જ ખાનગી",
        body: "દરેક પ્રસંગ, મહેમાન યાદી અને ડિઝાઇન ફક્ત તેના માલિકને દેખાય છે. અપલોડ કરેલી ફાઇલો અને બને કાર્ડ અધિકૃત એન્ડપોઇન્ટ દ્વારા જ મળે છે, અને RSVP લિંક સહી કરેલા ટોકન વાપરે છે.",
      },
      {
        icon: "◆",
        title: "કોઈ છૂપો ચાર્જ નહીં",
        body: "કાર્ડ બનાવતાં પહેલાં કેટલા ક્રેડિટ લાગશે તે બતાવાય છે. નિષ્ફળ જનરેશનના ક્રેડિટ આપોઆપ પાછા મળે છે, અને ટોપ-અપ ક્રેડિટની મુદત પૂરી થતી નથી.",
      },
      {
        icon: "▢",
        title: "તમારા ફોન પર ચાલે છે",
        body: "MaroPrasang તમારા ફોન, ટેબ્લેટ કે કમ્પ્યુટરના બ્રાઉઝરમાં ચાલે છે — કંઈ ઇન્સ્ટોલ કરવાનું નથી, એટલે તમે ગમે ત્યાંથી કાર્ડ મોકલી શકો છો.",
      },
    ],
  },

  templates: {
    metaTitle: "આમંત્રણ ટેમ્પલેટ્સ",
    metaDescription:
      "લગ્ન, સગાઈ, જન્મદિવસ, ગૃહપ્રવેશ, ધાર્મિક પ્રસંગો અને કોર્પોરેટ કાર્યક્રમો માટે ડિઝાઇનર બનાવેલાં આમંત્રણ ટેમ્પલેટ્સ જુઓ — મફત અને પ્રીમિયમ.",
    eyebrow: "ટેમ્પલેટ ગેલેરી",
    title: "દરેક પ્રસંગ માટે ડિઝાઇન",
    lead: "લગ્ન, સગાઈ, જન્મદિવસ, ગૃહપ્રવેશ, ધાર્મિક સભાઓ અને કોર્પોરેટ કાર્યક્રમો. દરેક ટેમ્પલેટનો રંગ, ફોન્ટ, લખાણ અને ફોટો એડિટરમાં બદલી શકાય છે.",
    categoryNames: {
      wedding: "લગ્ન",
      engagement: "સગાઈ",
      birthday: "જન્મદિવસ",
      anniversary: "વર્ષગાંઠ",
      housewarming: "ગૃહપ્રવેશ",
      "baby-shower": "બેબી શાવર",
      religious: "ધાર્મિક",
      business: "બિઝનેસ",
    },
    useCta: "આ ટેમ્પલેટ વાપરો",
    premiumNote:
      "મફત ટેમ્પલેટ વાપરવાનો કોઈ ખર્ચ નથી. પ્રીમિયમ ટેમ્પલેટથી પ્રસંગ બનાવતી વખતે એક જ વાર 5 ક્રેડિટ લાગે છે. કંઈક બદલવું છે? દરેક લેયર એડિટ થઈ શકે છે.",
    stepsTitle: "ટેમ્પલેટથી મોકલાયેલા કાર્ડ સુધી ત્રણ પગલાં",
    stepsLead: "ડિઝાઇનનું જ્ઞાન જરૂરી નથી.",
    steps: [
      { title: "ટેમ્પલેટ પસંદ કરો", body: "તમારા પ્રસંગની સૌથી નજીકની ડિઝાઇન પસંદ કરો. મફત અને પ્રીમિયમ બંને ટેમ્પલેટ પૂરેપૂરાં એડિટ થઈ શકે છે." },
      { title: "તમારા જેવું બનાવો", body: "એડિટરમાં રંગ, ફોન્ટ, લખાણ અને ફોટો બદલો, સ્થળ અને સમય ઉમેરો, અને કાર્ડ તમારા ફોન પર ચકાસો." },
      { title: "વ્યક્તિગત કરો અને શેર કરો", body: "મહેમાન યાદી આયાત કરો, દરેક મહેમાન માટે કાર્ડ બનાવો અને તમારી ગતિએ WhatsApp પર શેર કરો." },
    ],
    openApp: "પહેલેથી એકાઉન્ટ છે? એપમાં આખી ગેલેરી ખોલો",
  },

  how: {
    metaTitle: "કેવી રીતે કામ કરે છે",
    metaDescription: "જુઓ MaroPrasang ટેમ્પલેટથી વ્યક્તિગત કાર્ડ અને RSVP સુધી ચાર સરળ પગલાંમાં કેવી રીતે લઈ જાય છે.",
    eyebrow: "કેવી રીતે કામ કરે છે",
    title: "મોકલાયેલા આમંત્રણ સુધીનાં ચાર પગલાં",
    lead: "મોટાભાગના હોસ્ટ પોતાનું પહેલું કાર્ડ દસ મિનિટથી ઓછા સમયમાં પૂરું કરે છે. દરેક પગલામાં બરાબર શું થાય છે તે જુઓ.",
    steps: [
      {
        time: "1–2 મિનિટ",
        body: "ટેમ્પલેટ ગેલેરીથી શરૂ કરો. ડિઝાઇન પ્રસંગ પ્રમાણે ગોઠવેલી છે — લગ્ન, સગાઈ, જન્મદિવસ, વર્ષગાંઠ, ગૃહપ્રવેશ, બેબી શાવર, ધાર્મિક અને બિઝનેસ — મફત અને પ્રીમિયમ વિકલ્પો સાથે.",
        points: [
          "પસંદ કરતાં પહેલાં કોઈપણ ટેમ્પલેટનું પ્રિવ્યૂ જુઓ",
          "મફત ટેમ્પલેટનો કોઈ ખર્ચ નથી; પ્રીમિયમની એક જ વાર 5 ક્રેડિટ",
          "નવો પ્રસંગ બનાવો અને તેને નામ, તારીખ અને સ્થળ આપો",
        ],
      },
      {
        time: "5–10 મિનિટ",
        body: "વિઝ્યુઅલ એડિટર ખોલો અને કાર્ડ તમારા પ્રસંગ પ્રમાણે ઘડો: ટેક્સ્ટ, આકાર અને ઇમેજ ખસેડો, માપ બદલો અને સ્ટાઇલ કરો. પ્લેસહોલ્ડર પર તમારી સાચી વિગતો લખો, અથવા દરેક મહેમાન માટે પ્રસંગની વિગતોથી આપોઆપ ભરાવા દો.",
        points: [
          "{{guest_name}}, {{event_date}}, {{event_time}}, {{venue_name}} અને {{venue_address}} આપોઆપ ભરાય છે",
          "દરેક ફેરફાર આપોઆપ સેવ થાય છે — ગમે ત્યારે પાછા આવો",
          "નવો વિચાર જોઈએ તો AI શબ્દરચના અને ડિઝાઇન સૂચનો અજમાવો",
        ],
      },
      {
        time: "2–5 મિનિટ",
        body: "મહેમાનોને ટાઇપ કરીને ઉમેરો, અથવા Excel કે CSV યાદી આયાત કરો. કૉલમ એક જ વાર મેપ કરો અને યાદીમાં જાય તે પહેલાં ખોટું લાગતું બધું ચકાસો.",
        points: [
          "કૉલમ મેપિંગ સાથે .xlsx કે .csv આયાત કરો",
          "આયાત પહેલાં અમાન્ય અને ડુપ્લિકેટ પંક્તિઓ ચિહ્નિત થાય છે",
          "દરેક મહેમાન માટે મહેમાન સંખ્યા, ગ્રુપ અને WhatsApp સંમતિ સ્થિતિ ગોઠવો",
        ],
      },
      {
        time: "દરેક કાર્ડ માટે થોડી સેકન્ડ",
        body: "દરેક મહેમાન માટે વ્યક્તિગત કાર્ડ બનાવો. દરેક કાર્ડ WhatsApp પર જાતે શેર કરો — સંદેશો તૈયાર હોય છે, તમે કાર્ડ અટેચ કરીને સેન્ડ દબાવો — પછી મોકલ્યું ગણો અને તમારા ડેશબોર્ડ પર RSVP આવતા જુઓ.",
        points: [
          "કાર્ડ PNG, JPG કે PDF માં એક્સપોર્ટ કરો",
          "દરેક કાર્ડ પર અનન્ય, સહી કરેલી RSVP લિંક",
          "ડેશબોર્ડમાં આવનારા મહેમાનોની લાઇવ ગણતરી",
        ],
      },
    ],
    tipsTitle: "પહેલા પ્રસંગને સરળ બનાવવાની ટિપ્સ",
    tipsLead: "અનુભવી હોસ્ટ દર વખતે કરે છે એવી થોડી બાબતો.",
    tips: [
      { icon: "✎", title: "મહેમાનનું નામ ટૂંકું રાખો", body: "ઓટો-ફિટ ચાલુ હોય ત્યારે લાંબા નામ પણ સરસ દેખાય છે. કાર્ડ પર પહેલું નામ કે ટૂંકું સંબોધન અને RSVP પેજ પર પૂરું નામ રાખવું સારું." },
      { icon: "▤", title: "આયાત પહેલાં યાદી ચોખ્ખી કરો", body: "ખાલી પંક્તિઓ કાઢી નાખો અને ફોન નંબર એક જ કૉલમમાં રાખો. કન્ફર્મ કરતાં પહેલાં પ્રિવ્યૂ બરાબર બતાવે છે કે શું આયાત થશે." },
      { icon: "➤", title: "મોકલતા જાઓ, ગણતા જાઓ", body: "કોને યાદ કરાવવાનું બાકી છે તે જાણવાનો આ સૌથી ઝડપી રસ્તો છે, અને ખરેખર શું મોકલાયું તેનો સાચો રેકોર્ડ રહે છે." },
    ],
    readyTitle: "શરૂ કરતાં પહેલાં તમારે શું જોઈશે",
    ready: [
      "એકધારી મહેમાન યાદી — નોટબુકનો ફોટો પણ ચાલે",
      "તમારા પ્રસંગની તારીખ, સમય અને સ્થળનું સરનામું",
      "WhatsApp કે WhatsApp Web વાળો ફોન અથવા કમ્પ્યુટર",
      "પહેલા કાર્ડ માટે થોડી મિનિટો — બાકીનું પછી પૂરું કરી શકાય",
    ],
  },

  pricing: {
    metaTitle: "કિંમત",
    metaDescription:
      "MaroPrasang માટે સરળ પે-પર-ઇવેન્ટ કિંમત: 20 ક્રેડિટ સાથે મફત શરૂ કરો, ₹99 પ્રતિ પ્રસંગથી અપગ્રેડ કરો, અથવા ₹999 માસિકમાં બિઝનેસ પસંદ કરો.",
    eyebrow: "સરળ કિંમત",
    title: "મહેમાન દીઠ નહીં, પ્રસંગ દીઠ ચૂકવો",
    lead: "મફતથી શરૂ કરો અને ઉજવણી વધે ત્યારે જ અપગ્રેડ કરો. દરેક પ્લાનમાં એડિટર, મહેમાન આયાત, મેન્યુઅલ WhatsApp શેરિંગ અને RSVP ટ્રેકિંગ સમાયેલાં છે.",
    compareTitle: "પ્લાનની સરખામણી",
    compareLead: "દરેક પ્લાનમાં શું છે, સામસામે.",
    compareHead: "પ્લાન",
    compare: [
      { label: "કિંમત", values: ["₹0 કાયમ", "₹99 / પ્રસંગ", "₹299 / પ્રસંગ", "₹999 / મહિનો"] },
      { label: "સમાવિષ્ટ ક્રેડિટ", values: ["સાઇનઅપ પર 20", "60", "200", "1,000"] },
      { label: "પ્રસંગ દીઠ મહેમાનો", values: ["25 સુધી", "150 સુધી", "500 સુધી", "5,000 સુધી"] },
      { label: "વ્યક્તિગત કાર્ડ", values: ["25", "150", "500", "આખી ટીમ માટે"] },
      { label: "ટેમ્પલેટ્સ", values: ["બેઝિક", "એક પ્રસંગ માટે પ્રીમિયમ", "પ્રીમિયમ સમાવિષ્ટ", "પ્રીમિયમ સમાવિષ્ટ"] },
      { label: "AI આમંત્રણ સ્યૂટ", values: ["શબ્દરચના સૂચનો", "શબ્દરચના સૂચનો", "સંપૂર્ણ સ્યૂટ", "સંપૂર્ણ સ્યૂટ"] },
      { label: "એક્સપોર્ટ ફોર્મેટ", values: ["PNG અને JPG", "PDF, PNG અને JPG", "PDF, PNG અને JPG", "PDF, PNG અને JPG"] },
      { label: "ટીમો અને પ્લાનર્સ", values: ["—", "—", "—", "✓"] },
    ],
    creditsTitle: "ક્રેડિટ કેવી રીતે કામ કરે છે",
    creditsLead: "MaroPrasang માં ખર્ચ માપવાનું એકમાત્ર સાધન ક્રેડિટ છે. તે કઈ કઈ વસ્તુ માટે વપરાય છે તે અહીં છે.",
    credits: [
      { icon: "✦", title: "જોડાતાં જ 20 ક્રેડિટ", body: "દરેક નવા એકાઉન્ટની શરૂઆત 20 ક્રેડિટથી થાય છે — પૈસા ચૂકવ્યા વગર એડિટર જોવા અને પહેલાં કાર્ડ બનાવવા માટે પૂરતું." },
      { icon: "✎", title: "દરેક બનેલા કાર્ડ દીઠ 1 ક્રેડિટ", body: "તમે બનાવો તે દરેક વ્યક્તિગત કાર્ડનો ખર્ચ 1 ક્રેડિટ છે. ડિઝાઇન બદલવી, લખાણ સુધારવું અને મહેમાનો આયાત કરવા હંમેશાં મફત છે." },
      { icon: "◆", title: "પ્રીમિયમ ટેમ્પલેટ માટે એક જ વાર 5 ક્રેડિટ", body: "પ્રીમિયમ ટેમ્પલેટથી પહેલી વાર પ્રસંગ બનાવતી વખતે 5 ક્રેડિટ લાગે છે. મફત ટેમ્પલેટનો કોઈ ખર્ચ નથી." },
      { icon: "↺", title: "નિષ્ફળ જનરેશનના ક્રેડિટ પાછા", body: "કાર્ડ બનવામાં નિષ્ફળ જાય તો તેનું ક્રેડિટ સીધું તમારા બેલેન્સમાં પાછું આવે છે. ટોપ-અપ ક્રેડિટની મુદત પૂરી થતી નથી." },
    ],
    faqTitle: "પ્લાન અને પેમેન્ટ વિશે પ્રશ્નો છે?",
    faqLead: "રિફંડ, ટોપ-અપ, AI ખર્ચ અને વધુના જવાબ FAQ માં છે.",
    faqCta: "FAQ વાંચો",
  },

  faq: {
    metaTitle: "FAQ",
    metaDescription:
      "MaroPrasang વિશે સામાન્ય પ્રશ્નોના જવાબ: WhatsApp શેરિંગ, ક્રેડિટ અને કિંમત, મહેમાન આયાત, RSVP લિંક, ભાષાઓ અને ડેટા ગોપનીયતા.",
    eyebrow: "FAQ",
    title: "તમારા પ્રશ્નોના જવાબ",
    lead: "પહેલા પ્રસંગ પહેલાં હોસ્ટ સામાન્ય રીતે પૂછે છે તે બધું. જવાબ ન મળ્યો હોય? અમને લખો — અમે દરેક સંદેશનો જવાબ આપીએ છીએ.",
    groups: [
      {
        icon: "➤",
        title: "શરૂઆત કરવી",
        items: [
          { q: "શું એપ ઇન્સ્ટોલ કરવી પડે?", a: "ના. MaroPrasang તમારા ફોન, ટેબ્લેટ કે કમ્પ્યુટરના બ્રાઉઝરમાં ચાલે છે. સાઇન ઇન કરો, પ્રસંગ બનાવો, અને તમારું કામ તમારા એકાઉન્ટમાં સેવ થાય છે." },
          {
            q: "પહેલા આમંત્રણમાં કેટલો સમય લાગે?",
            a: "મોટાભાગના હોસ્ટ પોતાનું પહેલું કાર્ડ દસ મિનિટથી ઓછા સમયમાં પૂરું કરે છે: ટેમ્પલેટ પસંદ કરો, કેનવાસ પર એડિટ કરો, થોડા મહેમાનો ઉમેરો અને જનરેટ કરો. બાકીની યાદી ગમે ત્યારે પાછા આવીને ઉમેરી શકો છો.",
          },
          { q: "ચૂકવણા પહેલાં અજમાવી શકાય?", a: "હા. દરેક નવા એકાઉન્ટને સાઇનઅપ પર 20 મફત ક્રેડિટ મળે છે, જેટલું તમારો પહેલો પ્રસંગ બનાવવા અને પહેલાં વ્યક્તિગત કાર્ડ જનરેટ કરવા પૂરતું છે." },
        ],
      },
      {
        icon: "◆",
        title: "ક્રેડિટ અને પેમેન્ટ",
        items: [
          {
            q: "ક્રેડિટ કેવી રીતે કામ કરે છે?",
            a: "નવા એકાઉન્ટને 20 ક્રેડિટ મળે છે. જનરેટ થયેલા કાર્ડની કિંમત 1 ક્રેડિટ, પ્રીમિયમ ટેમ્પલેટની 5 ક્રેડિટ છે, અને આ બિલ્ડમાં AI શબ્દરચના સૂચનો મફત છે. નિષ્ફળ જનરેશનના ક્રેડિટ આપોઆપ પાછા મળે છે. તમે Billing માંથી ટોપ-અપ કરી શકો છો.",
          },
          { q: "કાર્ડ બનવામાં નિષ્ફળ જાય તો શું થાય?", a: "તે કાર્ડનું ક્રેડિટ આપોઆપ તમારા બેલેન્સમાં પાછું આવે છે, એટલે ન મળેલા કાર્ડ માટે તમારે કદી ચૂકવવું પડતું નથી." },
          {
            q: "આ ડેમોમાં પેમેન્ટ કેવી રીતે કામ કરે છે?",
            a: "આ ડેમો બિલ્ડમાં ચેકઆઉટ મોક મોડમાં ચાલે છે અને કોઈ વાસ્તવિક પૈસા લેવાતા નથી. સર્વર પર ગોઠવણ થાય પછી લાઇવ પેમેન્ટ Razorpay વાપરે છે. પ્લાનની કિંમત અને દરેક પ્લાનમાં શું છે તે કિંમત પેજ પર જુઓ.",
          },
        ],
      },
      {
        icon: "☎",
        title: "મહેમાનો અને WhatsApp",
        items: [
          {
            q: "શું MaroPrasang મારા વતી WhatsApp સંદેશા મોકલે છે?",
            a: "ડિફૉલ્ટ રૂપે નહીં. શેરિંગ મેન્યુઅલ છે: અમે પહેલેથી ભરેલા સંદેશા અને અનન્ય RSVP લિંક સાથે WhatsApp ખોલીએ છીએ, અને તમે ડાઉનલોડ કરેલું કાર્ડ અટેચ કરીને સેન્ડ દબાવો છો. મેન્યુઅલ શેર “તમે મોકલ્યું ગણ્યું” તરીકે નોંધાય છે — કદી પ્રોવાઇડર દ્વારા ડિલિવર થયું નહીં. બિઝનેસ પોતાનો વેરિફાઇડ નંબર જોડવા તૈયાર થાય ત્યારે માટે અધિકૃત WhatsApp Cloud API એડેપ્ટર સમાવેલ છે.",
          },
          {
            q: "શું હું મારી હાલની મહેમાન યાદી આયાત કરી શકું?",
            a: "હા. .xlsx કે .csv ફાઇલ અપલોડ કરો, નામ, ફોન, ઈમેલ, મહેમાન સંખ્યા અને ગ્રુપ જેવા કૉલમ મેપ કરો, પછી ચકાસો. અમાન્ય અને ડુપ્લિકેટ પંક્તિઓ કન્ફર્મ કરતાં પહેલાં બતાવાય છે, જેથી તમારી યાદી ચોખ્ખી રહે.",
          },
          {
            q: "ફોન નંબર હોય તો મહેમાને WhatsApp સંમતિ આપી છે એમ ગણાય?",
            a: "ના. મહેમાન યાદીમાંનો ફોન નંબર કદી WhatsApp સંમતિ તરીકે ગણાતો નથી. કોને સંદેશો મોકલવો અને કાર્ડ શેર કરવું તે તમે જાતે નક્કી કરો છો, અને મહેમાન પોતાની RSVP લિંક દ્વારા જવાબ આપે છે.",
          },
          {
            q: "મહેમાનો RSVP કેવી રીતે આપે છે?",
            a: "દરેક કાર્ડ પર અનન્ય, સહી કરેલી RSVP લિંક હોય છે. મહેમાન તેને બ્રાઉઝરમાં ખોલે છે, આવી રહ્યા છે કે નહીં તે પસંદ કરે છે, કેટલા આવશે તે લખે છે અને મોકલે છે — તમારા ડેશબોર્ડની ગણતરી તરત અપડેટ થાય છે.",
          },
        ],
      },
      {
        icon: "ⓘ",
        title: "ડિઝાઇન, ભાષાઓ અને ગોપનીયતા",
        items: [
          { q: "કઈ ભાષાઓ સપોર્ટેડ છે?", a: "English, ગુજરાતી અને हिंदी. પ્રસંગની વિગતો, RSVP સંદેશા અને શેર ટેક્સ્ટ દરેક મહેમાનની ભાષા પ્રમાણે રહે છે." },
          { q: "કાર્ડ કયા ફોર્મેટમાં એક્સપોર્ટ થાય છે?", a: "બનેલા કાર્ડ PNG, JPG કે PDF માં એક્સપોર્ટ કરી શકાય છે, જેથી તમે તેને WhatsApp માં અટેચ કરી શકો, પ્રિન્ટ કરી શકો કે સોશિયલ મીડિયા પર શેર કરી શકો." },
          { q: "શું મારો ડેટા ખાનગી છે?", a: "દરેક પ્રસંગ, મહેમાન યાદી અને ડિઝાઇન ફક્ત તેના માલિકને જ દેખાય છે. અપલોડ કરેલી ફાઇલો અને જનરેટ થયેલા કાર્ડ અધિકૃત એન્ડપોઇન્ટ દ્વારા જ મળે છે, અને RSVP લિંક સહી કરેલા ટોકન વાપરે છે." },
        ],
      },
    ],
    moreTitle: "હજી કોઈ પ્રશ્ન બાકી છે?",
    moreLead: "અમને સંદેશ મોકલો, અમે જવાબ આપીશું. તમારી માહિતી કેવી રીતે સંભાળીએ છીએ તે ગોપનીયતા નીતિમાં જુઓ.",
    emailCta: "સપોર્ટને ઈમેલ કરો",
  },
};

/* ------------------------------------------------------------------ */
/*  हिंदी                                                               */
/* ------------------------------------------------------------------ */

const hi: PagesCopy = {
  features: {
    metaTitle: "सुविधाएँ",
    metaDescription:
      "MaroPrasang से व्यक्तिगत निमंत्रण डिज़ाइन करें, Excel या CSV से मेहमान आयात करें, WhatsApp पर कार्ड खुद शेयर करें, PNG, JPG और PDF में एक्सपोर्ट करें और RSVP ट्रैक करें।",
    eyebrow: "सुविधाएँ",
    title: "होस्ट को जो चाहिए, सब एक ही स्टूडियो में",
    lead: "पहले डिज़ाइन से लेकर आख़िरी RSVP तक, MaroPrasang आपका निमंत्रण, मेहमान सूची और जवाब एक साथ रखता है — English, ગુજરાતી और हिंदी में।",
    details: [
      {
        body: "निमंत्रण के शब्द कैसे लिखें, समझ नहीं आ रहा? आयोजन के बारे में लिखें और English, ગુજરાતી या हिंदी में पूरे शब्द पाएँ। नया लुक भी माँग सकते हैं और एक क्लिक में पूरे डिज़ाइन पर चुना हुआ रंग-पैलेट लगा सकते हैं।",
        points: [
          "शादी, सगाई, जन्मदिन, गृहप्रवेश, पूजा और कॉर्पोरेट आयोजनों के लिए शब्द",
          "तीन भाषाएँ, हर एक के लिए सही अंदाज़",
          "एक क्लिक के पैलेट जो हर लेयर को साथ-साथ बदल देते हैं",
        ],
      },
      {
        body: "एडिटर असली निमंत्रण कैनवास है, कोई फ़ॉर्म नहीं। टेक्स्ट, आकृतियाँ और तस्वीरें जगह पर खींचें, आकार बदलें, घुमाएँ, फ़ॉन्ट और रंग बदलें — और कार्ड को तुरंत बदलते देखें। हर बदलाव अपने आप सेव होता है।",
        points: [
          "{{guest_name}}, {{event_date}} और {{venue_name}} जैसे वेरिएबल आपके आयोजन की जानकारी से अपने आप भरते हैं",
          "किसी भी लेयर को लॉक, छिपाने, क्रम बदलने या हटाने के लिए लेयर्स पैनल",
          "ऑटो-फ़िट टेक्स्ट लंबे नाम को भी बॉक्स के अंदर ही रखता है",
        ],
      },
      {
        body: "मेहमान सूची पहले से है? .xlsx या .csv फ़ाइल अपलोड करें और कॉलम को नाम, फ़ोन, ईमेल, मेहमान संख्या और समूह से मैप करें। आयात से पहले MaroPrasang हर पंक्ति जाँचता है और बताता है कि क्या छोड़ा जाएगा और क्यों।",
        points: [
          "लाइव प्रीव्यू के साथ कॉलम मैपिंग",
          "पुष्टि से पहले गलत और डुप्लिकेट पंक्तियों की सूची",
          "एरर रिपोर्ट डाउनलोड करके अपनी गति से सुधारें",
        ],
      },
      {
        body: "हर मेहमान के लिए अलग कार्ड बनाएँ — उसके नाम, मेहमान संख्या और यूनिक RSVP लिंक के साथ। कार्ड प्रिंट गुणवत्ता में तैयार होते हैं और PNG, JPG या PDF में एक्सपोर्ट होते हैं।",
        points: ["एक ही बार में हर मेहमान के लिए एक कार्ड", "PNG, JPG और PDF एक्सपोर्ट", "हर कार्ड पर यूनिक RSVP लिंक"],
      },
      {
        body: "शेयरिंग जान-बूझकर मैनुअल रखी गई है। मेहमान चुनें और MaroPrasang उसकी भाषा में तैयार संदेश के साथ WhatsApp खोलता है। डाउनलोड किया कार्ड अटैच करें, भेजें दबाएँ, फिर मेहमान को “भेजा हुआ” दर्ज करें ताकि सूची सही रहे।",
        points: [
          "मेहमान के नाम और RSVP लिंक के साथ तैयार संदेश",
          "भेजें आप ही दबाते हैं — कुछ भी अपने आप नहीं भेजा जाता",
          "स्थिति “आपने भेजा हुआ दर्ज किया” लिखी जाती है, प्रोवाइडर द्वारा डिलीवर नहीं",
        ],
      },
      {
        body: "हर मेहमान को उसकी भाषा में अपना RSVP पेज मिलता है। वह हाँ या ना और कितने लोग आ रहे हैं, बताता है, और आपका डैशबोर्ड लाइव गिनती के साथ तुरंत अपडेट होता है।",
        points: [
          "आ रहे हैं, नहीं आ रहे हैं और मेहमान संख्या",
          "हस्ताक्षरित लिंक, ताकि जवाब सिर्फ़ बुलाए गए मेहमान ही दे सकें",
          "समूह और आयोजन के हिसाब से डैशबोर्ड गिनती",
        ],
      },
    ],
    moreTitle: "और कुछ ज़रूरी छोटी बातें",
    moreLead: "आयोजन से पहले के व्यस्त हफ़्ते को आसान बनाने वाली छोटी चीज़ें।",
    more: [
      {
        icon: "✦",
        title: "शुरू से आख़िर तक तीन भाषाएँ",
        body: "साइट, एडिटर, RSVP पेज और शेयर संदेश सब English, ગુજરાતી और हिंदी में चलते हैं। मेहमान अपनी सुविधा की भाषा में जवाब दे सकते हैं।",
      },
      {
        icon: "⛨",
        title: "डिज़ाइन से ही निजी",
        body: "हर आयोजन, मेहमान सूची और डिज़ाइन सिर्फ़ उसके मालिक को दिखता है। अपलोड की गई फ़ाइलें और बने कार्ड अधिकृत एंडपॉइंट से ही मिलते हैं, और RSVP लिंक पर हस्ताक्षरित टोकन होते हैं।",
      },
      {
        icon: "◆",
        title: "कोई छिपा शुल्क नहीं",
        body: "कार्ड बनाने से पहले दिखाया जाता है कि कितने क्रेडिट लगेंगे। असफल जनरेशन के क्रेडिट अपने आप वापस मिलते हैं, और टॉप-अप क्रेडिट की कोई समय-सीमा नहीं।",
      },
      {
        icon: "▢",
        title: "आपके फ़ोन पर चलता है",
        body: "MaroPrasang आपके फ़ोन, टैबलेट या कंप्यूटर के ब्राउज़र में चलता है — कुछ इंस्टॉल नहीं करना है, इसलिए आप कहीं से भी कार्ड भेज सकते हैं।",
      },
    ],
  },

  templates: {
    metaTitle: "निमंत्रण टेम्पलेट",
    metaDescription:
      "शादी, सगाई, जन्मदिन, गृहप्रवेश, धार्मिक आयोजनों और कॉर्पोरेट इवेंट के लिए डिज़ाइनर निमंत्रण टेम्पलेट देखें — मुफ़्त और प्रीमियम।",
    eyebrow: "टेम्पलेट गैलरी",
    title: "हर प्रसंग के लिए डिज़ाइन",
    lead: "शादियाँ, सगाई, जन्मदिन, गृहप्रवेश, धार्मिक सभाएँ और कॉर्पोरेट आयोजन। हर टेम्पलेट का रंग, फ़ॉन्ट, टेक्स्ट और फ़ोटो एडिटर में बदला जा सकता है।",
    categoryNames: {
      wedding: "शादी",
      engagement: "सगाई",
      birthday: "जन्मदिन",
      anniversary: "सालगिरह",
      housewarming: "गृहप्रवेश",
      "baby-shower": "बेबी शॉवर",
      religious: "धार्मिक",
      business: "बिज़नेस",
    },
    useCta: "यह टेम्पलेट इस्तेमाल करें",
    premiumNote:
      "मुफ़्त टेम्पलेट इस्तेमाल करने का कोई खर्च नहीं। प्रीमियम टेम्पलेट से आयोजन बनाते समय एक ही बार 5 क्रेडिट लगते हैं। कुछ बदलना है? हर लेयर एडिट हो सकती है।",
    stepsTitle: "टेम्पलेट से भेजे गए कार्ड तक तीन कदम",
    stepsLead: "डिज़ाइन की कोई जानकारी ज़रूरी नहीं।",
    steps: [
      { title: "टेम्पलेट चुनें", body: "अपने आयोजन के सबसे करीब का डिज़ाइन चुनें। मुफ़्त और प्रीमियम दोनों टेम्पलेट पूरी तरह एडिट हो सकते हैं।" },
      { title: "इसे अपना बनाएँ", body: "एडिटर में रंग, फ़ॉन्ट, टेक्स्ट और फ़ोटो बदलें, स्थान और समय जोड़ें, और कार्ड को अपने फ़ोन पर जाँचें।" },
      { title: "व्यक्तिगत बनाएँ और शेयर करें", body: "मेहमान सूची आयात करें, हर मेहमान के लिए कार्ड बनाएँ और अपनी गति से WhatsApp पर शेयर करें।" },
    ],
    openApp: "पहले से खाता है? ऐप में पूरी गैलरी खोलें",
  },

  how: {
    metaTitle: "यह कैसे काम करता है",
    metaDescription: "देखें MaroPrasang टेम्पलेट से व्यक्तिगत कार्ड और RSVP तक चार आसान कदमों में कैसे ले जाता है।",
    eyebrow: "यह कैसे काम करता है",
    title: "भेजे गए निमंत्रण तक चार कदम",
    lead: "ज़्यादातर होस्ट अपना पहला कार्ड दस मिनट से कम में पूरा कर लेते हैं। हर कदम पर ठीक क्या होता है, यहाँ देखें।",
    steps: [
      {
        time: "1–2 मिनट",
        body: "टेम्पलेट गैलरी से शुरू करें। डिज़ाइन आयोजन के हिसाब से रखे हैं — शादी, सगाई, जन्मदिन, सालगिरह, गृहप्रवेश, बेबी शॉवर, धार्मिक और बिज़नेस — मुफ़्त और प्रीमियम विकल्पों के साथ।",
        points: [
          "चुनने से पहले किसी भी टेम्पलेट का प्रीव्यू देखें",
          "मुफ़्त टेम्पलेट का कोई खर्च नहीं; प्रीमियम के एक बार 5 क्रेडिट",
          "नया आयोजन बनाएँ और उसे नाम, तारीख़ और स्थान दें",
        ],
      },
      {
        time: "5–10 मिनट",
        body: "विज़ुअल एडिटर खोलें और कार्ड को अपने आयोजन के हिसाब से ढालें: टेक्स्ट, आकृतियाँ और तस्वीरें खिसकाएँ, आकार बदलें और सजाएँ। प्लेसहोल्डर पर अपनी असली जानकारी लिखें, या हर मेहमान के लिए आयोजन की जानकारी से अपने आप भरने दें।",
        points: [
          "{{guest_name}}, {{event_date}}, {{event_time}}, {{venue_name}} और {{venue_address}} अपने आप भरते हैं",
          "हर बदलाव अपने आप सेव होता है — कभी भी लौटें",
          "नया आइडिया चाहिए तो AI शब्द और डिज़ाइन सुझाव आज़माएँ",
        ],
      },
      {
        time: "2–5 मिनट",
        body: "मेहमानों को टाइप करके जोड़ें, या Excel या CSV सूची आयात करें। कॉलम एक बार मैप करें और सूची में जाने से पहले हर गड़बड़ जाँच लें।",
        points: [
          "कॉलम मैपिंग के साथ .xlsx या .csv आयात करें",
          "आयात से पहले गलत और डुप्लिकेट पंक्तियाँ चिह्नित होती हैं",
          "हर मेहमान के लिए मेहमान संख्या, समूह और WhatsApp सहमति स्थिति तय करें",
        ],
      },
      {
        time: "हर कार्ड पर कुछ सेकंड",
        body: "हर मेहमान के लिए व्यक्तिगत कार्ड बनाएँ। हर कार्ड WhatsApp पर खुद शेयर करें — संदेश तैयार है, आप कार्ड अटैच करके भेजें दबाएँ — फिर भेजा हुआ दर्ज करें और डैशबोर्ड पर RSVP आते देखें।",
        points: [
          "कार्ड PNG, JPG या PDF में एक्सपोर्ट करें",
          "हर कार्ड पर यूनिक, हस्ताक्षरित RSVP लिंक",
          "डैशबोर्ड में आने वाले मेहमानों की लाइव गिनती",
        ],
      },
    ],
    tipsTitle: "पहले आयोजन को आसान बनाने के सुझाव",
    tipsLead: "अनुभवी होस्ट हर बार ये कुछ बातें करते हैं।",
    tips: [
      { icon: "✎", title: "मेहमान का नाम छोटा रखें", body: "ऑटो-फ़िट चालू हो तो लंबे नाम भी अच्छे लगते हैं। कार्ड पर पहला नाम या छोटा संबोधन और RSVP पेज पर पूरा नाम रखना अच्छा रहता है।" },
      { icon: "▤", title: "आयात से पहले सूची साफ़ करें", body: "खाली पंक्तियाँ हटा दें और फ़ोन नंबर एक ही कॉलम में रखें। पुष्टि से पहले प्रीव्यू ठीक-ठीक दिखाता है कि क्या आयात होगा।" },
      { icon: "➤", title: "भेजते जाएँ, दर्ज करते जाएँ", body: "किसे याद दिलाना बाकी है, यह जानने का यह सबसे तेज़ तरीका है, और क्या सच में भेजा गया इसका सही रिकॉर्ड भी रहता है।" },
    ],
    readyTitle: "शुरू करने से पहले आपको क्या चाहिए",
    ready: [
      "एक मोटी-मोटी मेहमान सूची — नोटबुक की फ़ोटो भी चलेगी",
      "आपके आयोजन की तारीख़, समय और स्थान का पता",
      "WhatsApp या WhatsApp Web वाला फ़ोन या कंप्यूटर",
      "पहले कार्ड के लिए कुछ मिनट — बाकी काम बाद में कर सकते हैं",
    ],
  },

  pricing: {
    metaTitle: "कीमत",
    metaDescription:
      "MaroPrasang की आसान पे-पर-इवेंट कीमत: 20 क्रेडिट के साथ मुफ़्त शुरू करें, ₹99 प्रति आयोजन से अपग्रेड करें, या ₹999 महीने में बिज़नेस चुनें।",
    eyebrow: "आसान कीमत",
    title: "मेहमान के हिसाब से नहीं, प्रसंग के हिसाब से",
    lead: "मुफ़्त शुरू करें और जश्न बड़ा हो तभी अपग्रेड करें। हर प्लान में एडिटर, मेहमान आयात, मैनुअल WhatsApp शेयरिंग और RSVP ट्रैकिंग शामिल है।",
    compareTitle: "प्लान की तुलना",
    compareLead: "हर प्लान में क्या है, आमने-सामने।",
    compareHead: "प्लान",
    compare: [
      { label: "कीमत", values: ["₹0 हमेशा", "₹99 / आयोजन", "₹299 / आयोजन", "₹999 / महीना"] },
      { label: "शामिल क्रेडिट", values: ["साइनअप पर 20", "60", "200", "1,000"] },
      { label: "प्रति आयोजन मेहमान", values: ["25 तक", "150 तक", "500 तक", "5,000 तक"] },
      { label: "व्यक्तिगत कार्ड", values: ["25", "150", "500", "पूरी टीम के लिए"] },
      { label: "टेम्पलेट", values: ["बेसिक", "एक आयोजन के लिए प्रीमियम", "प्रीमियम शामिल", "प्रीमियम शामिल"] },
      { label: "AI निमंत्रण सूट", values: ["शब्द सुझाव", "शब्द सुझाव", "पूरा सूट", "पूरा सूट"] },
      { label: "एक्सपोर्ट फ़ॉर्मेट", values: ["PNG और JPG", "PDF, PNG और JPG", "PDF, PNG और JPG", "PDF, PNG और JPG"] },
      { label: "टीमें और प्लानर", values: ["—", "—", "—", "✓"] },
    ],
    creditsTitle: "क्रेडिट कैसे काम करते हैं",
    creditsLead: "MaroPrasang में खर्च नापने का एक ही ज़रिया है क्रेडिट। वे किन चीज़ों में लगते हैं, यहाँ देखें।",
    credits: [
      { icon: "✦", title: "जुड़ते ही 20 क्रेडिट", body: "हर नए खाते की शुरुआत 20 क्रेडिट से होती है — बिना कुछ चुकाए एडिटर देखने और अपने पहले कार्ड बनाने के लिए काफ़ी।" },
      { icon: "✎", title: "हर बने कार्ड पर 1 क्रेडिट", body: "आप जो भी व्यक्तिगत कार्ड बनाते हैं, उसका खर्च 1 क्रेडिट है। डिज़ाइन बदलना, टेक्स्ट सुधारना और मेहमान आयात करना हमेशा मुफ़्त है।" },
      { icon: "◆", title: "प्रीमियम टेम्पलेट के एक बार 5 क्रेडिट", body: "प्रीमियम टेम्पलेट से पहली बार आयोजन बनाते समय 5 क्रेडिट लगते हैं। मुफ़्त टेम्पलेट का कोई खर्च नहीं।" },
      { icon: "↺", title: "असफल जनरेशन का क्रेडिट वापस", body: "कार्ड बनने में असफल हो तो उसका क्रेडिट सीधे आपके बैलेंस में लौट आता है। टॉप-अप क्रेडिट की कोई समय-सीमा नहीं।" },
    ],
    faqTitle: "प्लान और भुगतान के बारे में सवाल हैं?",
    faqLead: "रिफ़ंड, टॉप-अप, AI खर्च और अन्य सवालों के जवाब FAQ में हैं।",
    faqCta: "FAQ पढ़ें",
  },

  faq: {
    metaTitle: "FAQ",
    metaDescription:
      "MaroPrasang के आम सवालों के जवाब: WhatsApp शेयरिंग, क्रेडिट और कीमत, मेहमान आयात, RSVP लिंक, भाषाएँ और डेटा गोपनीयता।",
    eyebrow: "FAQ",
    title: "आपके सवालों के जवाब",
    lead: "पहले आयोजन से पहले होस्ट आम तौर पर जो पूछते हैं, वह सब यहाँ है। जवाब न मिले? हमें लिखें — हम हर संदेश का जवाब देते हैं।",
    groups: [
      {
        icon: "➤",
        title: "शुरुआत करना",
        items: [
          { q: "क्या ऐप इंस्टॉल करना पड़ेगा?", a: "नहीं। MaroPrasang आपके फ़ोन, टैबलेट या कंप्यूटर के ब्राउज़र में चलता है। साइन इन करें, आयोजन बनाएँ, और आपका काम आपके खाते में सेव हो जाता है।" },
          {
            q: "पहले निमंत्रण में कितना समय लगता है?",
            a: "ज़्यादातर होस्ट अपना पहला कार्ड दस मिनट से कम में पूरा कर लेते हैं: टेम्पलेट चुनें, कैनवास पर एडिट करें, कुछ मेहमान जोड़ें और बनाएँ। बाकी सूची आप कभी भी लौटकर जोड़ सकते हैं।",
          },
          { q: "क्या भुगतान से पहले आज़मा सकते हैं?", a: "हाँ। हर नए खाते को साइनअप पर 20 मुफ़्त क्रेडिट मिलते हैं, जो आपका पहला आयोजन बनाने और पहले व्यक्तिगत कार्ड तैयार करने के लिए काफ़ी हैं।" },
        ],
      },
      {
        icon: "◆",
        title: "क्रेडिट और भुगतान",
        items: [
          {
            q: "क्रेडिट कैसे काम करते हैं?",
            a: "नए खातों को 20 क्रेडिट मिलते हैं। बने कार्ड का खर्च 1 क्रेडिट, प्रीमियम टेम्पलेट का 5 क्रेडिट है, और इस बिल्ड में AI शब्द सुझाव मुफ़्त हैं। असफल जनरेशन के क्रेडिट अपने आप वापस मिल जाते हैं। आप Billing से टॉप-अप कर सकते हैं।",
          },
          { q: "कार्ड बनने में असफल हो तो क्या होता है?", a: "उस कार्ड का क्रेडिट अपने आप आपके बैलेंस में लौट आता है, इसलिए जो कार्ड आपको नहीं मिला, उसके लिए आपको कभी नहीं चुकाना पड़ता।" },
          {
            q: "इस डेमो में भुगतान कैसे काम करता है?",
            a: "इस डेमो बिल्ड में चेकआउट मॉक मोड में चलता है और कोई असली पैसा नहीं लिया जाता। सर्वर पर सेटअप होने पर लाइव भुगतान Razorpay से होते हैं। प्लान की कीमत और हर प्लान में क्या शामिल है, यह कीमत पेज पर देखें।",
          },
        ],
      },
      {
        icon: "☎",
        title: "मेहमान और WhatsApp",
        items: [
          {
            q: "क्या MaroPrasang मेरी ओर से WhatsApp संदेश भेजता है?",
            a: "डिफ़ॉल्ट रूप से नहीं। शेयरिंग मैनुअल है: हम पहले से भरे संदेश और यूनिक RSVP लिंक के साथ WhatsApp खोलते हैं, और आप डाउनलोड किया कार्ड अटैच करके भेजें दबाते हैं। मैनुअल शेयर “आपने भेजा हुआ दर्ज किया” के रूप में दर्ज होते हैं — कभी प्रोवाइडर द्वारा डिलीवर नहीं। जब कोई बिज़नेस अपना सत्यापित नंबर जोड़ने के लिए तैयार हो, तब के लिए आधिकारिक WhatsApp Cloud API एडाप्टर शामिल है।",
          },
          {
            q: "क्या मैं अपनी मौजूदा मेहमान सूची आयात कर सकता/सकती हूँ?",
            a: "हाँ। .xlsx या .csv फ़ाइल अपलोड करें, नाम, फ़ोन, ईमेल, मेहमान संख्या और समूह जैसे कॉलम मैप करें, फिर जाँचें। गलत और डुप्लिकेट पंक्तियाँ पुष्टि से पहले दिखाई जाती हैं, ताकि आपकी सूची साफ़ रहे।",
          },
          {
            q: "फ़ोन नंबर होने का मतलब क्या मेहमान ने WhatsApp सहमति दी है?",
            a: "नहीं। मेहमान सूची का फ़ोन नंबर कभी WhatsApp सहमति नहीं माना जाता। किसे संदेश भेजना है और कार्ड शेयर करना है, यह आप खुद तय करते हैं, और मेहमान अपने निजी RSVP लिंक से जवाब देते हैं।",
          },
          {
            q: "मेहमान RSVP कैसे देते हैं?",
            a: "हर कार्ड पर एक यूनिक, हस्ताक्षरित RSVP लिंक होता है। मेहमान उसे ब्राउज़र में खोलते हैं, आ रहे हैं या नहीं चुनते हैं, कितने लोग आएँगे लिखते हैं और भेज देते हैं — आपके डैशबोर्ड की गिनती तुरंत अपडेट हो जाती है।",
          },
        ],
      },
      {
        icon: "ⓘ",
        title: "डिज़ाइन, भाषाएँ और गोपनीयता",
        items: [
          { q: "कौन-सी भाषाएँ समर्थित हैं?", a: "English, ગુજરાતી (गुजराती) और हिंदी। आयोजन की जानकारी, RSVP संदेश और शेयर टेक्स्ट हर मेहमान की भाषा के अनुसार होते हैं।" },
          { q: "कार्ड किन फ़ॉर्मेट में एक्सपोर्ट होते हैं?", a: "बने कार्ड PNG, JPG या PDF में एक्सपोर्ट किए जा सकते हैं, ताकि आप उन्हें WhatsApp में अटैच कर सकें, प्रिंट कर सकें या सोशल मीडिया पर शेयर कर सकें।" },
          { q: "क्या मेरा डेटा निजी है?", a: "हर आयोजन, मेहमान सूची और डिज़ाइन सिर्फ़ उसके मालिक को दिखता है। अपलोड की गई फ़ाइलें और बने कार्ड अधिकृत एंडपॉइंट से ही मिलते हैं, और RSVP लिंक पर हस्ताक्षरित टोकन होते हैं।" },
        ],
      },
    ],
    moreTitle: "अब भी कोई सवाल है?",
    moreLead: "हमें संदेश भेजें, हम जवाब देंगे। आपकी जानकारी हम कैसे संभालते हैं, यह गोपनीयता नीति में देखें।",
    emailCta: "सपोर्ट को ईमेल करें",
  },
};

export const PAGES: Record<Lang, PagesCopy> = { en, gu, hi };
