import type { Lang } from "./i18n";

export type LegalSection = { heading: string; body?: string[]; list?: string[] };
export type LegalDoc = { title: string; updated: string; intro: string; sections: LegalSection[] };

/** Contact address shown on the Privacy Policy and Terms & Conditions pages. */
export const LEGAL_EMAIL = "support@maroprasang.in";
export const LEGAL_EMAIL_RAW: Record<Lang, string> = {
  en: "Email: {email}",
  gu: "ઈમેલ: {email}",
  hi: "ईमेल: {email}",
};

export const LEGAL: Record<Lang, { privacy: LegalDoc; terms: LegalDoc }> = {
  /* ============================== ENGLISH ============================== */
  en: {
    privacy: {
      title: "Privacy Policy",
      updated: "Last updated: 22 December 2026",
      intro:
        "This Privacy Policy explains how MaroPrasang (\"we\", \"us\", \"our\") collects, uses, stores and protects personal information when you use the MaroPrasang website and web application (the \"Service\"). Please read it together with our Terms & Conditions. By using the Service you agree to this policy.",
      sections: [
        {
          heading: "1. Who is responsible for your information",
          body: [
            "MaroPrasang operates the Service. For the personal information of your guests, the host (the account holder who creates an event) decides why and how the information is used. We process guest information on the host's behalf and only for the purposes described in this policy.",
            "If you are a guest who submitted an RSVP, please contact the host of the event first for any request about your response. We help hosts respond to such requests.",
          ],
        },
        {
          heading: "2. Information you give us",
          list: [
            "Account details — your full name, email address, mobile number (optional), organisation (optional) and password. Passwords are stored only as a salted scrypt hash and can never be read back.",
            "Preferences — invitation language, display currency, time zone and country code.",
            "Event details — event name, occasion, host name, date and time, venue name and address, Google Maps link, guest limits and RSVP settings.",
            "Guest details — names, mobile numbers, email addresses, allowed guest counts, language, RSVP status, notes and a WhatsApp opt-in flag.",
            "Content — designs, uploaded images and files (such as logos, photos and PDF/JPG/PNG documents), Excel or CSV guest lists, and the invitations and exports you generate.",
            "Payments — the plan you choose, your credit history, payment status and payment reference. Card, UPI and bank details are handled by the payment provider and are never stored by us.",
          ],
        },
        {
          heading: "3. Information collected automatically",
          body: [
            "When you sign in we create a session cookie so that you stay signed in. We also store your language choice in a cookie named mp_lang.",
            "We keep service notifications, a security and activity log (which account performed which action and when) and basic technical logs needed to operate, secure and troubleshoot the Service. We do not use advertising trackers or sell usage data.",
          ],
        },
        {
          heading: "4. RSVP responses from guests",
          body: [
            "Each invitation includes a private RSVP link that contains an unguessable token. We store only a SHA-256 hash of that token, together with its expiry and revocation status. A guest can open the link without creating an account and submit whether they are attending, not attending or yet to decide, the number of guests, and an optional message. The host can see these responses in their dashboard, and links can be revoked by the host at any time.",
          ],
        },
        {
          heading: "5. How we use information",
          list: [
            "To provide and operate the Service — accounts, events, guest lists, personalised card generation, exports and RSVP collection.",
            "To personalise each invitation with the guest's name, allowed guest count and unique RSVP link.",
            "To send you service notifications, such as card generation results or RSVP updates.",
            "To process credit purchases and keep payment records.",
            "To keep the Service secure, prevent fraud, spam and abuse, and enforce our Terms & Conditions.",
            "To provide customer support and respond to your requests.",
            "To meet legal and accounting obligations.",
            "To understand and improve the Service using aggregated information that does not identify any individual.",
          ],
        },
        {
          heading: "6. WhatsApp sharing and consent",
          body: [
            "By default, sharing on WhatsApp is manual. The Service opens WhatsApp with a pre-filled message; you attach the invitation card and press send yourself. We do not access your WhatsApp account, read your chats, or use unofficial WhatsApp automation libraries.",
            "A share that you mark as \"sent\" is recorded as self-reported (user marked sent) and is never shown as delivered by WhatsApp.",
            "If the official Meta WhatsApp Cloud API is enabled for the platform, messages are sent through Meta and delivery status updates (sent, delivered, read) come from Meta and are subject to Meta's own terms and privacy policy.",
            "We never infer WhatsApp opt-in from a phone number. A guest's opt-in flag is set only when the host explicitly marks that guest as opted in.",
          ],
        },
        {
          heading: "7. Cookies we use",
          body: [
            "We use only cookies that are needed to run the Service:",
          ],
          list: [
            "Session cookie — HttpOnly and SameSite=Lax (Secure when the Service is served over https). It keeps you signed in and is removed when you sign out or the session expires.",
            "mp_lang — remembers your language choice (English, ગુજરાતી or हिंदी) for up to one year so pages open in the language you picked.",
            "We do not use advertising, analytics or cross-site tracking cookies.",
          ],
        },
        {
          heading: "8. When we share information",
          body: [
            "We do not sell personal information. We share it only with service providers who help us run the Service, and only as needed:",
          ],
          list: [
            "Hosting and infrastructure providers that store the database and files on our behalf.",
            "Meta (WhatsApp Cloud API), only when the official Cloud API is enabled and a message is sent through it.",
            "Razorpay, only when live payments are enabled, to create payment orders and verify payment signatures.",
            "Authorities or other parties where required by law, or to protect the rights, safety and security of our users and the Service.",
            "A successor entity if the Service is reorganised, merged or sold, subject to this policy.",
          ],
        },
        {
          heading: "9. Where we store information and for how long",
          body: [
            "Information is stored in the database and data folder of the server on which MaroPrasang is hosted (by default a local SQLite database under ./data). Invitation files and exports are stored in the same data area and are served only through authorised endpoints.",
            "We keep your information while your account is active. You can delete events and guests at any time, and revoke RSVP links. When an account or event is deleted, the related information is removed from the active database, and may remain for a limited period in backups and in records we are required to keep by law (for example, payment and tax records).",
          ],
        },
        {
          heading: "10. How we protect information",
          list: [
            "Passwords are hashed with scrypt and never stored or shown in readable form.",
            "Session tokens are stored hashed and sent in HttpOnly, SameSite=Lax cookies.",
            "RSVP tokens are unguessable and only their SHA-256 hash is stored.",
            "Every event, guest, invitation, import, file, campaign and payment route checks ownership or an admin role on the server.",
            "Uploaded files are validated by extension and file signature, stored outside the public web folder and served with safe content types only to authorised users.",
            "Payment and WhatsApp webhook signatures are verified with timing-safe comparison.",
            "Use https and a strong APP_SECRET in production. No method of transmission or storage is completely secure; if you believe your account or data has been compromised, contact us immediately.",
          ],
        },
        {
          heading: "11. Your rights and choices",
          body: [
            "Subject to applicable law, you can ask us to give you access to the information we hold about you, correct it, delete it, restrict or object to its use, or provide it in a portable format. You can withdraw consent at any time, and you can update most information directly in Settings and in your events. To exercise these rights, contact us using the details below; guests should contact the host first. We may need to verify your identity before acting on a request and we aim to respond within 30 days.",
          ],
        },
        {
          heading: "12. Children's privacy",
          body: [
            "The Service is intended for adults aged 18 or above. Hosts are responsible for making sure they have the right to add the details of every guest, including minors, to their guest list. If you believe a child has created an account without authority, contact us and we will take appropriate action.",
          ],
        },
        {
          heading: "13. Changes to this policy",
          body: [
            "We may update this Privacy Policy from time to time. The updated version will be posted on this page with a new \"Last updated\" date. Significant changes will be highlighted in the Service where appropriate. Continued use of the Service after an update means you accept the revised policy.",
          ],
        },
        {
          heading: "14. Contact us",
          body: [
            "For privacy questions or requests, contact the MaroPrasang team at {email}.",
          ],
        },
      ],
    },
    terms: {
      title: "Terms & Conditions",
      updated: "Last updated: 22 December 2026",
      intro:
        "These Terms & Conditions (\"Terms\") govern your access to and use of the MaroPrasang website and web application (the \"Service\"). By creating an account or using the Service you agree to be bound by these Terms. If you do not agree, please do not use the Service.",
      sections: [
        {
          heading: "1. The Service",
          body: [
            "MaroPrasang is an online invitation studio for events. It lets you create personalised invitations in English, ગુજરાતી and हिंदी, import guest lists from Excel or CSV files, generate invitation cards (PDF, JPG and PNG), share them manually on WhatsApp, collect RSVPs and manage credits and payments.",
          ],
        },
        {
          heading: "2. Eligibility and your account",
          list: [
            "You must be at least 18 years old and able to enter into a valid contract to use the Service.",
            "You must give accurate registration details and keep them up to date.",
            "Keep your password confidential. You are responsible for all activity that happens under your account.",
            "Sign-in sessions are personal; do not share your account credentials.",
            "Tell us immediately if you believe your account has been accessed without permission.",
          ],
        },
        {
          heading: "3. Acceptable use",
          body: ["You agree that you will not use the Service to:"],
          list: [
            "Upload or send content that is unlawful, misleading, defamatory, obscene, hateful, harassing or infringes anyone's rights.",
            "Send spam or unsolicited bulk messages, or contact people who have not agreed to receive your invitations.",
            "Break the terms of WhatsApp, Meta or other messaging providers, or use unofficial automation tools, bots or modified apps to send messages.",
            "Add a guest's phone number or email address unless you have a lawful reason and permission to contact them.",
            "Upload viruses, malicious files or content you do not have the rights to use.",
            "Probe, scan, overload or disrupt the Service, or try to access accounts, events or files that do not belong to you.",
            "Copy, resell, rent or sublicense the Service without our written permission.",
          ],
        },
        {
          heading: "4. Hosts' responsibilities for guest data",
          body: [
            "You, as the host, are responsible for how you collect, use and share the personal information of your guests, and for obtaining any consent required by law. You must have the right to add each guest's details to your list. We process guest data on your instructions and only to provide the Service to you.",
            "A guest's WhatsApp opt-in is never inferred from a phone number. You may mark a guest as opted in only when they have genuinely agreed to receive messages from you.",
          ],
        },
        {
          heading: "5. WhatsApp sharing",
          list: [
            "Manual sharing is the default: the Service opens WhatsApp with a pre-filled message and you attach the card and press send yourself. We do not connect to your WhatsApp account and do not send messages on your behalf through your personal WhatsApp.",
            "A share you mark as \"sent\" is self-reported. It is recorded as user marked sent and is never presented as delivered by WhatsApp.",
            "If the official Meta WhatsApp Cloud API is enabled, messages sent through it are also subject to Meta's terms, template approval requirements and pricing. Delivery, read status and message charges depend on Meta and the recipient's device, and are not guaranteed.",
            "You are responsible for the messages you send, the people you send them to and any fees charged by messaging providers or telecom operators.",
          ],
        },
        {
          heading: "6. AI-assisted wording and design suggestions",
          body: [
            "The Service offers suggested wording and colour palettes. In the current version these suggestions come from a rule-based generator built from curated phrase banks and palettes; it is a local, simulated assistant and is not a live third-party AI service. Suggestions are provided for convenience only, may be similar to suggestions given to other users, and do not guarantee originality. Review every card before you share it — you are responsible for the final content, names, dates and spellings.",
          ],
        },
        {
          heading: "7. Credits, plans and payments",
          list: [
            "New accounts receive free welcome credits as shown on the website. Generating an invitation card uses credits as shown on the Billing page at the time (currently one credit per generated card).",
            "Paid plans and credit packs are shown on the Pricing and Billing pages with the price in your display currency. Prices may change, but changes do not affect purchases already completed.",
            "When live payments are enabled, payments are processed by Razorpay. In demo mode, checkout is simulated and no money is charged.",
            "Credits are non-transferable, have no cash value, and can be used only within the Service. Credits you receive as a gift, promotion or bonus may expire or be withdrawn as stated when they are offered.",
            "Applicable taxes, if any, will be shown at checkout or on the invoice.",
          ],
        },
        {
          heading: "8. Refunds",
          body: [
            "Credits that have already been used to generate cards are not refundable. If you were charged twice, charged for a failed payment, or believe a charge is incorrect, contact us within 7 days of the charge and we will investigate and, where the claim is valid, correct or refund it. Demo payments are simulated and carry no monetary value.",
          ],
        },
        {
          heading: "9. Your content and intellectual property",
          body: [
            "You keep ownership of the content you upload or create — designs, uploaded images and files, guest lists and event details. You grant us a limited, non-exclusive licence to host, copy, process and display that content only as needed to provide the Service to you (for example, to generate cards, exports and RSVP links).",
            "You confirm that you have the rights needed to upload the content you provide.",
          ],
        },
        {
          heading: "10. Our intellectual property",
          body: [
            "The Service, including its software, invitation templates, designs, brand name, logo, text and visual style, belongs to MaroPrasang and its licensors and is protected by applicable laws. Templates you use to create invitations may be used for your own events; they may not be resold or offered as a competing service.",
          ],
        },
        {
          heading: "11. Third-party services",
          body: [
            "The Service may link to or use third-party services such as WhatsApp (Meta), Razorpay, Google Maps and hosting providers. They are governed by their own terms and privacy policies. We are not responsible for the availability, content or practices of third-party services.",
          ],
        },
        {
          heading: "12. Availability and changes to the Service",
          body: [
            "We work to keep the Service available and secure, but we do not guarantee uninterrupted or error-free operation. We may perform maintenance, fix bugs, or add, change or remove features from time to time. Where a change materially reduces a paid feature, we will take reasonable steps to inform affected users.",
          ],
        },
        {
          heading: "13. Suspension and termination",
          body: [
            "We may suspend or close an account, or restrict access to the Service, if we reasonably believe these Terms have been broken, if there is fraud, illegal content or spam, or to protect the Service and its users. Platform administrators may suspend accounts from the admin console. You may stop using the Service at any time and ask for your account and data to be deleted.",
          ],
        },
        {
          heading: "14. Disclaimers",
          body: [
            "The Service is provided on an \"as is\" and \"as available\" basis. We do not warrant that invitations will reach every guest, that RSVPs will be received on time, or that the Service will be free from errors. On-device factors such as the recipient's phone, network, browser and WhatsApp settings are outside our control. You are responsible for checking each card before sharing it.",
          ],
        },
        {
          heading: "15. Limitation of liability and indemnity",
          body: [
            "To the maximum extent permitted by law, MaroPrasang is not liable for indirect, incidental, special or consequential losses, or for loss of profits, goodwill or data arising from your use of the Service. Our total liability for any claim is limited to the amount you paid us for the Service in the twelve months before the claim arose.",
            "You agree to indemnify and hold harmless MaroPrasang from claims, losses and costs (including reasonable legal fees) that arise from your content, your guest data, your messages, or your breach of these Terms or of any law.",
          ],
        },
        {
          heading: "16. Governing law and disputes",
          body: [
            "These Terms are governed by the laws of India. Before starting formal proceedings, please contact us so we can try to resolve the issue in good faith. If a dispute cannot be settled amicably, the courts at Ahmedabad, Gujarat, India will have exclusive jurisdiction.",
          ],
        },
        {
          heading: "17. Changes to these Terms",
          body: [
            "We may update these Terms from time to time. The revised version will be posted on this page with a new \"Last updated\" date. Continuing to use the Service after an update means you accept the revised Terms.",
          ],
        },
        {
          heading: "18. Contact us",
          body: [
            "Questions about these Terms? Write to the MaroPrasang team at {email}.",
          ],
        },
      ],
    },
  },

  /* ============================== ગુજરાતી ============================== */
  gu: {
    privacy: {
      title: "ગોપનીયતા નીતિ",
      updated: "છેલ્લે અપડેટ કર્યું: 22 ડિસેમ્બર 2026",
      intro:
        "આ ગોપનીયતા નીતિ સમજાવે છે કે તમે MaroPrasang વેબસાઇટ અને વેબ એપ્લિકેશન (\"સેવા\") નો ઉપયોગ કરો ત્યારે MaroPrasang (\"અમે\", \"અમારું\") કઈ વ્યક્તિગત માહિતી એકત્રિત કરે છે, કેવી રીતે ઉપયોગ કરે છે, સંગ્રહ કરે છે અને સુરક્ષિત રાખે છે. કૃપા કરીને તેને અમારી નિયમો અને શરતો સાથે વાંચો. સેવાનો ઉપયોગ કરીને તમે આ નીતિ સ્વીકારો છો.",
      sections: [
        {
          heading: "1. તમારી માહિતી માટે કોણ જવાબદાર છે",
          body: [
            "MaroPrasang સેવા ચલાવે છે. તમારા મહેમાનોની વ્યક્તિગત માહિતી માટે, યજમાન (ઇવેન્ટ બનાવનાર એકાઉન્ટ ધારક) નક્કી કરે છે કે માહિતીનો ઉપયોગ શા માટે અને કેવી રીતે થાય. અમે મહેમાનની માહિતી યજમાન વતી અને ફક્ત આ નીતિમાં વર્ણવેલા હેતુઓ માટે પ્રક્રિયા કરીએ છીએ.",
            "જો તમે RSVP મોકલનાર મહેમાન છો, તો તમારા જવાબ અંગેની કોઈપણ વિનંતી માટે પહેલાં ઇવેન્ટના યજમાનનો સંપર્ક કરો. અમે યજમાનોને આવી વિનંતીઓનો જવાબ આપવામાં મદદ કરીએ છીએ.",
          ],
        },
        {
          heading: "2. તમે અમને આપેલી માહિતી",
          list: [
            "એકાઉન્ટની વિગતો — તમારું પૂરું નામ, ઈમેલ સરનામું, મોબાઈલ નંબર (વૈકલ્પિક), સંસ્થા (વૈકલ્પિક) અને પાસવર્ડ. પાસવર્ડ ફક્ત salted scrypt હેશ તરીકે સંગ્રહિત થાય છે અને તેને ફરી વાંચી શકાતો નથી.",
            "પસંદગીઓ — આમંત્રણની ભાષા, દર્શાવવાની ચલણ, સમય ઝોન અને દેશ કોડ.",
            "ઇવેન્ટની વિગતો — ઇવેન્ટનું નામ, પ્રસંગ, યજમાનનું નામ, તારીખ અને સમય, સ્થળનું નામ અને સરનામું, Google Maps લિંક, મહેમાન મર્યાદા અને RSVP સેટિંગ્સ.",
            "મહેમાનોની વિગતો — નામ, મોબાઈલ નંબર, ઈમેલ સરનામાં, મંજૂર મહેમાન સંખ્યા, ભાષા, RSVP સ્થિતિ, નોંધ અને WhatsApp ઓપ્ટ-ઇન ફ્લેગ.",
            "સામગ્રી — ડિઝાઇન, અપલોડ કરેલી ઇમેજ અને ફાઇલો (જેમ કે લોગો, ફોટા અને PDF/JPG/PNG દસ્તાવેજો), Excel કે CSV મહેમાન યાદી, અને તમે બનાવેલા આમંત્રણ અને એક્સપોર્ટ.",
            "પેમેન્ટ — તમે પસંદ કરેલો પ્લાન, ક્રેડિટ ઇતિહાસ, પેમેન્ટ સ્થિતિ અને સંદર્ભ. કાર્ડ, UPI અને બેંકની વિગતો પેમેન્ટ પ્રોવાઇડર સંભાળે છે અને અમે તે ક્યારેય સંગ્રહિત કરતા નથી.",
          ],
        },
        {
          heading: "3. આપોઆપ એકત્રિત થતી માહિતી",
          body: [
            "તમે સાઇન ઇન કરો ત્યારે અમે સેશન કૂકી બનાવીએ છીએ જેથી તમે સાઇન ઇન રહો. અમે તમારી ભાષાની પસંદગી mp_lang નામની કૂકીમાં પણ સંગ્રહિત કરીએ છીએ.",
            "અમે સેવા નોટિફિકેશન, સુરક્ષા અને પ્રવૃત્તિ લોગ (કયા એકાઉન્ટે કઈ ક્રિયા ક્યારે કરી) અને સેવા ચલાવવા, સુરક્ષિત રાખવા અને સમસ્યા ઉકેલવા માટે જરૂરી મૂળભૂત ટેક્નિકલ લોગ રાખીએ છીએ. અમે જાહેરાત ટ્રેકરનો ઉપયોગ કરતા નથી કે વપરાશ ડેટા વેચતા નથી.",
          ],
        },
        {
          heading: "4. મહેમાનો તરફથી RSVP જવાબો",
          body: [
            "દરેક આમંત્રણમાં ખાનગી RSVP લિંક હોય છે જેમાં અનુમાન કરી ન શકાય તેવો ટોકન હોય છે. અમે તે ટોકનનો ફક્ત SHA-256 હેશ, તેની સમાપ્તિ અને રદ કરવાની સ્થિતિ સાથે સંગ્રહિત કરીએ છીએ. મહેમાન એકાઉન્ટ બનાવ્યા વિના લિંક ખોલી શકે છે અને જણાવી શકે છે કે તેઓ આવશે, નહીં આવે કે હજી નક્કી નથી, મહેમાનોની સંખ્યા અને વૈકલ્પિક સંદેશ. યજમાન આ જવાબો પોતાના ડેશબોર્ડમાં જોઈ શકે છે અને યજમાન ક્યારેભી લિંક રદ કરી શકે છે.",
          ],
        },
        {
          heading: "5. અમે માહિતીનો ઉપયોગ કેવી રીતે કરીએ છીએ",
          list: [
            "સેવા પૂરી પાડવા અને ચલાવવા માટે — એકાઉન્ટ, ઇવેન્ટ, મહેમાન યાદી, વ્યક્તિગત કાર્ડ બનાવવા, એક્સપોર્ટ અને RSVP એકત્રિત કરવા.",
            "દરેક આમંત્રણને મહેમાનના નામ, મંજૂર મહેમાન સંખ્યા અને અનન્ય RSVP લિંકથી વ્યક્તિગત બનાવવા.",
            "તમને સેવા નોટિફિકેશન મોકલવા, જેમ કે કાર્ડ બનવાનું પરિણામ કે RSVP અપડેટ.",
            "ક્રેડિટ ખરીદી પ્રક્રિયા કરવા અને પેમેન્ટ રેકોર્ડ રાખવા.",
            "સેવાની સુરક્ષા જાળવવા, છેતરપિંડી, સ્પામ અને દુરુપયોગ રોકવા અને અમારી નિયમો અને શરતો લાગુ કરવા.",
            "ગ્રાહક સહાય પૂરી પાડવા અને તમારી વિનંતીઓનો જવાબ આપવા.",
            "કાયદાકીય અને હિસાબી જવાબદારીઓ પૂરી કરવા.",
            "કોઈપણ વ્યક્તિને ઓળખી ન શકે તેવી સામૂહિક માહિતીનો ઉપયોગ કરીને સેવા સમજવા અને સુધારવા.",
          ],
        },
        {
          heading: "6. WhatsApp શેરિંગ અને સંમતિ",
          body: [
            "મૂળભૂત રીતે WhatsApp પર શેરિંગ મેન્યુઅલ છે. સેવા પહેલેથી ભરેલા સંદેશ સાથે WhatsApp ખોલે છે; તમે આમંત્રણ કાર્ડ જોડીને જાતે મોકલો છો. અમે તમારા WhatsApp એકાઉન્ટનો ઉપયોગ કરતા નથી, તમારી ચેટ વાંચતા નથી કે બિનસત્તાવાર WhatsApp ઓટોમેશન લાઇબ્રેરીનો ઉપયોગ કરતા નથી.",
            "તમે \"મોકલ્યું\" તરીકે ચિહ્નિત કરેલું શેરિંગ સ્વયં-જાહેર કરેલું (user marked sent) તરીકે નોંધાય છે અને તેને ક્યારેય WhatsApp દ્વારા ડિલિવર થયું હોવાનું દર્શાવવામાં આવતું નથી.",
            "જો પ્લેટફોર્મ માટે સત્તાવાર Meta WhatsApp Cloud API સક્રિય હોય, તો સંદેશા Meta દ્વારા મોકલાય છે અને ડિલિવરી સ્થિતિ (મોકલાયું, ડિલિવર થયું, વંચાયું) Meta તરફથી આવે છે અને તે Meta ની શરતો અને ગોપનીયતા નીતિને આધીન છે.",
            "અમે મોબાઈલ નંબર પરથી ક્યારેય WhatsApp ઓપ્ટ-ઇન ધારણ કરતા નથી. મહેમાનનો ઓપ્ટ-ઇન ફ્લેગ ફક્ત ત્યારે જ સેટ થાય છે જ્યારે યજમાન તે મહેમાનને સ્પષ્ટપણે ઓપ્ટ-ઇન તરીકે ચિહ્નિત કરે.",
          ],
        },
        {
          heading: "7. અમે વાપરીએ છીએ તે કૂકીઓ",
          body: ["અમે ફક્ત સેવા ચલાવવા માટે જરૂરી કૂકીઓનો ઉપયોગ કરીએ છીએ:"],
          list: [
            "સેશન કૂકી — HttpOnly અને SameSite=Lax (સેવા https પર ચાલે ત્યારે Secure). તે તમને સાઇન ઇન રાખે છે અને સાઇન આઉટ કરવા કે સેશન સમાપ્ત થવા પર દૂર થાય છે.",
            "mp_lang — તમારી ભાષાની પસંદગી (English, ગુજરાતી કે हिंदी) એક વર્ષ સુધી યાદ રાખે છે જેથી પૃષ્ઠો તમે પસંદ કરેલી ભાષામાં ખૂલે.",
            "અમે જાહેરાત, એનાલિટિક્સ કે ક્રોસ-સાઇટ ટ્રેકિંગ કૂકીઓનો ઉપયોગ કરતા નથી.",
          ],
        },
        {
          heading: "8. અમે માહિતી ક્યારે શેર કરીએ છીએ",
          body: ["અમે વ્યક્તિગત માહિતી વેચતા નથી. અમે તેને ફક્ત સેવા ચલાવવામાં મદદ કરતા સેવા પ્રદાતાઓ સાથે અને જરૂર પડે ત્યારે જ શેર કરીએ છીએ:"],
          list: [
            "અમારા વતી ડેટાબેઝ અને ફાઇલો સંગ્રહિત કરતા હોસ્ટિંગ અને ઇન્ફ્રાસ્ટ્રક્ચર પ્રદાતાઓ.",
            "Meta (WhatsApp Cloud API), ફક્ત ત્યારે જ જ્યારે સત્તાવાર Cloud API સક્રિય હોય અને તેના દ્વારા સંદેશ મોકલાય.",
            "Razorpay, ફક્ત ત્યારે જ જ્યારે લાઇવ પેમેન્ટ સક્રિય હોય, પેમેન્ટ ઓર્ડર બનાવવા અને પેમેન્ટ સિગ્નેચર ચકાસવા.",
            "કાયદા દ્વારા જરૂરી હોય ત્યારે સત્તાધિકારીઓ કે અન્ય પક્ષો, અથવા અમારા વપરાશકર્તાઓ અને સેવાના અધિકાર, સલામતી અને સુરક્ષા રક્ષવા.",
            "સેવાનું પુનર્ગઠન, વિલીનીકરણ કે વેચાણ થાય તો અનુગામી સંસ્થા, આ નીતિને આધીન.",
          ],
        },
        {
          heading: "9. અમે માહિતી ક્યાં અને કેટલા સમય સુધી સંગ્રહિત કરીએ છીએ",
          body: [
            "માહિતી તે સર્વરના ડેટાબેઝ અને ડેટા ફોલ્ડરમાં સંગ્રહિત થાય છે જેના પર MaroPrasang હોસ્ટ થયેલું છે (મૂળભૂત રીતે ./data હેઠળનો સ્થાનિક SQLite ડેટાબેઝ). આમંત્રણ ફાઇલો અને એક્સપોર્ટ એ જ ડેટા વિસ્તારમાં સંગ્રહિત થાય છે અને ફક્ત અધિકૃત એન્ડપોઇન્ટ દ્વારા જ પૂરી પડાય છે.",
            "તમારું એકાઉન્ટ સક્રિય હોય ત્યાં સુધી અમે તમારી માહિતી રાખીએ છીએ. તમે ક્યારેભી ઇવેન્ટ અને મહેમાનો ડિલીટ કરી શકો છો અને RSVP લિંક રદ કરી શકો છો. એકાઉન્ટ કે ઇવેન્ટ ડિલીટ થાય ત્યારે સંબંધિત માહિતી સક્રિય ડેટાબેઝમાંથી દૂર થાય છે, અને બેકઅપ તથા કાયદા દ્વારા રાખવા પડતા રેકોર્ડ (જેમ કે પેમેન્ટ અને ટેક્સ રેકોર્ડ) માં મર્યાદિત સમય સુધી રહી શકે છે.",
          ],
        },
        {
          heading: "10. અમે માહિતી કેવી રીતે સુરક્ષિત રાખીએ છીએ",
          list: [
            "પાસવર્ડ scrypt થી હેશ થાય છે અને ક્યારેય વાંચી શકાય તેવા સ્વરૂપમાં સંગ્રહિત કે દર્શાવાતો નથી.",
            "સેશન ટોકન હેશ કરીને સંગ્રહિત થાય છે અને HttpOnly, SameSite=Lax કૂકીમાં મોકલાય છે.",
            "RSVP ટોકન અનુમાન કરી ન શકાય તેવા હોય છે અને ફક્ત તેનો SHA-256 હેશ સંગ્રહિત થાય છે.",
            "દરેક ઇવેન્ટ, મહેમાન, આમંત્રણ, ઇમ્પોર્ટ, ફાઇલ, કેમ્પેઇન અને પેમેન્ટ રૂટ સર્વર પર માલિકી કે એડમિન ભૂમિકા ચકાસે છે.",
            "અપલોડ કરેલી ફાઇલો એક્સટેન્શન અને ફાઇલ સિગ્નેચરથી ચકાસાય છે, પબ્લિક વેબ ફોલ્ડરની બહાર સંગ્રહાય છે અને ફક્ત અધિકૃત વપરાશકર્તાઓને સુરક્ષિત કન્ટેન્ટ પ્રકાર સાથે પૂરી પડાય છે.",
            "પેમેન્ટ અને WhatsApp વેબહૂક સિગ્નેચર timing-safe સરખામણીથી ચકાસાય છે.",
            "પ્રોડક્શનમાં https અને મજબૂત APP_SECRET વાપરો. કોઈપણ ટ્રાન્સમિશન કે સ્ટોરેજ પદ્ધતિ સંપૂર્ણ સુરક્ષિત નથી; જો તમને લાગે કે તમારું એકાઉન્ટ કે ડેટા સાથે ચેડાં થયાં છે તો તરત જ અમારો સંપર્ક કરો.",
          ],
        },
        {
          heading: "11. તમારા અધિકારો અને પસંદગીઓ",
          body: [
            "લાગુ કાયદાને આધીન, તમે અમને કહી શકો છો કે અમારી પાસે તમારી જે માહિતી છે તેની ઍક્સેસ આપો, તેને સુધારો, ડિલીટ કરો, તેના ઉપયોગ પર મર્યાદા મૂકો કે વાંધો લો, અથવા તેને સુવાહ્ય ફોર્મેટમાં આપો. તમે ક્યારેભી સંમતિ પાછી ખેંચી શકો છો અને મોટાભાગની માહિતી સીધી સેટિંગ્સ અને તમારા ઇવેન્ટમાં અપડેટ કરી શકો છો. આ અધિકારોનો ઉપયોગ કરવા નીચેની વિગતોથી અમારો સંપર્ક કરો; મહેમાનોએ પહેલાં યજમાનનો સંપર્ક કરવો. વિનંતી પર કાર્ય કરતા પહેલાં અમને તમારી ઓળખ ચકાસવી પડી શકે છે અને અમે 30 દિવસમાં જવાબ આપવાનો પ્રયાસ કરીએ છીએ.",
          ],
        },
        {
          heading: "12. બાળકોની ગોપનીયતા",
          body: [
            "આ સેવા 18 વર્ષ કે તેથી વધુ ઉંમરના પુખ્ત વ્યક્તિઓ માટે છે. સગીરો સહિત દરેક મહેમાનની વિગતો પોતાની યાદીમાં ઉમેરવાનો અધિકાર છે તેની ખાતરી કરવાની જવાબદારી યજમાનની છે. જો તમને લાગે કે બાળકે અધિકાર વિના એકાઉન્ટ બનાવ્યું છે, તો અમારો સંપર્ક કરો અને અમે યોગ્ય પગલાં લઈશું.",
          ],
        },
        {
          heading: "13. આ નીતિમાં ફેરફાર",
          body: [
            "અમે આ ગોપનીયતા નીતિ સમયાંતરે અપડેટ કરી શકીએ છીએ. અપડેટ કરેલી આવૃત્તિ આ પૃષ્ઠ પર નવી \"છેલ્લે અપડેટ કર્યું\" તારીખ સાથે મૂકવામાં આવશે. જરૂર પડે ત્યાં મહત્વના ફેરફારો સેવામાં દર્શાવવામાં આવશે. અપડેટ પછી સેવાનો ચાલુ ઉપયોગ કરવો એટલે તમે સુધારેલી નીતિ સ્વીકારો છો.",
          ],
        },
        {
          heading: "14. અમારો સંપર્ક કરો",
          body: ["ગોપનીયતા અંગેના પ્રશ્નો કે વિનંતીઓ માટે MaroPrasang ટીમનો {email} પર સંપર્ક કરો."],
        },
      ],
    },
    terms: {
      title: "નિયમો અને શરતો",
      updated: "છેલ્લે અપડેટ કર્યું: 22 ડિસેમ્બર 2026",
      intro:
        "આ નિયમો અને શરતો (\"શરતો\") તમારી MaroPrasang વેબસાઇટ અને વેબ એપ્લિકેશન (\"સેવા\") ની ઍક્સેસ અને ઉપયોગને નિયંત્રિત કરે છે. એકાઉન્ટ બનાવીને કે સેવાનો ઉપયોગ કરીને તમે આ શરતો સ્વીકારો છો. જો તમે સહમત ન હોવ તો કૃપા કરીને સેવાનો ઉપયોગ કરશો નહીં.",
      sections: [
        {
          heading: "1. સેવા વિશે",
          body: [
            "MaroPrasang પ્રસંગો માટેનું ઓનલાઇન આમંત્રણ સ્ટુડિયો છે. તે તમને English, ગુજરાતી અને हिंदीમાં વ્યક્તિગત આમંત્રણ બનાવવા, Excel કે CSV ફાઇલમાંથી મહેમાન યાદી ઇમ્પોર્ટ કરવા, આમંત્રણ કાર્ડ (PDF, JPG અને PNG) બનાવવા, WhatsApp પર મેન્યુઅલી શેર કરવા, RSVP એકત્રિત કરવા અને ક્રેડિટ તથા પેમેન્ટ મેનેજ કરવાની સુવિધા આપે છે.",
          ],
        },
        {
          heading: "2. પાત્રતા અને તમારું એકાઉન્ટ",
          list: [
            "સેવાનો ઉપયોગ કરવા તમારી ઉંમર ઓછામાં ઓછી 18 વર્ષ હોવી જોઈએ અને તમે માન્ય કરાર કરવા સક્ષમ હોવા જોઈએ.",
            "તમારે સાચી નોંધણી વિગતો આપવી અને તેને અદ્યતન રાખવી.",
            "તમારો પાસવર્ડ ગુપ્ત રાખો. તમારા એકાઉન્ટ હેઠળ થતી બધી પ્રવૃત્તિ માટે તમે જવાબદાર છો.",
            "સાઇન-ઇન સેશન વ્યક્તિગત છે; તમારી એકાઉન્ટ લોગિન વિગતો બીજા સાથે શેર કરશો નહીં.",
            "જો તમને લાગે કે તમારા એકાઉન્ટની પરવાનગી વિના ઍક્સેસ થઈ છે તો તરત જ અમને જણાવો.",
          ],
        },
        {
          heading: "3. સ્વીકાર્ય ઉપયોગ",
          body: ["તમે સંમત થાઓ છો કે તમે સેવાનો ઉપયોગ નીચેની બાબતો માટે નહીં કરો:"],
          list: [
            "ગેરકાયદેસર, ગેરમાર્ગે દોરનારી, બદનામ કરનારી, અશ્લીલ, ઘૃણાસ્પદ, ઉપદ્રવી કે કોઈના અધિકારોનું ઉલ્લંઘન કરતી સામગ્રી અપલોડ કે મોકલવી.",
            "સ્પામ કે વિનંતી વગરના સામૂહિક સંદેશા મોકલવા, અથવા જે લોકો તમારા આમંત્રણ સ્વીકારવા સહમત નથી તેમનો સંપર્ક કરવો.",
            "WhatsApp, Meta કે અન્ય મેસેજિંગ પ્રદાતાઓની શરતોનો ભંગ કરવો, અથવા સંદેશા મોકલવા બિનસત્તાવાર ઓટોમેશન ટૂલ્સ, બોટ કે બદલાયેલી એપ્સનો ઉપયોગ કરવો.",
            "કાયદેસર કારણ અને પરવાનગી વિના મહેમાનનો મોબાઈલ નંબર કે ઈમેલ સરનામું ઉમેરવું.",
            "વાઇરસ, હાનિકારક ફાઇલો કે ઉપયોગનો અધિકાર ન હોય તેવી સામગ્રી અપલોડ કરવી.",
            "સેવાની તપાસ, સ્કેન, ઓવરલોડ કે ખલેલ પહોંચાડવી, અથવા તમારા ન હોય તેવા એકાઉન્ટ, ઇવેન્ટ કે ફાઇલોની ઍક્સેસ મેળવવાનો પ્રયાસ કરવો.",
            "અમારી લેખિત પરવાનગી વિના સેવાનું કૉપી કરવી, ફરીથી વેચવી, ભાડે આપવી કે સબલાઇસન્સ આપવી.",
          ],
        },
        {
          heading: "4. મહેમાનોના ડેટા અંગે યજમાનની જવાબદારી",
          body: [
            "યજમાન તરીકે, તમારા મહેમાનોની વ્યક્તિગત માહિતી કેવી રીતે એકત્રિત, ઉપયોગ અને શેર કરો છો અને કાયદા દ્વારા જરૂરી સંમતિ મેળવવી તેની જવાબદારી તમારી છે. દરેક મહેમાનની વિગતો યાદીમાં ઉમેરવાનો અધિકાર તમારી પાસે હોવો જોઈએ. અમે તમારી સૂચનાઓ પ્રમાણે અને ફક્ત તમને સેવા આપવા માટે જ મહેમાન ડેટા પ્રક્રિયા કરીએ છીએ.",
            "મહેમાનનું WhatsApp ઓપ્ટ-ઇન મોબાઈલ નંબર પરથી ક્યારેય ધારણ કરવામાં આવતું નથી. જ્યારે મહેમાને ખરેખર તમારા તરફથી સંદેશા મેળવવા સંમતિ આપી હોય ત્યારે જ તમે તેમને ઓપ્ટ-ઇન તરીકે ચિહ્નિત કરી શકો છો.",
          ],
        },
        {
          heading: "5. WhatsApp શેરિંગ",
          list: [
            "મેન્યુઅલ શેરિંગ મૂળભૂત છે: સેવા પહેલેથી ભરેલા સંદેશ સાથે WhatsApp ખોલે છે અને તમે કાર્ડ જોડીને જાતે મોકલો છો. અમે તમારા WhatsApp એકાઉન્ટ સાથે જોડાતા નથી અને તમારા અંગત WhatsApp દ્વારા તમારા વતી સંદેશા મોકલતા નથી.",
            "તમે \"મોકલ્યું\" તરીકે ચિહ્નિત કરેલું શેરિંગ સ્વયં-જાહેર કરેલું છે. તે user marked sent તરીકે નોંધાય છે અને WhatsApp દ્વારા ડિલિવર થયું હોવાનું ક્યારેય દર્શાવાતું નથી.",
            "જો સત્તાવાર Meta WhatsApp Cloud API સક્રિય હોય, તો તેના દ્વારા મોકલાતા સંદેશા Meta ની શરતો, ટેમ્પલેટ મંજૂરીની જરૂરિયાતો અને કિંમતને પણ આધીન છે. ડિલિવરી, વાંચવાની સ્થિતિ અને સંદેશાનો ખર્ચ Meta અને પ્રાપ્તકર્તાના ઉપકરણ પર આધાર રાખે છે અને તેની ખાતરી નથી.",
            "તમે મોકલેલા સંદેશા, જેમને મોકલો છો તે લોકો અને મેસેજિંગ પ્રદાતા કે ટેલિકોમ ઓપરેટરો દ્વારા લેવાતા કોઈપણ ચાર્જ માટે તમે જવાબદાર છો.",
          ],
        },
        {
          heading: "6. AI-સહાયિત શબ્દરચના અને ડિઝાઇન સૂચનો",
          body: [
            "સેવા સૂચિત શબ્દરચના અને રંગ પેલેટ આપે છે. હાલની આવૃત્તિમાં આ સૂચનો પસંદ કરેલા શબ્દભંડોળ અને પેલેટ પરથી બનેલા નિયમ-આધારિત જનરેટરમાંથી આવે છે; તે સ્થાનિક, સિમ્યુલેટેડ સહાયક છે અને લાઇવ તૃતીય-પક્ષ AI સેવા નથી. સૂચનો ફક્ત સગવડ માટે છે, અન્ય વપરાશકર્તાઓને મળેલા સૂચનો સાથે મળતા આવી શકે છે અને તે મૌલિકતાની ખાતરી આપતા નથી. દરેક કાર્ડ શેર કરતા પહેલાં ચકાસો — અંતિમ સામગ્રી, નામ, તારીખો અને જોડણી માટે તમે જવાબદાર છો.",
          ],
        },
        {
          heading: "7. ક્રેડિટ, પ્લાન અને પેમેન્ટ",
          list: [
            "નવા એકાઉન્ટને વેબસાઇટ પર દર્શાવ્યા પ્રમાણે મફત સ્વાગત ક્રેડિટ મળે છે. આમંત્રણ કાર્ડ બનાવવા માટે બિલિંગ પૃષ્ઠ પર તે સમયે દર્શાવેલા પ્રમાણે ક્રેડિટ વપરાય છે (હાલમાં દરેક બનેલા કાર્ડ માટે એક ક્રેડિટ).",
            "પેઇડ પ્લાન અને ક્રેડિટ પેક કિંમત પૃષ્ઠ અને બિલિંગ પૃષ્ઠ પર તમારી દર્શાવવાની ચલણમાં દર્શાવેલા છે. કિંમતો બદલાઈ શકે છે, પરંતુ ફેરફાર પહેલેથી પૂર્ણ થયેલી ખરીદીને અસર કરતા નથી.",
            "લાઇવ પેમેન્ટ સક્રિય હોય ત્યારે પેમેન્ટ Razorpay દ્વારા પ્રક્રિયા થાય છે. ડેમો મોડમાં ચેકઆઉટ સિમ્યુલેટેડ છે અને કોઈ પૈસા લેવાતા નથી.",
            "ક્રેડિટ ટ્રાન્સફર કરી શકાતી નથી, તેની કોઈ રોકડ કિંમત નથી અને તેનો ઉપયોગ ફક્ત સેવામાં જ થઈ શકે છે. ભેટ, પ્રમોશન કે બોનસ તરીકે મળેલી ક્રેડિટ ઓફર કરતી વખતે જણાવ્યા પ્રમાણે સમાપ્ત થઈ શકે છે કે પાછી લેવાઈ શકે છે.",
            "લાગુ ટેક્સ, જો કોઈ હોય, તો ચેકઆઉટ પર કે ઇન્વોઇસમાં દર્શાવવામાં આવશે.",
          ],
        },
        {
          heading: "8. રિફંડ",
          body: [
            "કાર્ડ બનાવવા માટે વપરાઈ ગયેલી ક્રેડિટ પરત મળતી નથી. જો તમારી પાસેથી બમણો ચાર્જ લેવાયો હોય, નિષ્ફળ પેમેન્ટ માટે ચાર્જ લેવાયો હોય કે કોઈ ચાર્જ ખોટો લાગે તો ચાર્જના 7 દિવસમાં અમારો સંપર્ક કરો; અમે તપાસ કરીશું અને દાવો સાચો હોય તો સુધારો કે રિફંડ કરીશું. ડેમો પેમેન્ટ સિમ્યુલેટેડ છે અને તેની કોઈ નાણાકીય કિંમત નથી.",
          ],
        },
        {
          heading: "9. તમારી સામગ્રી અને બૌદ્ધિક સંપત્તિ",
          body: [
            "તમે અપલોડ કે બનાવેલી સામગ્રી — ડિઝાઇન, અપલોડ કરેલી ઇમેજ અને ફાઇલો, મહેમાન યાદી અને ઇવેન્ટની વિગતો — તેની માલિકી તમારી પાસે રહે છે. તમે અમને મર્યાદિત, બિન-વિશિષ્ટ લાઇસન્સ આપો છો કે અમે તે સામગ્રીનું હોસ્ટિંગ, કૉપી, પ્રક્રિયા અને દર્શાવણી ફક્ત તમને સેવા આપવા માટે જ કરીએ (જેમ કે કાર્ડ, એક્સપોર્ટ અને RSVP લિંક બનાવવા).",
            "તમે ખાતરી આપો છો કે તમે આપેલી સામગ્રી અપલોડ કરવા માટે જરૂરી અધિકારો તમારી પાસે છે.",
          ],
        },
        {
          heading: "10. અમારી બૌદ્ધિક સંપત્તિ",
          body: [
            "સેવા, જેમાં તેનું સોફ્ટવેર, આમંત્રણ ટેમ્પલેટ, ડિઝાઇન, બ્રાન્ડ નામ, લોગો, ટેક્સ્ટ અને વિઝ્યુઅલ શૈલીનો સમાવેશ થાય છે, તે MaroPrasang અને તેના લાઇસન્સધારકોની માલિકી છે અને લાગુ કાયદાઓથી સુરક્ષિત છે. આમંત્રણ બનાવવા વાપરેલા ટેમ્પલેટ તમારા પોતાના પ્રસંગો માટે વાપરી શકાય છે; તે ફરીથી વેચી શકાય નહીં કે સ્પર્ધાત્મક સેવા તરીકે ઓફર કરી શકાય નહીં.",
          ],
        },
        {
          heading: "11. તૃતીય-પક્ષ સેવાઓ",
          body: [
            "સેવા WhatsApp (Meta), Razorpay, Google Maps અને હોસ્ટિંગ પ્રદાતાઓ જેવી તૃતીય-પક્ષ સેવાઓ સાથે લિંક કરી શકે છે કે તેનો ઉપયોગ કરી શકે છે. તે તેમની પોતાની શરતો અને ગોપનીયતા નીતિઓને આધીન છે. તૃતીય-પક્ષ સેવાઓની ઉપલબ્ધતા, સામગ્રી કે પ્રથાઓ માટે અમે જવાબદાર નથી.",
          ],
        },
        {
          heading: "12. ઉપલબ્ધતા અને સેવામાં ફેરફાર",
          body: [
            "અમે સેવા ઉપલબ્ધ અને સુરક્ષિત રાખવા પ્રયત્ન કરીએ છીએ, પરંતુ અવિરત કે ભૂલ-મુક્ત કામગીરીની ખાતરી આપતા નથી. અમે સમયાંતરે જાળવણી કરી શકીએ, બગ ઠીક કરી શકીએ, અથવા સુવિધાઓ ઉમેરી, બદલી કે દૂર કરી શકીએ. કોઈ ફેરફાર પેઇડ સુવિધાને નોંધપાત્ર રીતે ઘટાડે તો અમે અસરગ્રસ્ત વપરાશકર્તાઓને જાણ કરવા વાજબી પગલાં લઈશું.",
          ],
        },
        {
          heading: "13. નિલંબન અને સમાપ્તિ",
          body: [
            "જો અમને વાજબી લાગે કે આ શરતોનો ભંગ થયો છે, છેતરપિંડી, ગેરકાયદેસર સામગ્રી કે સ્પામ છે, અથવા સેવા અને તેના વપરાશકર્તાઓની સુરક્ષા માટે, અમે એકાઉન્ટ નિલંબિત કે બંધ કરી શકીએ છીએ અથવા સેવાની ઍક્સેસ મર્યાદિત કરી શકીએ છીએ. પ્લેટફોર્મ એડમિનિસ્ટ્રેટર એડમિન કન્સોલમાંથી એકાઉન્ટ નિલંબિત કરી શકે છે. તમે ક્યારેભી સેવાનો ઉપયોગ બંધ કરી શકો છો અને તમારું એકાઉન્ટ તથા ડેટા ડિલીટ કરવાની વિનંતી કરી શકો છો.",
          ],
        },
        {
          heading: "14. અસ્વીકરણ",
          body: [
            "સેવા \"જેમ છે તેમ\" અને \"જેમ ઉપલબ્ધ છે તેમ\" આધારે પૂરી પડાય છે. અમે ખાતરી આપતા નથી કે આમંત્રણ દરેક મહેમાન સુધી પહોંચશે, RSVP સમયસર મળશે, અથવા સેવા ભૂલો વિનાની રહેશે. પ્રાપ્તકર્તાના ફોન, નેટવર્ક, બ્રાઉઝર અને WhatsApp સેટિંગ્સ જેવા પરિબળો અમારા નિયંત્રણ બહાર છે. દરેક કાર્ડ શેર કરતા પહેલાં ચકાસવાની જવાબદારી તમારી છે.",
          ],
        },
        {
          heading: "15. જવાબદારીની મર્યાદા અને વળતર",
          body: [
            "કાયદા દ્વારા મંજૂર મહત્તમ મર્યાદા સુધી, MaroPrasang સેવાના તમારા ઉપયોગથી થતા પરોક્ષ, આકસ્મિક, ખાસ કે પરિણામી નુકસાન, અથવા નફા, ગુડવિલ કે ડેટાના નુકસાન માટે જવાબદાર નથી. કોઈપણ દાવા માટે અમારી કુલ જવાબદારી દાવો ઊભો થયો તે પહેલાંના બાર મહિનામાં તમે સેવા માટે અમને ચૂકવેલી રકમ સુધી મર્યાદિત છે.",
            "તમારી સામગ્રી, તમારા મહેમાન ડેટા, તમારા સંદેશા, અથવા આ શરતો કે કોઈપણ કાયદાના ભંગથી ઊભા થતા દાવા, નુકસાન અને ખર્ચ (વાજબી કાનૂની ફી સહિત) સામે તમે MaroPrasang ને વળતર આપવા અને નિર્દોષ રાખવા સંમત થાઓ છો.",
          ],
        },
        {
          heading: "16. લાગુ કાયદો અને વિવાદ",
          body: [
            "આ શરતો ભારતના કાયદાઓથી નિયંત્રિત છે. ઔપચારિક કાર્યવાહી શરૂ કરતા પહેલાં કૃપા કરીને અમારો સંપર્ક કરો જેથી અમે સદ્ભાવપૂર્વક મુદ્દો ઉકેલવાનો પ્રયાસ કરી શકીએ. જો વિવાદ સૌહાર્દપૂર્વક ઉકેલાય નહીં, તો અમદાવાદ, ગુજરાત, ભારતની અદાલતોને વિશિષ્ટ અધિકારક્ષેત્ર રહેશે.",
          ],
        },
        {
          heading: "17. આ શરતોમાં ફેરફાર",
          body: [
            "અમે આ શરતો સમયાંતરે અપડેટ કરી શકીએ છીએ. સુધારેલી આવૃત્તિ આ પૃષ્ઠ પર નવી \"છેલ્લે અપડેટ કર્યું\" તારીખ સાથે મૂકવામાં આવશે. અપડેટ પછી સેવાનો ચાલુ ઉપયોગ કરવો એટલે તમે સુધારેલી શરતો સ્વીકારો છો.",
          ],
        },
        {
          heading: "18. અમારો સંપર્ક કરો",
          body: ["આ શરતો અંગે પ્રશ્નો છે? MaroPrasang ટીમને {email} પર લખો."],
        },
      ],
    },
  },

  /* ============================== हिंदी ============================== */
  hi: {
    privacy: {
      title: "गोपनीयता नीति",
      updated: "अंतिम अपडेट: 22 दिसंबर 2026",
      intro:
        "यह गोपनीयता नीति बताती है कि जब आप MaroPrasang वेबसाइट और वेब एप्लिकेशन (\"सेवा\") का उपयोग करते हैं, तो MaroPrasang (\"हम\", \"हमारा\") व्यक्तिगत जानकारी कैसे एकत्र, उपयोग, संग्रहीत और सुरक्षित करता है। कृपया इसे हमारे नियम एवं शर्तों के साथ पढ़ें। सेवा का उपयोग करके आप इस नीति से सहमत होते हैं।",
      sections: [
        {
          heading: "1. आपकी जानकारी के लिए कौन ज़िम्मेदार है",
          body: [
            "MaroPrasang सेवा संचालित करता है। आपके मेहमानों की व्यक्तिगत जानकारी के लिए, मेज़बान (इवेंट बनाने वाला खाताधारक) तय करता है कि जानकारी का उपयोग क्यों और कैसे होगा। हम मेहमान की जानकारी मेज़बान की ओर से और केवल इस नीति में बताए उद्देश्यों के लिए ही प्रोसेस करते हैं।",
            "यदि आप RSVP भेजने वाले मेहमान हैं, तो अपने जवाब से जुड़े किसी भी अनुरोध के लिए पहले इवेंट के मेज़बान से संपर्क करें। हम मेज़बानों को ऐसे अनुरोधों का जवाब देने में मदद करते हैं।",
          ],
        },
        {
          heading: "2. आपके द्वारा दी गई जानकारी",
          list: [
            "खाते का विवरण — आपका पूरा नाम, ईमेल पता, मोबाइल नंबर (वैकल्पिक), संस्था (वैकल्पिक) और पासवर्ड। पासवर्ड केवल salted scrypt हैश के रूप में संग्रहीत होता है और उसे वापस पढ़ा नहीं जा सकता।",
            "प्राथमिकताएँ — निमंत्रण की भाषा, प्रदर्शन मुद्रा, समय क्षेत्र और देश कोड।",
            "इवेंट का विवरण — इवेंट का नाम, अवसर, मेज़बान का नाम, तारीख और समय, स्थान का नाम और पता, Google Maps लिंक, मेहमान सीमा और RSVP सेटिंग्स।",
            "मेहमानों का विवरण — नाम, मोबाइल नंबर, ईमेल पते, अनुमत मेहमान संख्या, भाषा, RSVP स्थिति, नोट्स और WhatsApp ऑप्ट-इन फ़्लैग।",
            "सामग्री — डिज़ाइन, अपलोड की गई इमेज और फ़ाइलें (जैसे लोगो, फ़ोटो और PDF/JPG/PNG दस्तावेज़), Excel या CSV मेहमान सूची, और आपके बनाए निमंत्रण व एक्सपोर्ट।",
            "भुगतान — आपका चुना प्लान, क्रेडिट इतिहास, भुगतान स्थिति और भुगतान संदर्भ। कार्ड, UPI और बैंक विवरण भुगतान प्रदाता संभालता है और हम उन्हें कभी संग्रहीत नहीं करते।",
          ],
        },
        {
          heading: "3. स्वतः एकत्र की जाने वाली जानकारी",
          body: [
            "साइन इन करने पर हम एक सत्र कुकी बनाते हैं ताकि आप साइन इन रहें। हम आपकी भाषा का चयन mp_lang नाम की कुकी में भी संग्रहीत करते हैं।",
            "हम सेवा सूचनाएँ, सुरक्षा और गतिविधि लॉग (किस खाते ने कौन-सी कार्रवाई कब की) और सेवा चलाने, सुरक्षित रखने व समस्या सुलझाने के लिए ज़रूरी बुनियादी तकनीकी लॉग रखते हैं। हम विज्ञापन ट्रैकर का उपयोग नहीं करते और उपयोग डेटा नहीं बेचते।",
          ],
        },
        {
          heading: "4. मेहमानों से RSVP जवाब",
          body: [
            "हर निमंत्रण में एक निजी RSVP लिंक होता है जिसमें अनुमान न लगाया जा सकने वाला टोकन होता है। हम उस टोकन का केवल SHA-256 हैश, उसकी समाप्ति और रद्द करने की स्थिति के साथ संग्रहीत करते हैं। मेहमान खाता बनाए बिना लिंक खोल सकता है और बता सकता है कि वे आएँगे, नहीं आएँगे या अभी तय नहीं किया, मेहमानों की संख्या और वैकल्पिक संदेश। मेज़बान ये जवाब अपने डैशबोर्ड में देख सकता है और कभी भी लिंक रद्द कर सकता है।",
          ],
        },
        {
          heading: "5. हम जानकारी का उपयोग कैसे करते हैं",
          list: [
            "सेवा प्रदान करने और चलाने के लिए — खाते, इवेंट, मेहमान सूची, व्यक्तिगत कार्ड बनाना, एक्सपोर्ट और RSVP एकत्र करना।",
            "हर निमंत्रण को मेहमान के नाम, अनुमत मेहमान संख्या और अनोखे RSVP लिंक से व्यक्तिगत बनाने के लिए।",
            "आपको सेवा सूचनाएँ भेजने के लिए, जैसे कार्ड बनने का परिणाम या RSVP अपडेट।",
            "क्रेडिट खरीद प्रोसेस करने और भुगतान रिकॉर्ड रखने के लिए।",
            "सेवा सुरक्षित रखने, धोखाधड़ी, स्पैम और दुरुपयोग रोकने और हमारे नियम एवं शर्तें लागू करने के लिए।",
            "ग्राहक सहायता देने और आपके अनुरोधों का जवाब देने के लिए।",
            "कानूनी और लेखा दायित्व पूरे करने के लिए।",
            "किसी व्यक्ति की पहचान उजागर न करने वाली समग्र जानकारी का उपयोग कर सेवा को समझने और सुधारने के लिए।",
          ],
        },
        {
          heading: "6. WhatsApp शेयरिंग और सहमति",
          body: [
            "डिफ़ॉल्ट रूप से WhatsApp पर शेयरिंग मैनुअल है। सेवा पहले से भरा संदेश लेकर WhatsApp खोलती है; आप निमंत्रण कार्ड जोड़कर खुद भेजते हैं। हम आपके WhatsApp खाते का उपयोग नहीं करते, आपकी चैट नहीं पढ़ते और अनौपचारिक WhatsApp ऑटोमेशन लाइब्रेरी का उपयोग नहीं करते।",
            "आपके द्वारा \"भेजा गया\" चिह्नित शेयर स्व-घोषित (user marked sent) के रूप में दर्ज होता है और उसे कभी WhatsApp द्वारा डिलीवर बताया नहीं जाता।",
            "यदि प्लेटफ़ॉर्म के लिए आधिकारिक Meta WhatsApp Cloud API सक्षम है, तो संदेश Meta के ज़रिए भेजे जाते हैं और डिलीवरी स्थिति (भेजा गया, डिलीवर हुआ, पढ़ा गया) Meta से आती है और Meta की शर्तों व गोपनीयता नीति के अधीन है।",
            "हम मोबाइल नंबर से कभी WhatsApp ऑप्ट-इन नहीं मान लेते। मेहमान का ऑप्ट-इन फ़्लैग केवल तब सेट होता है जब मेज़बान उस मेहमान को स्पष्ट रूप से ऑप्ट-इन चिह्नित करता है।",
          ],
        },
        {
          heading: "7. हमारे द्वारा उपयोग की जाने वाली कुकीज़",
          body: ["हम केवल सेवा चलाने के लिए ज़रूरी कुकीज़ का उपयोग करते हैं:"],
          list: [
            "सत्र कुकी — HttpOnly और SameSite=Lax (सेवा https पर होने पर Secure)। यह आपको साइन इन रखती है और साइन आउट या सत्र समाप्त होने पर हट जाती है।",
            "mp_lang — आपकी भाषा का चयन (English, ગુજરાતી या हिंदी) एक वर्ष तक याद रखती है ताकि पेज आपकी चुनी भाषा में खुलें।",
            "हम विज्ञापन, एनालिटिक्स या क्रॉस-साइट ट्रैकिंग कुकीज़ का उपयोग नहीं करते।",
          ],
        },
        {
          heading: "8. हम जानकारी कब साझा करते हैं",
          body: ["हम व्यक्तिगत जानकारी नहीं बेचते। हम इसे केवल सेवा चलाने में मदद करने वाले सेवा प्रदाताओं के साथ और ज़रूरत के अनुसार ही साझा करते हैं:"],
          list: [
            "हमारी ओर से डेटाबेस और फ़ाइलें संग्रहीत करने वाले होस्टिंग और इंफ़्रास्ट्रक्चर प्रदाता।",
            "Meta (WhatsApp Cloud API), केवल तब जब आधिकारिक Cloud API सक्षम हो और उसके ज़रिए संदेश भेजा जाए।",
            "Razorpay, केवल तब जब लाइव भुगतान सक्षम हों, भुगतान ऑर्डर बनाने और भुगतान हस्ताक्षर जाँचने के लिए।",
            "कानून द्वारा आवश्यक होने पर अधिकारियों या अन्य पक्षों के साथ, या हमारे उपयोगकर्ताओं व सेवा के अधिकार, सुरक्षा की रक्षा के लिए।",
            "सेवा के पुनर्गठन, विलय या बिक्री होने पर उत्तराधिकारी संस्था के साथ, इस नीति के अधीन।",
          ],
        },
        {
          heading: "9. हम जानकारी कहाँ और कितने समय तक संग्रहीत करते हैं",
          body: [
            "जानकारी उस सर्वर के डेटाबेस और डेटा फ़ोल्डर में संग्रहीत होती है जिस पर MaroPrasang होस्ट है (डिफ़ॉल्ट रूप से ./data के अंदर स्थानीय SQLite डेटाबेस)। निमंत्रण फ़ाइलें और एक्सपोर्ट उसी डेटा क्षेत्र में संग्रहीत होते हैं और केवल अधिकृत एंडपॉइंट के ज़रिए ही परोसे जाते हैं।",
            "जब तक आपका खाता सक्रिय है, हम आपकी जानकारी रखते हैं। आप कभी भी इवेंट और मेहमान हटा सकते हैं और RSVP लिंक रद्द कर सकते हैं। खाता या इवेंट हटने पर संबंधित जानकारी सक्रिय डेटाबेस से हटा दी जाती है, और बैकअप तथा कानून द्वारा रखे जाने वाले रिकॉर्ड (जैसे भुगतान और कर रिकॉर्ड) में सीमित समय तक रह सकती है।",
          ],
        },
        {
          heading: "10. हम जानकारी की सुरक्षा कैसे करते हैं",
          list: [
            "पासवर्ड scrypt से हैश होते हैं और कभी पढ़ने योग्य रूप में संग्रहीत या दिखाए नहीं जाते।",
            "सत्र टोकन हैश करके संग्रहीत होते हैं और HttpOnly, SameSite=Lax कुकीज़ में भेजे जाते हैं।",
            "RSVP टोकन अनुमान न लगाए जा सकने वाले होते हैं और केवल उनका SHA-256 हैश संग्रहीत होता है।",
            "हर इवेंट, मेहमान, निमंत्रण, इम्पोर्ट, फ़ाइल, कैंपेन और भुगतान रूट सर्वर पर स्वामित्व या एडमिन भूमिका जाँचता है।",
            "अपलोड की गई फ़ाइलें एक्सटेंशन और फ़ाइल हस्ताक्षर से जाँची जाती हैं, सार्वजनिक वेब फ़ोल्डर के बाहर संग्रहीत होती हैं और केवल अधिकृत उपयोगकर्ताओं को सुरक्षित कंटेंट प्रकार के साथ परोसी जाती हैं।",
            "भुगतान और WhatsApp वेबहुक हस्ताक्षर timing-safe तुलना से जाँचे जाते हैं।",
            "प्रोडक्शन में https और मज़बूत APP_SECRET का उपयोग करें। संचरण या संग्रहण का कोई भी तरीका पूरी तरह सुरक्षित नहीं है; यदि आपको लगे कि आपके खाते या डेटा से छेड़छाड़ हुई है तो तुरंत हमसे संपर्क करें।",
          ],
        },
        {
          heading: "11. आपके अधिकार और विकल्प",
          body: [
            "लागू कानून के अधीन, आप हमसे कह सकते हैं कि हमारे पास आपकी जो जानकारी है उसकी पहुँच दें, उसे सुधारें, हटाएँ, उसके उपयोग पर रोक लगाएँ या आपत्ति दर्ज करें, या उसे पोर्टेबल प्रारूप में दें। आप कभी भी सहमति वापस ले सकते हैं और अधिकांश जानकारी सीधे सेटिंग्स और अपने इवेंट में अपडेट कर सकते हैं। इन अधिकारों का उपयोग करने के लिए नीचे दिए विवरण से हमसे संपर्क करें; मेहमानों को पहले मेज़बान से संपर्क करना चाहिए। अनुरोध पर कार्रवाई से पहले हमें आपकी पहचान जाँचनी पड़ सकती है और हम 30 दिनों में जवाब देने का प्रयास करते हैं।",
          ],
        },
        {
          heading: "12. बच्चों की गोपनीयता",
          body: [
            "यह सेवा 18 वर्ष या उससे अधिक आयु के वयस्कों के लिए है। नाबालिगों सहित हर मेहमान का विवरण अपनी सूची में जोड़ने का अधिकार है, यह सुनिश्चित करना मेज़बान की ज़िम्मेदारी है। यदि आपको लगे कि किसी बच्चे ने बिना अधिकार खाता बनाया है, तो हमसे संपर्क करें और हम उचित कार्रवाई करेंगे।",
          ],
        },
        {
          heading: "13. इस नीति में बदलाव",
          body: [
            "हम समय-समय पर इस गोपनीयता नीति को अपडेट कर सकते हैं। अपडेट किया गया संस्करण इस पेज पर नई \"अंतिम अपडेट\" तारीख के साथ प्रकाशित होगा। जहाँ उचित हो, महत्वपूर्ण बदलावों को सेवा में उजागर किया जाएगा। अपडेट के बाद सेवा का जारी उपयोग आपकी संशोधित नीति से सहमति माना जाएगा।",
          ],
        },
        {
          heading: "14. हमसे संपर्क करें",
          body: ["गोपनीयता संबंधी सवाल या अनुरोध के लिए MaroPrasang टीम से {email} पर संपर्क करें।"],
        },
      ],
    },
    terms: {
      title: "नियम एवं शर्तें",
      updated: "अंतिम अपडेट: 22 दिसंबर 2026",
      intro:
        "ये नियम एवं शर्तें (\"शर्तें\") MaroPrasang वेबसाइट और वेब एप्लिकेशन (\"सेवा\") तक आपकी पहुँच और उपयोग को नियंत्रित करती हैं। खाता बनाकर या सेवा का उपयोग करके आप इन शर्तों से बाध्य होने पर सहमत होते हैं। यदि आप सहमत नहीं हैं, तो कृपया सेवा का उपयोग न करें।",
      sections: [
        {
          heading: "1. सेवा के बारे में",
          body: [
            "MaroPrasang इवेंट के लिए ऑनलाइन निमंत्रण स्टूडियो है। यह आपको English, ગુજરાતી और हिंदी में व्यक्तिगत निमंत्रण बनाने, Excel या CSV फ़ाइल से मेहमान सूची इम्पोर्ट करने, निमंत्रण कार्ड (PDF, JPG और PNG) बनाने, WhatsApp पर मैनुअल रूप से शेयर करने, RSVP एकत्र करने और क्रेडिट व भुगतान प्रबंधित करने की सुविधा देता है।",
          ],
        },
        {
          heading: "2. पात्रता और आपका खाता",
          list: [
            "सेवा का उपयोग करने के लिए आपकी आयु कम से कम 18 वर्ष होनी चाहिए और आप वैध अनुबंध करने में सक्षम होने चाहिए।",
            "आपको सही पंजीकरण विवरण देना और उन्हें अद्यतन रखना होगा।",
            "अपना पासवर्ड गोपनीय रखें। अपने खाते के अंतर्गत होने वाली सभी गतिविधियों के लिए आप ज़िम्मेदार हैं।",
            "साइन-इन सत्र व्यक्तिगत होते हैं; अपने खाते की लॉगिन जानकारी किसी के साथ साझा न करें।",
            "यदि आपको लगे कि आपके खाते तक बिना अनुमति पहुँच बनी है तो तुरंत हमें बताएँ।",
          ],
        },
        {
          heading: "3. स्वीकार्य उपयोग",
          body: ["आप सहमत होते हैं कि आप सेवा का उपयोग निम्नलिखित के लिए नहीं करेंगे:"],
          list: [
            "गैरकानूनी, भ्रामक, मानहानिकारक, अश्लील, घृणित, उत्पीड़क या किसी के अधिकारों का उल्लंघन करने वाली सामग्री अपलोड या भेजना।",
            "स्पैम या बिना अनुरोध के थोक संदेश भेजना, या उन लोगों से संपर्क करना जिन्होंने आपके निमंत्रण स्वीकार करने पर सहमति नहीं दी है।",
            "WhatsApp, Meta या अन्य मैसेजिंग प्रदाताओं की शर्तों का उल्लंघन करना, या संदेश भेजने के लिए अनौपचारिक ऑटोमेशन टूल, बॉट या संशोधित ऐप का उपयोग करना।",
            "कानूनी कारण और अनुमति के बिना मेहमान का मोबाइल नंबर या ईमेल पता जोड़ना।",
            "वायरस, हानिकारक फ़ाइलें या ऐसी सामग्री अपलोड करना जिसके उपयोग का अधिकार आपके पास नहीं है।",
            "सेवा की जाँच, स्कैन, ओवरलोड या बाधा डालना, या अपने न होने वाले खाते, इवेंट या फ़ाइलों तक पहुँचने का प्रयास करना।",
            "हमारी लिखित अनुमति के बिना सेवा की प्रतिलिपि बनाना, पुनः बेचना, किराए पर देना या सबलाइसेंस देना।",
          ],
        },
        {
          heading: "4. मेहमान डेटा के लिए मेज़बान की ज़िम्मेदारी",
          body: [
            "मेज़बान के रूप में, अपने मेहमानों की व्यक्तिगत जानकारी कैसे एकत्र, उपयोग और साझा करते हैं और कानून द्वारा आवश्यक सहमति प्राप्त करना आपकी ज़िम्मेदारी है। हर मेहमान का विवरण अपनी सूची में जोड़ने का अधिकार आपके पास होना चाहिए। हम आपके निर्देशों पर और केवल आपको सेवा देने के लिए मेहमान डेटा प्रोसेस करते हैं।",
            "मेहमान का WhatsApp ऑप्ट-इन मोबाइल नंबर से कभी नहीं माना जाता। आप किसी मेहमान को केवल तब ऑप्ट-इन चिह्नित कर सकते हैं जब उन्होंने वास्तव में आपसे संदेश पाने की सहमति दी हो।",
          ],
        },
        {
          heading: "5. WhatsApp शेयरिंग",
          list: [
            "मैनुअल शेयरिंग डिफ़ॉल्ट है: सेवा पहले से भरा संदेश लेकर WhatsApp खोलती है और आप कार्ड जोड़कर खुद भेजते हैं। हम आपके WhatsApp खाते से नहीं जुड़ते और आपके निजी WhatsApp से आपकी ओर से संदेश नहीं भेजते।",
            "आपके द्वारा \"भेजा गया\" चिह्नित शेयर स्व-घोषित है। यह user marked sent के रूप में दर्ज होता है और इसे कभी WhatsApp द्वारा डिलीवर नहीं दिखाया जाता।",
            "यदि आधिकारिक Meta WhatsApp Cloud API सक्षम है, तो उसके ज़रिए भेजे गए संदेश Meta की शर्तों, टेम्पलेट अनुमोदन आवश्यकताओं और मूल्य निर्धारण के भी अधीन हैं। डिलीवरी, पढ़े जाने की स्थिति और संदेश शुल्क Meta तथा प्राप्तकर्ता के डिवाइस पर निर्भर करते हैं और उनकी गारंटी नहीं है।",
            "आपके भेजे संदेश, जिन्हें आप भेजते हैं वे लोग और मैसेजिंग प्रदाताओं या टेलीकॉम ऑपरेटरों द्वारा लिए जाने वाले किसी भी शुल्क के लिए आप ज़िम्मेदार हैं।",
          ],
        },
        {
          heading: "6. AI-सहायित शब्द और डिज़ाइन सुझाव",
          body: [
            "सेवा सुझाए गए शब्द और रंग पैलेट देती है। वर्तमान संस्करण में ये सुझाव चुने हुए वाक्यांश भंडार और पैलेट से बने नियम-आधारित जनरेटर से आते हैं; यह एक स्थानीय, सिम्युलेटेड सहायक है और लाइव तृतीय-पक्ष AI सेवा नहीं है। सुझाव केवल सुविधा के लिए हैं, अन्य उपयोगकर्ताओं को मिले सुझावों जैसे हो सकते हैं और मौलिकता की गारंटी नहीं देते। हर कार्ड शेयर करने से पहले जाँचें — अंतिम सामग्री, नाम, तारीखों और वर्तनी के लिए आप ज़िम्मेदार हैं।",
          ],
        },
        {
          heading: "7. क्रेडिट, प्लान और भुगतान",
          list: [
            "नए खातों को वेबसाइट पर दिखाए अनुसार मुफ़्त स्वागत क्रेडिट मिलते हैं। निमंत्रण कार्ड बनाने में उस समय बिलिंग पेज पर दिखाए अनुसार क्रेडिट लगते हैं (वर्तमान में प्रति बनाए गए कार्ड एक क्रेडिट)।",
            "पेड प्लान और क्रेडिट पैक की कीमतें प्राइसिंग और बिलिंग पेज पर आपकी प्रदर्शन मुद्रा में दिखाई जाती हैं। कीमतें बदल सकती हैं, पर बदलाव पहले से पूरी हुई खरीद पर लागू नहीं होते।",
            "लाइव भुगतान सक्षम होने पर भुगतान Razorpay द्वारा प्रोसेस होते हैं। डेमो मोड में चेकआउट सिम्युलेटेड है और कोई पैसा नहीं लिया जाता।",
            "क्रेडिट हस्तांतरित नहीं किए जा सकते, उनका कोई नकद मूल्य नहीं है और उनका उपयोग केवल सेवा में ही हो सकता है। उपहार, प्रमोशन या बोनस के रूप में मिले क्रेडिट ऑफ़र के समय बताए अनुसार समाप्त या वापस लिए जा सकते हैं।",
            "लागू कर, यदि कोई हो, चेकआउट पर या इनवॉइस में दिखाया जाएगा।",
          ],
        },
        {
          heading: "8. रिफंड",
          body: [
            "कार्ड बनाने में पहले ही उपयोग किए गए क्रेडिट वापस नहीं होते। यदि आपसे दोहरा शुल्क लिया गया, असफल भुगतान पर शुल्क लिया गया या कोई शुल्क गलत लगे, तो शुल्क के 7 दिनों के भीतर हमसे संपर्क करें; हम जाँच करेंगे और दावा सही होने पर सुधार या रिफंड करेंगे। डेमो भुगतान सिम्युलेटेड हैं और उनका कोई मौद्रिक मूल्य नहीं है।",
          ],
        },
        {
          heading: "9. आपकी सामग्री और बौद्धिक संपदा",
          body: [
            "आपके द्वारा अपलोड या बनाई गई सामग्री — डिज़ाइन, अपलोड की गई इमेज और फ़ाइलें, मेहमान सूची और इवेंट विवरण — का स्वामित्व आपके पास रहता है। आप हमें सीमित, गैर-विशिष्ट लाइसेंस देते हैं कि हम उस सामग्री की होस्टिंग, प्रतिलिपि, प्रोसेसिंग और प्रदर्शन केवल आपको सेवा देने के लिए करें (जैसे कार्ड, एक्सपोर्ट और RSVP लिंक बनाना)।",
            "आप पुष्टि करते हैं कि आपके पास दी गई सामग्री अपलोड करने के लिए आवश्यक अधिकार हैं।",
          ],
        },
        {
          heading: "10. हमारी बौद्धिक संपदा",
          body: [
            "सेवा, जिसमें उसका सॉफ़्टवेयर, निमंत्रण टेम्पलेट, डिज़ाइन, ब्रांड नाम, लोगो, टेक्स्ट और विज़ुअल शैली शामिल हैं, MaroPrasang और उसके लाइसेंसधारकों की संपत्ति है और लागू कानूनों से संरक्षित है। निमंत्रण बनाने के लिए उपयोग किए गए टेम्पलेट आपके अपने इवेंट के लिए उपयोग किए जा सकते हैं; उन्हें पुनः बेचा या प्रतिस्पर्धी सेवा के रूप में पेश नहीं किया जा सकता।",
          ],
        },
        {
          heading: "11. तृतीय-पक्ष सेवाएँ",
          body: [
            "सेवा WhatsApp (Meta), Razorpay, Google Maps और होस्टिंग प्रदाताओं जैसी तृतीय-पक्ष सेवाओं से लिंक या उपयोग कर सकती है। वे अपनी शर्तों और गोपनीयता नीतियों के अधीन हैं। तृतीय-पक्ष सेवाओं की उपलब्धता, सामग्री या प्रथाओं के लिए हम ज़िम्मेदार नहीं हैं।",
          ],
        },
        {
          heading: "12. उपलब्धता और सेवा में बदलाव",
          body: [
            "हम सेवा को उपलब्ध और सुरक्षित रखने का प्रयास करते हैं, पर निर्बाध या त्रुटि-मुक्त संचालन की गारंटी नहीं देते। हम समय-समय पर रखरखाव कर सकते हैं, बग ठीक कर सकते हैं, या सुविधाएँ जोड़, बदल या हटा सकते हैं। कोई बदलाव किसी पेड सुविधा को काफ़ी कम करे तो हम प्रभावित उपयोगकर्ताओं को सूचित करने के उचित कदम उठाएँगे।",
          ],
        },
        {
          heading: "13. निलंबन और समाप्ति",
          body: [
            "यदि हमें उचित रूप से लगे कि इन शर्तों का उल्लंघन हुआ है, धोखाधड़ी, गैरकानूनी सामग्री या स्पैम है, या सेवा व उसके उपयोगकर्ताओं की सुरक्षा के लिए, हम खाता निलंबित या बंद कर सकते हैं या सेवा तक पहुँच सीमित कर सकते हैं। प्लेटफ़ॉर्म एडमिनिस्ट्रेटर एडमिन कंसोल से खाते निलंबित कर सकते हैं। आप कभी भी सेवा का उपयोग बंद कर सकते हैं और अपने खाते तथा डेटा को हटाने का अनुरोध कर सकते हैं।",
          ],
        },
        {
          heading: "14. अस्वीकरण",
          body: [
            "सेवा \"जैसी है वैसी\" और \"जैसी उपलब्ध है वैसी\" आधार पर प्रदान की जाती है। हम गारंटी नहीं देते कि निमंत्रण हर मेहमान तक पहुँचेंगे, RSVP समय पर मिलेंगे, या सेवा त्रुटियों से मुक्त रहेगी। प्राप्तकर्ता का फ़ोन, नेटवर्क, ब्राउज़र और WhatsApp सेटिंग्स जैसे कारक हमारे नियंत्रण से बाहर हैं। हर कार्ड शेयर करने से पहले उसे जाँचना आपकी ज़िम्मेदारी है।",
          ],
        },
        {
          heading: "15. दायित्व की सीमा और क्षतिपूर्ति",
          body: [
            "कानून द्वारा अनुमत अधिकतम सीमा तक, MaroPrasang सेवा के आपके उपयोग से होने वाले अप्रत्यक्ष, आकस्मिक, विशेष या परिणामी नुकसान, या लाभ, सद्भावना या डेटा के नुकसान के लिए उत्तरदायी नहीं है। किसी भी दावे के लिए हमारा कुल दायित्व दावा उठने से पहले के बारह महीनों में आपके द्वारा सेवा के लिए हमें भुगतान की गई राशि तक सीमित है।",
            "आपकी सामग्री, आपके मेहमान डेटा, आपके संदेश, या इन शर्तों या किसी कानून के आपके उल्लंघन से उठने वाले दावों, नुकसान और खर्चों (उचित कानूनी शुल्क सहित) से MaroPrasang को क्षतिपूर्ति देने और सुरक्षित रखने पर आप सहमत हैं।",
          ],
        },
        {
          heading: "16. लागू कानून और विवाद",
          body: [
            "ये शर्तें भारत के कानूनों द्वारा शासित हैं। औपचारिक कार्यवाही शुरू करने से पहले कृपया हमसे संपर्क करें ताकि हम सद्भावपूर्वक मामला सुलझाने का प्रयास कर सकें। यदि विवाद सौहार्दपूर्वक हल न हो, तो अहमदाबाद, गुजरात, भारत के न्यायालयों को अनन्य क्षेत्राधिकार होगा।",
          ],
        },
        {
          heading: "17. इन शर्तों में बदलाव",
          body: [
            "हम समय-समय पर इन शर्तों को अपडेट कर सकते हैं। संशोधित संस्करण इस पेज पर नई \"अंतिम अपडेट\" तारीख के साथ प्रकाशित होगा। अपडेट के बाद सेवा का जारी उपयोग आपकी संशोधित शर्तों से सहमति माना जाएगा।",
          ],
        },
        {
          heading: "18. हमसे संपर्क करें",
          body: ["इन शर्तों के बारे में सवाल हैं? MaroPrasang टीम को {email} पर लिखें।"],
        },
      ],
    },
  },
};
