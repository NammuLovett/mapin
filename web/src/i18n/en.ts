import type { Dictionary } from "./es";

export const en: Dictionary = {
  meta: {
    landingTitle: "Mapin Ceuta · Your city, completed",
    landingDescription:
      "An illustrated map of Ceuta made by locals. Collect stamps at walls, viewpoints and local flavours, and complete the city one neighbourhood at a time.",
    loginTitle: "Sign in · Mapin",
    loginDescription: "Keep your Mapin stamps with your email. No passwords.",
    privacyTitle: "Privacy · Mapin",
    privacyDescription: "What data Mapin uses, why, and how you stay in control.",
    legalTitle: "Legal notice · Mapin",
    legalDescription: "Who runs Mapin and terms of use.",
  },
  common: {
    skipToContent: "Skip to content",
    brand: "Mapin",
    logoSlot: "Mapin logo",
    languageLabel: "Language",
    otherLanguageName: "Español",
    otherLanguageShort: "ES",
    openApp: "Open the map",
    login: "Sign in",
    draftNotice: "Draft pending legal review.",
  },
  landing: {
    eyebrow: "Pilot in Ceuta",
    title: "Your city, completed.",
    lead: "The illustrated map made by locals that fills in with every place you visit. Scan the QR, get the stamp and complete the city one neighbourhood at a time.",
    ctaPrimary: "Start in Ceuta",
    ctaSecondary: "I already have stamps: sign in",
    ctaNote: "Free, no account needed. Your stamps stay on this phone until you choose to create one.",
    howTitle: "How it works",
    steps: [
      { title: "Find the sign", text: "Monuments, viewpoints and bars with a Mapin QR code. GPS works too when you arrive." },
      { title: "Get the stamp", text: "One stamp per place, no cheating: it only counts if you were really there." },
      { title: "Complete the neighbourhood", text: "Centro, Monte Hacho, the Port… Every full neighbourhood levels you up." },
    ],
    levelsTitle: "From Tourist to Caballa de honor",
    levelsLead: "You level up by completing neighbourhoods and challenges, not by piling up check-ins. Each level unlocks something useful.",
    levels: [
      { name: "Tourist", text: "Your first stamp." },
      { name: "Explorer", text: "One full neighbourhood and two visited." },
      { name: "Neighbour", text: "You can suggest places and your recommendation counts." },
      { name: "Caballa de honor", text: "Almost all of Ceuta. You create collections." },
    ],
    principlesTitle: "Made by locals",
    principles: [
      { title: "Nobody pays to be on the map", text: "Places are chosen by locals, not by advertising." },
      { title: "We only recommend", text: "No stars, no bad reviews. If we don't like a place, it isn't there." },
      { title: "Your data, your call", text: "Stamps work without analysing your activity. We ask for that separately." },
    ],
    citiesTitle: "Do you manage a destination?",
    citiesText:
      "Mapin moves people towards lesser-visited neighbourhoods and places, and shows you which routes work, with aggregated and anonymous data.",
    citiesCta: "Get in touch",
  },
  footer: {
    legal: "Legal notice",
    privacy: "Privacy",
    weatherCredit: "Weather: Source: AEMET",
    mapCredit: "Map: © OpenStreetMap, OpenFreeMap",
  },
  login: {
    title: "Keep your stamps",
    lead: "We'll email you a link. No passwords.",
    leadFromNeighborhood: "You completed a neighbourhood! Create your account so you don't lose your stamps if you switch phones.",
    emailLabel: "Email",
    emailHint: "We only use it to sign you in and for account notices.",
    submit: "Email me the link",
    submitting: "Sending…",
    sentTitle: "Check your email",
    sentText: "We sent a link to {email}. Open it on this same phone to sign in.",
    sentKeepsStamps: "The stamps on this phone stay in your account.",
    errorInvalidEmail: "Enter a valid email, for example name@email.com.",
    errorGeneric: "We couldn't send the link. Please try again in a moment.",
    errorRateLimit: "You've asked for several links in a row. Wait a minute and try again.",
    demoNotice: "Demo mode: no real email is sent.",
    privacyBasic:
      "Controller: the owner of Mapin. Purpose: to give you access and keep your stamps. You can access, correct and delete your data. More information in",
    privacyLink: "the privacy policy",
    consentLegend: "Optional",
    consentLabel:
      "I agree that Mapin may analyse my activity (which places I visit and when) to improve the app and produce statistics for destinations. I can withdraw this at any time.",
    consentHelp: "If you leave it unticked, everything works the same.",
    continueWithout: "Continue without an account",
  },
  consent: {
    title: "Your data preferences",
    lead: "Stamps and progress always work. This is only about activity analysis.",
    profilingLabel: "Analyse my activity",
    profilingHelp:
      "Which places you visit and when, to improve Mapin and build aggregated statistics for destinations. Your identity is never sold.",
    on: "On",
    off: "Off",
    save: "Save",
    saved: "Preferences saved.",
    needsSession: "Get your first stamp or sign in with your email to save your preferences.",
    deleteTitle: "Delete my account",
    deleteText: "Your stamps, progress and preferences will be deleted. This can't be undone.",
    deleteButton: "Delete my account and data",
    deleteConfirm: "Type DELETE to confirm",
    deleteConfirmWord: "DELETE",
    deleted: "Your account and data have been deleted.",
    error: "Couldn't save. Please try again.",
  },
  privacy: {
    title: "Privacy policy",
    updated: "Last updated: 12 December 2026",
    sections: [
      {
        title: "Who is responsible",
        body: ["Mapin is run by an individual. Their details are in the legal notice."],
      },
      {
        title: "What data we use and why",
        body: [
          "Stamps and progress: which places you stamped and when. Needed for the app to work (performance of the service you request).",
          "Email, only if you create an account: to sign you in and for account notices.",
          "Location: only at the moment you tap “I'm here!”, to check you are at the place. We don't store it continuously or track you in the background.",
          "Activity analysis, only if you accept it separately: visit patterns to improve Mapin and to build aggregated, anonymous statistics for tourism destinations. You can withdraw it at any time without losing anything.",
        ],
      },
      {
        title: "Who we share it with",
        body: [
          "The providers that host Mapin (Supabase for the database and Vercel for the website), as processors.",
          "Destinations only receive aggregated, anonymous data, never your identity.",
        ],
      },
      {
        title: "Cookies and storage",
        body: [
          "Mapin only uses storage that is strictly necessary to keep your session and stamp card. We use no third-party advertising or analytics cookies.",
        ],
      },
      {
        title: "Your rights",
        body: [
          "You can access, correct, delete, restrict, object to and take away your data. Email us at the address in the legal notice.",
          "You can complain to the Spanish Data Protection Agency (aepd.es).",
          "Mapin is for people aged 14 and over.",
        ],
      },
    ],
  },
  legal: {
    title: "Legal notice",
    intro: "In accordance with Spanish Law 34/2002 on information society services (LSSI-CE):",
    ownerLabel: "Owner",
    taxIdLabel: "Tax ID",
    addressLabel: "Address",
    emailLabel: "Email",
    usageTitle: "Use",
    usage:
      "Mapin content is for guidance only. Check opening times and access before you go. Places do not pay to appear.",
  },
  auth: {
    checking: "Checking your link…",
    failed: "This link is invalid or has expired. Ask for a new one from “Sign in”.",
  },
  app: {
    createAccountAfterNeighborhood: "Create your account so you don't lose your stamps",
  },
};
