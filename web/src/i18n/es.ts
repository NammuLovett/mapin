/**
 * Textos en español. Es el diccionario de referencia: `en.ts` debe tener las mismas claves
 * (lo comprueba TypeScript). Ningún texto visible se escribe directamente en los componentes.
 */
export const es = {
  meta: {
    landingTitle: "Mapin Ceuta · Tu ciudad, completada",
    landingDescription:
      "Mapa ilustrado de Ceuta hecho por gente de aquí. Consigue sellos visitando murallas, miradores y sabores, y completa tu ciudad barrio a barrio.",
    loginTitle: "Entrar · Mapin",
    loginDescription: "Guarda tus sellos de Mapin con tu correo. Sin contraseñas.",
    privacyTitle: "Privacidad · Mapin",
    privacyDescription: "Qué datos usa Mapin, para qué y cómo decides sobre ellos.",
    legalTitle: "Aviso legal · Mapin",
    legalDescription: "Datos del titular de Mapin y condiciones de uso.",
  },
  common: {
    skipToContent: "Saltar al contenido",
    brand: "Mapin",
    logoSlot: "Logo de Mapin",
    languageLabel: "Idioma",
    otherLanguageName: "English",
    otherLanguageShort: "EN",
    openApp: "Abrir el mapa",
    login: "Entrar",
    draftNotice: "Borrador pendiente de revisión legal.",
  },
  landing: {
    title: "Ceuta se colecciona.",
    lead: "Un mapa de Ceuta hecho por gente de aquí. Cada sitio que visitas te da un sello y cada barrio que completas te sube de nivel.",
    ctaPrimary: "Abrir el mapa de Ceuta",
    ctaSecondary: "Ya tengo sellos",
    ctaNote: "Gratis y sin cuenta",
    demo: {
      title: "Cartilla de Ceuta",
      progress: "{done} de {total} barrios",
      stamp: "Sella el Monte Hacho",
      undo: "Quitar el sello",
      stamped: "Monte Hacho sellado. Así se va llenando la cartilla.",
      note: "En la calle, el sello solo llega si de verdad estás allí.",
      cityWord: "Ceuta",
      neighborhoods: ["Centro", "Puerto", "Monte Hacho", "Campo exterior"],
    },
    howTitle: "Cómo se juega",
    steps: [
      { title: "Busca el cartel", text: "Monumentos, miradores y bares tienen su QR de Mapin. Si no lo ves, vale el GPS al llegar." },
      { title: "Consigue el sello", text: "Un sello por sitio y sin trampas: solo cuenta si has estado." },
      { title: "Completa el barrio", text: "Centro, Monte Hacho, el Puerto… Cada barrio entero te sube de nivel." },
    ],
    stepNotes: ["junto a la puerta", "¡pum!", "y a por el siguiente"],
    levelsTitle: "De Turista a Caballa de honor",
    levelsLead: "Subes completando barrios y retos, no acumulando visitas. Cada nivel desbloquea algo útil.",
    levels: [
      { name: "Turista", text: "Tu primer sello." },
      { name: "Explorador", text: "Un barrio completo y dos barrios pisados." },
      { name: "Vecino", text: "Puedes proponer sitios y tu recomendación cuenta." },
      { name: "Caballa de honor", text: "Casi toda Ceuta. Creas colecciones." },
    ],
    principlesTitle: "Las reglas de la casa",
    principles: [
      { title: "Nadie paga por salir en el mapa", text: "Los sitios los elige gente de aquí, no la publicidad." },
      { title: "Solo recomendamos", text: "Sin estrellas ni críticas. Si un sitio no nos gusta, no sale." },
      { title: "Tus datos, tu decisión", text: "Los sellos funcionan sin analizar tu uso. Para eso te pedimos permiso aparte." },
    ],
    citiesTitle: "¿Gestionas un destino?",
    citiesText:
      "Mapin lleva a la gente a barrios y sitios menos visitados y te cuenta qué rutas funcionan, con datos agregados y anónimos.",
    citiesCta: "Escríbenos",
    nextCity: "Después de Ceuta, Jerez.",
  },
  footer: {
    legal: "Aviso legal",
    privacy: "Privacidad",
    weatherCredit: "Tiempo: Fuente: AEMET",
    mapCredit: "Mapa: © OpenStreetMap, OpenFreeMap",
  },
  login: {
    title: "Guarda tus sellos",
    lead: "Te mandamos un enlace a tu correo. Sin contraseñas.",
    leadFromNeighborhood: "¡Has completado un barrio! Crea tu cuenta para no perder tus sellos si cambias de móvil.",
    emailLabel: "Correo electrónico",
    emailHint: "Solo lo usamos para que entres y para avisos de tu cuenta.",
    submit: "Enviarme el enlace",
    submitting: "Enviando…",
    sentTitle: "Revisa tu correo",
    sentText: "Te hemos enviado un enlace a {email}. Ábrelo en este mismo móvil para entrar.",
    sentKeepsStamps: "Tus sellos de este móvil se quedan en tu cuenta.",
    errorInvalidEmail: "Escribe un correo válido, por ejemplo nombre@correo.com.",
    errorGeneric: "No hemos podido enviar el enlace. Prueba otra vez en un momento.",
    errorRateLimit: "Has pedido varios enlaces seguidos. Espera un minuto y prueba otra vez.",
    demoNotice: "Modo demo: no se envía ningún correo de verdad.",
    privacyBasic:
      "Responsable: el titular de Mapin. Finalidad: darte acceso y guardar tus sellos. Puedes acceder, corregir y borrar tus datos. Más información en",
    privacyLink: "la política de privacidad",
    consentLegend: "Opcional",
    consentLabel:
      "Acepto que Mapin analice mi uso (qué sitios visito y cuándo) para mejorar la app y elaborar estadísticas para destinos. Puedo retirarlo cuando quiera.",
    consentHelp: "Si no lo marcas, todo funciona igual.",
    continueWithout: "Seguir sin cuenta",
  },
  consent: {
    title: "Tus preferencias de datos",
    lead: "Los sellos y tu progreso funcionan siempre. Esto es solo para el análisis de uso.",
    profilingLabel: "Análisis de mi uso",
    profilingHelp:
      "Qué sitios visitas y cuándo, para mejorar Mapin y hacer estadísticas agregadas para destinos. Nunca se vende tu identidad.",
    on: "Activado",
    off: "Desactivado",
    save: "Guardar",
    saved: "Preferencias guardadas.",
    needsSession: "Consigue tu primer sello o entra con tu correo para guardar tus preferencias.",
    deleteTitle: "Borrar mi cuenta",
    deleteText: "Se borran tus sellos, tu progreso y tus preferencias. No se puede deshacer.",
    deleteButton: "Borrar mi cuenta y mis datos",
    deleteConfirm: "Escribe BORRAR para confirmar",
    deleteConfirmWord: "BORRAR",
    deleted: "Tu cuenta y tus datos se han borrado.",
    error: "No se ha podido guardar. Prueba otra vez.",
  },
  privacy: {
    title: "Política de privacidad",
    updated: "Última actualización: 12 de diciembre de 2026",
    sections: [
      {
        title: "Quién es el responsable",
        body: ["Mapin es un proyecto de una persona física. Sus datos están en el aviso legal."],
      },
      {
        title: "Qué datos usamos y para qué",
        body: [
          "Sellos y progreso: qué sitios has sellado y cuándo. Hacen falta para que la app funcione (ejecución del servicio que pides).",
          "Correo electrónico, solo si creas una cuenta: para que entres y para avisos de la cuenta.",
          "Ubicación: solo en el momento en que pulsas «¡Estoy aquí!», para comprobar que estás en el sitio. No la guardamos de forma continua ni la seguimos en segundo plano.",
          "Análisis de uso, solo si lo aceptas aparte: patrones de visita para mejorar Mapin y elaborar estadísticas agregadas y anónimas para destinos turísticos. Puedes retirarlo cuando quieras sin perder nada.",
        ],
      },
      {
        title: "Con quién se comparten",
        body: [
          "Con los proveedores que alojan Mapin (Supabase para la base de datos y Vercel para la web), como encargados del tratamiento.",
          "Los destinos solo reciben datos agregados y anónimos, nunca tu identidad.",
        ],
      },
      {
        title: "Cookies y almacenamiento",
        body: [
          "Mapin solo usa almacenamiento imprescindible para mantener tu sesión y tu cartilla. No usamos cookies de publicidad ni de analítica de terceros.",
        ],
      },
      {
        title: "Tus derechos",
        body: [
          "Puedes acceder a tus datos, corregirlos, borrarlos, limitar su uso, oponerte y llevártelos. Escríbenos al correo del aviso legal.",
          "Puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).",
          "Mapin es para mayores de 14 años.",
        ],
      },
    ],
  },
  legal: {
    title: "Aviso legal",
    intro: "En cumplimiento de la Ley 34/2002 de servicios de la sociedad de la información (LSSI-CE):",
    ownerLabel: "Titular",
    taxIdLabel: "NIF",
    addressLabel: "Domicilio",
    emailLabel: "Correo",
    usageTitle: "Uso",
    usage:
      "Los contenidos de Mapin son orientativos. Comprueba horarios y accesos antes de ir. Los sitios no pagan por aparecer.",
  },
  auth: {
    checking: "Comprobando tu enlace…",
    failed: "El enlace no es válido o ha caducado. Pide otro desde «Entrar».",
  },
  app: {
    createAccountAfterNeighborhood: "Crea tu cuenta para no perder tus sellos",
  },
};

export type Dictionary = typeof es;
