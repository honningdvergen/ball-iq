// Spanish club pages — PILOT (one page: Boca Juniors).
//
// WHY THIS EXISTS
//
// Wave L put five South American clubs in the bank. Their fans search in
// Spanish: a Boca supporter types "quiz de Boca Juniors" and finds nothing of
// ours, because every page we have is in English. That is the strongest
// localisation case we have — and, importantly, the OPPOSITE of the US one we
// killed on 2026-07-29, where the search language was already English and the
// premise turned out to be false. Here the language genuinely differs.
//
// This is deliberately ONE page. Prove a Spanish page ranks and converts before
// building seventy of them.
//
// ── THE QUESTIONS ARE TRANSLATIONS, NOT NEW WRITING ──────────────────────────
//
// Every entry below carries `id`, the id of the English question in
// src/questions.js it was translated from. That is not decoration:
//
//   1. It means this file asserts NO new facts. Each fact already passed the
//      three-stage forge (generate → examiner → skeptic) as an English
//      question. Translating preserves the fact; it cannot invent one. The
//      ZERO ERROR bar is met by construction rather than by another audit.
//   2. gen-seo-pages.mjs checks every id still resolves in the bank and throws
//      if one does not. So a future bank edit that deletes or re-ids a Boca
//      question fails the build instead of silently leaving this page quoting
//      something that no longer exists.
//
// If you correct an English question, correct its translation here in the same
// change. The id is the link between them.
//
// Spanish register: neutral-but-Rioplatense where the club's own vocabulary
// demands it (Superclásico, La Bombonera, el Xeneize, banda amarilla). Football
// terms follow Argentine usage — "arquero" not "portero", "técnico" not
// "entrenador" — because the audience this page is for says it that way.

// ⚠️ THE ENGINE STRINGS ARE PENINSULAR; THESE FIVE PAGES ARE NOT.
// scripts/seo/bq-i18n.mjs is peninsular Spanish because 8 of the 16 /es/ clubs are
// Spanish. Boca, River, Racing, Independiente and San Lorenzo are written in
// Rioplatense — "¿Cuánto sabés de Racing?", "Jugá", "Demostralo", "acá" — so the
// engine around that prose was saying "Copia tu puntuación" and "Supéralo".
// Only the keys that differ; the rest are identical in every Spanish register
// ("tu" is the possessive in all of them, and "Ya jugaste" is shared by vos and tú).
//
// ⚠️ MOST BUTTONS ARE INFINITIVES (Siguiente, Ver, Compartir, Descargar, Seguir)
// and infinitive buttons are normal in Argentina — turning them into "Jugá"/"Seguí"
// would be a design change, not a register fix. The only two true tú-imperatives in
// the set are the ones flipped here. "no la pierdas" (dayKeep) is already correct:
// negative commands with vos take the tú-subjunctive.
const ES_AR = {
  allDone: "Esas son todas las preguntas de {name} que tenemos acá — mañana, en otro orden.",
  namePrompt: "¿Agregar tu nombre a la tarjeta de puntaje? (opcional)",
  copyPrompt: "Copiá tu puntaje",
  shareTxt: "Mi Ball IQ de {name} es {iq} — {tier} ({sc}/{n}). Superalo.",
  tiers: ["De paso", "Hincha", "Socio", "Local y visitante", "Historiador del club", "Leyenda del club"],
};

// ⚠️ SAME MECHANISM, MEXICAN REGISTER, for Club América, Chivas and Cruz Azul.
// Far fewer differences than Rioplatense: Mexican Spanish shares tuteo and "aquí"
// with Spain, so only the vocabulary moves. Every imperative in the set was checked
// one by one and none needed changing.
const ES_MX = {
  namePrompt: "¿Agregar tu nombre a la tarjeta de puntuación? (opcional)",
  earlier: "hoy más temprano {sc} de {n}, IQ {iq}",
  tiers: ["De paso", "Aficionado", "De la porra", "De local y de visita", "Historiador del club", "Leyenda del club"],
};

export const CLUBS_ES = [
  {
    club: 'Boca Juniors',          // must match the `club` field in src/questions.js
    slug: 'boca-juniors',          // shared with the English page: /quiz/boca-juniors/
    i18n: ES_AR,
    lang: 'es',
    name: 'Boca Juniors',
    h1: 'Quiz de Boca Juniors',
    title: 'Quiz de Boca Juniors — Trivia de La Bombonera | Ball IQ',
    description:
      'Quiz gratis de Boca Juniors con respuestas explicadas: Riquelme, la era Bianchi, cuatro Libertadores en una década y el Superclásico.',
    // Hero copy.
    kind: 'Quiz de club',
    statLine: 'Gratis · Preguntas de Boca con respuestas explicadas · sin registro',
    playLabel: 'Jugar el quiz',
    intro: [
      'Ningún club del mundo suena como Boca Juniors. La Bombonera no aplaude: late. Este quiz gratuito está hecho para los que saben por qué, y recorre todo el arco moderno del Xeneize — la era de Carlos Bianchi que dejó cuatro Copas Libertadores en ocho temporadas, Juan Román Riquelme como el último gran enganche, las Intercontinentales de 2000 y 2003 ante Real Madrid y Milan, y el Superclásico que paraliza a un país.',
      'Las preguntas se ponen difíciles de verdad. Donde la historia de Boca está en disputa — y hay tramos que lo están, incluido el resultado de la final de 2012, que fuentes serias reportan de dos maneras distintas — preferimos dejar la pregunta afuera antes que elegir un bando. Sale publicado lo que se puede verificar.',
      'Cada respuesta del set de Boca trae una explicación escrita, así que una respuesta errada igual te enseña algo sobre cómo Boca ganó lo que ganó.',
    ],
    faq: [
      {
        q: '¿El quiz de Boca Juniors es gratis?',
        a: 'Sí. Se juega acá mismo en el navegador, sin registro y sin descargar nada. Todas las preguntas de esta página son gratuitas.',
      },
      {
        q: '¿Qué temas cubre?',
        a: 'Historia del club, la era Bianchi, las Libertadores de 2000, 2001, 2003 y 2007, las Intercontinentales ante Real Madrid y Milan, Riquelme, Palermo, Tevez, el Superclásico y los récords del club. Va de fácil a realmente difícil.',
      },
      {
        q: '¿De dónde salen las preguntas?',
        a: 'Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale.',
      },
      {
        // The honest disclosure. It is also the single most useful thing this
        // pilot can measure: if people bounce here, the answer to "should we
        // localise?" is "not until the app is localised too".
        q: '¿La aplicación Ball IQ está en español?',
        a: 'Todavía no: esta página está en español, pero la app está en inglés. Estamos midiendo el interés antes de traducirla — si llegaste hasta acá, ya nos estás ayudando a decidirlo.',
      },
    ],
    // ── Taster: 10 questions, tappable in the hero ────────────────────────────
    taster: [
      { id: 'q_2044e1', q: '¿En qué ciudad tiene su sede Boca Juniors?', o: ['Rosario', 'Córdoba', 'Buenos Aires', 'La Plata'], a: 2, hint: 'Su cancha está en un barrio portuario y obrero del sur de la capital argentina, cerca de la desembocadura del Riachuelo.' },
      { id: 'q_6b43ae', q: 'Boca disputa el Superclásico, el clásico más feroz del fútbol argentino, ¿contra qué club?', o: ['Independiente', 'River Plate', 'Racing Club', 'San Lorenzo'], a: 1, hint: 'Los dos clubes nacieron alrededor del barrio de La Boca antes de que el rival se mudara al norte, a Núñez; el partido encabeza casi siempre las listas de los clásicos más intensos del mundo.' },
      // `en` because the answer is translated prose, not a proper noun — see
      // the answer-key guard in gen-seo-pages.mjs. It is the tripwire that
      // fires if the English answer is ever reworded.
      { id: 'q_b84bda', en: 'Blue with a yellow band', q: '¿Cuáles son los colores tradicionales de Boca Juniors?', o: ['Azul con banda amarilla', 'Rojo y blanco a rayas', 'Blanco y negro a rayas', 'Todo blanco'], a: 0, hint: 'La banda horizontal sobre una camiseta oscura es una de las más reconocibles del fútbol, y el club usa alguna versión de ella desde principios del siglo XX.' },
      { id: 'q_1b9a6a', q: '¿Qué número 10 se convirtió en el ídolo moderno de Boca, ganando la Libertadores en 2000, 2001 y 2007?', o: ['Pablo Aimar', 'Juan Román Riquelme', 'Ariel Ortega', "Andrés D'Alessandro"], a: 1, hint: 'Entre sus dos etapas en Boca pasó cinco años en España, y fue elegido Futbolista Sudamericano del Año en 2001.' },
      { id: 'q_40804a', q: '¿Qué leyenda argentina volvió a Boca Juniors en 1995 y terminó ahí su carrera como jugador?', o: ['Diego Maradona', 'Gabriel Batistuta', 'Ariel Ortega', 'Hernán Crespo'], a: 0, hint: 'Tras un paso por Newell’s Old Boys y una suspensión de 15 meses por doping, siguió jugando en La Bombonera hasta 1997 — una segunda etapa después de la primera, en 1981-82.' },
      { id: 'q_7826d7', q: 'Boca le ganó 2-1 en Tokio a un gigante europeo para quedarse con la Intercontinental de 2000. ¿A cuál?', o: ['Bayern Múnich', 'Manchester United', 'Juventus', 'Real Madrid'], a: 3, hint: 'Roberto Carlos descontó para el campeón de Europa, pero Boca ya había marcado dos veces en los primeros seis minutos.' },
      { id: 'q_2b7c8d', q: '¿Qué delantero surgió en Boca a principios de los 2000 antes de jugar en West Ham, Manchester United y Manchester City?', o: ['Sergio Agüero', 'Javier Saviola', 'Carlos Tevez', 'Ángel Di María'], a: 2, hint: 'Fue Futbolista Sudamericano del Año tres años seguidos desde 2003, y volvió a Boca dos veces más, en 2015 y 2018.' },
      { id: 'q_ab95c1', q: '¿Qué técnico dirigió la época dorada de Boca, ganando la Libertadores en 2000, 2001 y 2003?', o: ['Alfio Basile', 'Carlos Bianchi', 'Miguel Ángel Russo', 'Julio César Falcioni'], a: 1, hint: 'Apodado “El Virrey”, ya había ganado la edición de 1994 con Vélez Sarsfield y es el único técnico que levantó el trofeo cuatro veces.' },
      { id: 'q_11b9e7', q: '¿Qué delantero es el máximo goleador histórico de Boca Juniors, con 236 goles?', o: ['Guillermo Barros Schelotto', 'Rodrigo Palacio', 'Martín Palermo', 'Marcelo Delgado'], a: 2, hint: 'Hizo los dos goles de la final de la Intercontinental 2000 y superó la vieja marca del club de Roberto Cherro, de 221.' },
      { id: 'q_e0b7f5', q: 'Boca ganó cuatro Copas Libertadores en una misma década. ¿Cuál?', o: ['Los años 80', 'Los años 90', 'Los años 2000', 'Los años 2010'], a: 2, hint: 'Con dos técnicos distintos, Boca llegó a cinco finales continentales en esos diez años y ganó cuatro.' },
    ],
    // ── Sample Q&A: 12 more, listed below the taster ──────────────────────────
    sample: [
      { id: 'q_7e0a06', q: 'Boca ganó la final de la Libertadores 2000 por penales, ¿contra qué club brasileño?', o: ['Palmeiras', 'São Paulo', 'Corinthians', 'Santos'], a: 0, hint: 'La serie terminó 2-2 en La Bombonera y 0-0 en el Morumbí; Boca convirtió después cuatro penales en la definición.' },
      { id: 'q_6c4945', q: '¿A qué club mexicano le ganó Boca por penales para retener la Libertadores en 2001?', o: ['Club América', 'Guadalajara', 'Tigres UANL', 'Cruz Azul'], a: 3, hint: 'El equipo mexicano participaba como invitado en el torneo sudamericano y perdió la definición 3-1 tras igualar la serie.' },
      { id: 'q_866922', q: 'Boca le ganó 5-1 en el global a un club brasileño en la final de la Libertadores 2003. ¿A cuál?', o: ['Santos', 'Grêmio', 'Cruzeiro', 'Internacional'], a: 0, hint: 'Revancha de la final de 1963: Boca ganó 2-0 de local y 3-1 en el Morumbí para sellar su quinta corona continental.' },
      { id: 'q_8ac161', q: '¿A qué club brasileño le ganó Boca 5-0 en el global en la final de la Libertadores 2007?', o: ['Flamengo', 'Grêmio', 'Fluminense', 'Atlético Mineiro'], a: 1, hint: 'Boca ganó 3-0 en La Bombonera y 2-0 en Porto Alegre; sigue siendo su Copa Libertadores más reciente.' },
      { id: 'q_0bf6a2', q: 'Boca ganó la Intercontinental 2003 por penales, ¿contra qué campeón europeo?', o: ['Juventus', 'Porto', 'AC Milan', 'Ajax'], a: 2, hint: 'Los italianos erraron tres de sus cuatro penales en Yokohama después de que el partido terminara 1-1 tras el alargue.' },
      { id: 'q_b76e7b', q: '¿Qué presidente de Boca Juniors de los años 90 y 2000 llegó después a ser presidente de la Argentina?', o: ['Daniel Angelici', 'Jorge Amor Ameal', 'Juan Román Riquelme', 'Mauricio Macri'], a: 3, hint: 'Condujo el club durante su década más exitosa antes de entrar en política: jefe de gobierno de la capital en 2007 y presidente en 2015.' },
      { id: 'q_658f69', q: 'Boca es el único club que ganó dos Copas Sudamericanas consecutivas. ¿En qué dos años seguidos?', o: ['2002 y 2003', '2004 y 2005', '2006 y 2007', '2008 y 2009'], a: 1, hint: 'En la primera superó una final a doble partido ante un equipo boliviano; en la segunda ganó una definición por penales ante un rival mexicano.' },
      { id: 'q_5a1003', q: '¿Qué arquero colombiano ganó la Libertadores con Boca en 2000 y 2001?', o: ['Óscar Córdoba', 'René Higuita', 'Faryd Mondragón', 'Miguel Calero'], a: 0, hint: 'Estuvo en el club entre 1997 y 2001, jugó 118 partidos y fue elegido en el equipo ideal de América en 2000 y 2001.' },
      { id: 'q_b737ed', q: 'La revancha de la final de la Libertadores 2018, entre dos equipos argentinos, se mudó al exterior. ¿A qué estadio?', o: ['Camp Nou', 'Wembley', 'Stade de France', 'Santiago Bernabéu'], a: 3, hint: 'La CONMEBOL llevó el partido a Madrid en diciembre de 2018, después del ataque al micro de Boca en la fecha original.' },
      { id: 'q_f1501d', q: '¿Qué club colombiano le ganó a Boca por penales en la final de la Libertadores 2004?', o: ['Atlético Nacional', 'Once Caldas', 'Deportivo Cali', 'Millonarios'], a: 1, hint: 'El equipo de Manizales ganó la definición tras un 0-0 en la ida y un 1-1 en Colombia, y le negó a Boca el bicampeonato.' },
      { id: 'q_125693', q: '¿Qué arquero, apodado “El Pato”, ganó tres Libertadores con Boca entre 2000 y 2003?', o: ['Óscar Córdoba', 'Agustín Orion', 'Esteban Andrada', 'Roberto Abbondanzieri'], a: 3, hint: 'Estuvo en el club de 1996 a 2006 antes de pasar al Getafe, donde ganó el Trofeo Zamora como mejor arquero de La Liga.' },
      { id: 'q_441a0b', q: 'Entre 1998 y 1999 Boca marcó un récord argentino de partidos locales invicto consecutivos. ¿Cuántos?', o: ['28', '40', '33', '51'], a: 1, hint: 'La racha fue del Clausura 1998 al Clausura 1999 y rompió la marca de 39 que Racing Club tenía desde los años 60.' },
    ],
    // Spanish strings for the shared page furniture. Kept here rather than in
    // the generator so a second Spanish page is a data edit, not a code edit.
    copy: {
      tasterEyebrow: 'Muestra gratis · Sin registro',
      tasterH: '¿Cuánto sabés de Boca Juniors?',
      tasterPh: 'Diez preguntas rápidas para medir tu Ball IQ de Boca.',
      tasterNote: 'Preguntas de muestra — el quiz completo tiene muchas más.',
      playSection: 'Jugá el quiz de Boca Juniors',
      playSub: 'Tocá una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.',
      faqH: 'Quiz de Boca Juniors — Preguntas frecuentes',
      aboutQ: 'Sobre el quiz de Boca Juniors',
      bandH: '¿Te creés que sabés de Boca? Demostralo en la app.',
      bandP: 'Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.',
      alsoH: 'La misma página en inglés',
      alsoP: 'Esta página es la versión en español de nuestro quiz de Boca Juniors. La original, en inglés, está acá:',
      alsoLink: 'Boca Juniors quiz (English)',
      statsLine: 'Las preguntas de Boca Juniors en Ball IQ vienen en tres niveles — fáciles, medias y difíciles — y todas con la respuesta explicada.',
    },
  },
  {
    club: 'River Plate',
    slug: 'river-plate',
    i18n: ES_AR,
    lang: 'es',
    name: 'River Plate',
    h1: 'Quiz de River Plate',
    title: 'Quiz de River Plate — Trivia del Monumental | Ball IQ',
    description:
      'Quiz gratis de River Plate con respuestas explicadas: la era Gallardo, Madrid 2018, Francescoli, el descenso de 2011 y el Superclásico.',
    kind: 'Quiz de club',
    statLine: 'Gratis · Preguntas de River con respuestas explicadas · sin registro',
    playLabel: 'Jugar el quiz',
    intro: [
      'River Plate tiene la historia más ganadora del fútbol argentino y también su cicatriz más famosa. Este quiz gratuito recorre las dos cosas: la era de Marcelo Gallardo, con la Libertadores de 2015 y la final de Madrid en 2018; Enzo Francescoli, Ortega, Aimar y Crespo; el Monumental como sede de la final del Mundial 78; y el descenso de 2011, que ningún hincha de River necesita que le expliquen.',
      'Las preguntas se ponen difíciles de verdad. Donde la historia está en disputa preferimos dejar la pregunta afuera antes que elegir un bando. Sale publicado lo que se puede verificar.',
      'Cada respuesta del set de River trae una explicación escrita, así que una respuesta errada igual te enseña algo.',
    ],
    faq: [
      {
        q: '¿El quiz de River Plate es gratis?',
        a: 'Sí. Se juega acá mismo en el navegador, sin registro y sin descargar nada. Todas las preguntas de esta página son gratuitas.',
      },
      {
        q: '¿Qué temas cubre?',
        a: 'Historia del club, la era Gallardo, las Libertadores de 2015 y 2018, la final de Madrid, la Intercontinental de 1986, Francescoli, Ortega, Aimar, Crespo, Enzo Fernández y Julián Álvarez, el descenso de 2011 y el Superclásico. Va de fácil a realmente difícil.',
      },
      {
        q: '¿De dónde salen las preguntas?',
        a: 'Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale.',
      },
      {
        q: '¿La aplicación Ball IQ está en español?',
        a: 'Todavía no: esta página está en español, pero la app está en inglés. Estamos midiendo el interés antes de traducirla — si llegaste hasta acá, ya nos estás ayudando a decidirlo.',
      },
    ],
    taster: [
      { id: 'q_10164d', q: '¿En qué ciudad juega River Plate sus partidos de local?', o: ['Buenos Aires', 'Rosario', 'Córdoba', 'La Plata'], a: 0, hint: 'El club nació en la zona sur de la capital argentina antes de mudarse al norte, al barrio de Núñez.' },
      { id: 'q_fabe3e', q: '¿Con qué apodo se conoce universalmente al estadio de River Plate?', o: ['La Bombonera', 'El Cilindro', 'El Monumental', 'El Nuevo Gasómetro'], a: 2, hint: 'Inaugurado en 1938 en Núñez, es el estadio más grande de la Argentina y sede habitual de la selección.' },
      { id: 'q_d7a920', q: '¿Cuál es el apodo más conocido de River Plate?', o: ['Los Xeneizes', 'Los Millonarios', 'La Academia', 'El Ciclón'], a: 1, hint: 'Viene de los fichajes récord de los años 30, cuando el club pagó cifras inéditas para el fútbol argentino de la época.' },
      { id: 'q_b8bd5c', en: 'Red', q: 'La camiseta clásica de River Plate es blanca con una banda diagonal de qué color?', o: ['Azul', 'Verde', 'Negro', 'Rojo'], a: 3, hint: 'La banda cruzada es uno de los diseños más reconocibles del fútbol mundial y el club la usa desde principios del siglo XX.' },
      { id: 'q_2e604b', q: 'El estadio de River Plate fue sede de la final de qué Mundial?', o: ['1962', '1970', '1978', '1986'], a: 2, hint: 'Argentina ganó ese torneo en casa, con la final decidida en el alargue en Núñez.' },
      { id: 'q_cf8ae3', q: '¿Quién era el técnico de River Plate cuando ganaron la Libertadores de 2018?', o: ['Ramón Díaz', 'Marcelo Gallardo', 'Daniel Passarella', 'Matías Almeyda'], a: 1, hint: 'Ex jugador del club, dirigió a River entre 2014 y 2021 y ganó dos Libertadores en ese ciclo.' },
      { id: 'q_9d64f5', q: '¿A qué selección representó Enzo Francescoli, el gran enganche de River Plate?', o: ['Chile', 'Paraguay', 'Colombia', 'Uruguay'], a: 3, hint: 'El Príncipe ganó dos Copas América con su país y tuvo dos etapas en River, separadas por años en Francia e Italia.' },
      { id: 'q_6d06ff', q: 'River Plate toma su nombre del nombre en inglés de qué estuario sudamericano?', o: ['Paraná', 'Orinoco', 'Magdalena', 'Río de la Plata'], a: 3, hint: 'El club se fundó en 1901 cerca del puerto de Buenos Aires, y el nombre quedó en inglés desde entonces.' },
      { id: 'q_95f56c', q: '¿A qué enganche de River Plate le decían “El Burrito”?', o: ['Pablo Aimar', "Andrés D'Alessandro", 'Ariel Ortega', 'Ignacio Fernández'], a: 2, hint: 'Jugó cuatro etapas distintas en el club y fue parte del equipo que ganó la Libertadores de 1996.' },
      { id: 'q_9bf97c', q: '¿A qué club mexicano le ganó River Plate para quedarse con la Libertadores de 2015?', o: ['Cruz Azul', 'Club América', 'Monterrey', 'Tigres UANL'], a: 3, hint: 'La ida en México terminó 0-0 y River definió la serie en el Monumental.' },
    ],
    sample: [
      { id: 'q_472c59', q: '¿En qué año descendió River Plate por primera vez en su historia?', o: ['2005', '2008', '2011', '2014'], a: 2, hint: 'Fue por el sistema de promoción, y el club volvió a Primera al año siguiente.' },
      { id: 'q_7af50d', q: '¿Qué club cordobés le ganó a River Plate la promoción que lo mandó a la segunda división?', o: ['Belgrano', 'Instituto', 'Talleres', 'Racing de Córdoba'], a: 0, hint: 'Ganó 2-0 la ida en Córdoba y ascendió a costa de River tras una vuelta tensa en el Monumental.' },
      { id: 'q_747765', q: '¿Quién dirigió a River Plate en la segunda división, después de retirarse como jugador para tomar el cargo?', o: ['Leonardo Astrada', 'Matías Almeyda', 'Ramón Díaz', 'Américo Gallego'], a: 1, hint: 'Era jugador del plantel cuando aceptó el banco, y logró el ascenso en su primera temporada como técnico.' },
      { id: 'q_ca9fff', q: '¿En qué estadio se jugó finalmente la revancha de la final de la Libertadores 2018 entre River y Boca?', o: ['Santiago Bernabéu', 'Camp Nou', 'Estádio da Luz', 'Wanda Metropolitano'], a: 0, hint: 'La CONMEBOL llevó el partido a Madrid en diciembre de 2018, y River ganó 3-1 en el alargue.' },
      { id: 'q_89f6ca', q: '¿Qué delantero de River Plate marcó en los dos partidos de la final de la Libertadores 2018?', o: ['Ignacio Scocco', 'Rafael Santos Borré', 'Lucas Pratto', 'Gonzalo Martínez'], a: 2, hint: 'El Oso había llegado desde São Paulo ese mismo año y empató el partido en Madrid.' },
      { id: 'q_1f64a0', q: '¿Quién puso a River Plate 2-1 arriba a los 109 minutos de la revancha de la final 2018?', o: ['Lucas Pratto', 'Gonzalo Martínez', 'Exequiel Palacios', 'Juan Fernando Quintero'], a: 3, hint: 'El colombiano entró en el segundo tiempo y definió con un remate desde afuera del área en el alargue.' },
      { id: 'q_77be68', q: '¿Qué jugador de River Plate fue elegido Futbolista Sudamericano del Año en 2018?', o: ['Gonzalo Martínez', 'Juan Fernando Quintero', 'Franco Armani', 'Lucas Pratto'], a: 0, hint: 'El Pity cerró la final de Madrid con el tercer gol, ya en el arco vacío, y se fue a la MLS poco después.' },
      { id: 'q_c4c63f', q: '¿Qué arquero, incorporado en enero de 2018, atajó en la Libertadores que River ganó ese año?', o: ['Franco Armani', 'Marcelo Barovero', 'Germán Lux', 'Augusto Batalla'], a: 0, hint: 'Llegó desde Atlético Nacional de Colombia y se convirtió en titular indiscutido casi de inmediato.' },
      { id: 'q_482b08', q: '¿A qué delantero le vendió River Plate al Real Madrid en enero de 2007?', o: ['Radamel Falcao', 'Javier Saviola', 'Fernando Cavenaghi', 'Gonzalo Higuaín'], a: 3, hint: 'Tenía 19 años cuando se fue a Madrid, donde ganó tres Ligas.' },
      { id: 'q_00320d', q: '¿Qué mediocampista de River Plate pasó al Benfica en 2022 y meses después al Chelsea por un récord británico?', o: ['Exequiel Palacios', 'Enzo Fernández', 'Santiago Simón', 'Nicolás De La Cruz'], a: 1, hint: 'Fue elegido mejor jugador joven del Mundial 2022 antes de que el Chelsea pagara la cifra récord en enero siguiente.' },
      { id: 'q_f18d00', q: 'Un brote de COVID-19 en mayo de 2021 dejó a River sin arqueros para un partido de Libertadores. ¿Qué jugador de campo atajó los 90 minutos?', o: ['Leonardo Ponzio', 'Javier Pinola', 'Jorge Carrascal', 'Enzo Pérez'], a: 3, hint: 'El mediocampista se puso los guantes contra Independiente Santa Fe y River ganó 2-1 sin poder hacer cambios.' },
      { id: 'q_240f35', q: '¿A qué campeón de Europa le ganó River Plate 1-0 en Tokio para llevarse la Intercontinental de 1986?', o: ['PSV Eindhoven', 'Aston Villa', 'Steaua București', 'Hamburgo'], a: 2, hint: 'El rival rumano venía de ganar la Copa de Europa por penales, y Antonio Alzamendi marcó el único gol del partido.' },
    ],
    copy: {
      tasterEyebrow: 'Muestra gratis · Sin registro',
      tasterH: '¿Cuánto sabés de River Plate?',
      tasterPh: 'Diez preguntas rápidas para medir tu Ball IQ de River.',
      tasterNote: 'Preguntas de muestra — el quiz completo tiene muchas más.',
      playSection: 'Jugá el quiz de River Plate',
      playSub: 'Tocá una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.',
      faqH: 'Quiz de River Plate — Preguntas frecuentes',
      aboutQ: 'Sobre el quiz de River Plate',
      bandH: '¿Te creés que sabés de River? Demostralo en la app.',
      bandP: 'Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.',
      alsoH: 'La misma página en inglés',
      alsoP: 'Esta página es la versión en español de nuestro quiz de River Plate. La original está acá:',
      alsoLink: 'River Plate quiz (English)',
      statsLine: 'Las preguntas de River Plate en Ball IQ vienen en tres niveles — fáciles, medias y difíciles — y todas con la respuesta explicada.',
    },
  },
  {
    "club": "Barcelona",
    "slug": "barcelona",
    "lang": "es",
    "name": "Barcelona",
    "h1": "Quiz del FC Barcelona",
    "title": "Quiz del FC Barcelona | Ball IQ",
    "description": "Pon a prueba tus conocimientos sobre el FC Barcelona: Cruyff, el Dream Team, Guardiola, Messi y la Remontada. Preguntas verificadas, juego inmediato.",
    "kind": "Quiz de club",
    "statLine": "De Joan Gamper a La Masia, de Wembley 92 a la Remontada del 6-1.",
    "playLabel": "Jugar el quiz",
    "intro": [
      "El Barcelona no es solo un club de fútbol: es un anuncio en un periódico de 1899, una masía del siglo XVIII convertida en cantera y una idea de juego que cambió el deporte. Este quiz recorre esa historia de principio a fin.",
      "Hay preguntas que casi todo el mundo acierta —Wembley 92, la Remontada del 6-1, el año de los seis títulos— y otras que separan al aficionado del culé de verdad: quién pagó a quién por el patrocinio de la camiseta, qué cayó al césped cuando volvió Figo, cuántos puntos hicieron falta para igualar el récord de LaLiga.",
      "Cada dato ha pasado un doble control antes de llegar aquí, y cada pregunta lleva una pista por si te quedas atascado. Los superlativos van fechados o anclados a una temporada concreta, para que no envejezcan mal.",
      "Juega, falla, aprende algo y vuelve a intentarlo. La Masia tampoco se construyó en un día."
    ],
    "faq": [
      {
        "q": "¿Hasta cuándo llegan las preguntas?",
        "a": "El quiz llega hasta la temporada 2025-26, incluido el título de Liga que el Barça selló en el Clásico de mayo de 2026. Los récords y las marcas históricas se anclan a una fecha o a una temporada concreta para que sigan siendo ciertos con el tiempo."
      },
      {
        "q": "¿Necesito registrarme para jugar?",
        "a": "No. Puedes empezar a jugar directamente desde esta página. La cuenta solo sirve para guardar tus resultados, competir con amigos y mantener viva tu racha diaria."
      },
      {
        "q": "¿Es muy difícil?",
        "a": "Hay de todo: preguntas que cualquier aficionado resolverá y otras pensadas para quien se sabe las alineaciones de memoria. Si te bloqueas, cada pregunta tiene una pista que te acerca sin regalarte la respuesta."
      },
      {
        "q": "¿De dónde salen los datos?",
        "a": "De fuentes públicas contrastadas. Cada pregunta pasa por dos revisiones antes de publicarse: una que comprueba el hecho y otra que intenta tumbarlo. Si no aguanta, no se publica."
      }
    ],
    "taster": [
      {
        "id": "q_af730a",
        "q": "En el Balón de Oro de 2010, los tres finalistas al mejor jugador del mundo eran TODOS del mismo club y de la misma cantera. ¿Qué tres jugadores?",
        "o": [
          "Messi, Xavi e Iniesta",
          "Messi, Villa y Pedro",
          "Xavi, Iniesta y Busquets",
          "Messi, Eto'o y Henry"
        ],
        "a": 0,
        "hint": "La Masia se convirtió en la primera cantera de la historia en colocar a los tres finalistas en un mismo año; Messi se llevó el premio por delante de Iniesta y Xavi.",
        "en": "Messi, Xavi and Iniesta"
      },
      {
        "id": "q_ae441e",
        "q": "El máximo goleador histórico del Barcelona acumuló la asombrosa cifra de 672 goles con el club. ¿Quién es?",
        "o": [
          "Lionel Messi",
          "César Rodríguez",
          "Luis Suárez",
          "Samuel Eto'o"
        ],
        "a": 0,
        "hint": "Los 672 goles de Messi entre 2004 y 2021 son un récord mundial con un solo club; los 232 de César Rodríguez habían sido el récord del club durante unos 57 años, hasta que Messi lo superó en 2012.",
        "en": "Lionel Messi"
      },
      {
        "id": "q_fefffb",
        "q": "El tridente MSN del Barcelona aterrorizó a Europa durante el triplete de 2015. ¿Qué trío formaba la MSN?",
        "o": [
          "Messi, Suárez y Neymar",
          "Messi, Sánchez y Neymar",
          "Messi, Sandro y Neymar",
          "Messi, Sergi Roberto y Neymar"
        ],
        "a": 0,
        "hint": "Messi, Suárez y Neymar combinaron un récord de 122 goles en 2014-15 y llevaron al Barça a su segundo triplete continental.",
        "en": "Messi, Suárez and Neymar"
      },
      {
        "id": "q_4ca3a1",
        "q": "¿Qué legendario neerlandés, tras brillar como jugador, volvió como entrenador del Barcelona y construyó el 'Dream Team' de principios de los años noventa?",
        "o": [
          "Johan Cruyff",
          "Louis van Gaal",
          "Frank Rijkaard",
          "Ronald Koeman"
        ],
        "a": 0,
        "hint": "Cruyff sentó las bases tácticas —la posesión, la falsa posición, la filosofía de La Masia— que Guardiola perfeccionaría después.",
        "en": "Johan Cruyff"
      },
      {
        "id": "q_57983e",
        "q": "¿Con qué nombre se conoce la cantera del Barcelona, de la que salieron Messi, Xavi, Iniesta, Puyol y Busquets, tomado de una vieja masía cercana al estadio?",
        "o": [
          "La Masia",
          "La Cantera",
          "La Fábrica",
          "La Cartuja"
        ],
        "a": 0,
        "hint": "'La Masia' significa 'la masía'; el edificio rústico (Can Planes, construido en 1702) junto al viejo Camp Nou alojó a jóvenes jugadores durante décadas. ('La Fábrica' es la cantera del Real Madrid.)",
        "en": "La Masia"
      },
      {
        "id": "q_4ccaed",
        "q": "En la final de la Liga de Campeones de 2006 en París, el Barcelona remontó para ganar 2-1 y levantar su segunda Copa de Europa. ¿A qué club inglés venció?",
        "o": [
          "Arsenal",
          "Chelsea",
          "Manchester United",
          "Liverpool"
        ],
        "a": 0,
        "hint": "El Barça ganó 2-1 a un Arsenal con diez, con goles de Eto'o y Belletti al final después de que Sol Campbell adelantara de cabeza a los ingleses.",
        "en": "Arsenal"
      },
      {
        "id": "q_f40cc1",
        "q": "¿Qué mediapunta brasileño reactivó al Barcelona a mediados de los años 2000 y fue elegido Mejor Jugador del Mundo de la FIFA en 2004 y en 2005?",
        "o": [
          "Rivaldo",
          "Ronaldinho",
          "Kaká",
          "Juninho Pernambucano"
        ],
        "a": 1,
        "hint": "La magia y la sonrisa de Ronaldinho iluminaron el Camp Nou: dos premios consecutivos al mejor del mundo y el Balón de Oro de 2005.",
        "en": "Ronaldinho"
      },
      {
        "id": "q_e355c3",
        "q": "Cuando Neymar dejó el Barcelona en 2017 por un récord mundial de 222 millones de euros, ¿a qué club fichó?",
        "o": [
          "Real Madrid",
          "Manchester City",
          "Paris Saint-Germain",
          "Juventus"
        ],
        "a": 2,
        "hint": "El PSG pagó su cláusula de rescisión en 2017 por 222 millones de euros, cifra que estableció el récord mundial de traspasos.",
        "en": "Paris Saint-Germain"
      },
      {
        "id": "q_255610",
        "q": "¿Qué central, hombre de un solo club, fue capitán del Barcelona de 2004 a 2014 y lo lideró durante la época dorada de Guardiola?",
        "o": [
          "Carles Puyol",
          "Gerard Piqué",
          "Rafael Márquez",
          "Éric Abidal"
        ],
        "a": 0,
        "hint": "Puyol, el defensa de la melena, fue el capitán inspirador del Barça durante una década y nunca jugó en otro club como profesional.",
        "en": "Carles Puyol"
      },
      {
        "id": "q_d4019e",
        "q": "¿De qué club fichó el Barcelona al delantero Luis Suárez en 2014, formando el trío MSN junto a Messi y Neymar?",
        "o": [
          "Ajax",
          "Atlético de Madrid",
          "Inter de Milán",
          "Liverpool"
        ],
        "a": 3,
        "hint": "Suárez llegó del Liverpool en 2014 y de inmediato se entendió con Messi y Neymar para llevar al Barça al triplete.",
        "en": "Liverpool"
      }
    ],
    "sample": [
      {
        "id": "q_61b861",
        "q": "¿Qué centrocampista, canterano de La Masia que pasó toda su carrera sénior en el Barcelona entre 2002 y 2018, marcó después el gol de la victoria de España en la final del Mundial de 2010?",
        "o": [
          "Xavi",
          "Sergio Busquets",
          "Andrés Iniesta",
          "Cesc Fàbregas"
        ],
        "a": 2,
        "hint": "Iniesta, barcelonista de toda la vida, se deslizaba por el centro del campo del Barcelona y firmó el gol de España en la prórroga de la final de 2010.",
        "en": "Andrés Iniesta"
      },
      {
        "id": "q_0cc96d",
        "q": "Johan Cruyff llegó al Barcelona como jugador en 1973 por una cifra récord mundial en aquel momento. ¿De qué club fichó?",
        "o": [
          "Ajax",
          "Feyenoord",
          "PSV Eindhoven",
          "Real Madrid"
        ],
        "a": 0,
        "hint": "Cruyff pasó del Ajax al Barça en 1973 e inspiró un célebre 5-0 en el Bernabéu aquella temporada.",
        "en": "Ajax"
      },
      {
        "id": "q_83f6b6",
        "q": "En la Liga de Campeones de 2020, reorganizada por la COVID, el Barcelona fue desmontado por el Bayern de Múnich en unos cuartos de final a partido único en Lisboa. ¿Cuál fue el resultado final?",
        "o": [
          "8-2 para el Bayern",
          "6-1 para el Bayern",
          "5-0 para el Bayern",
          "7-3 para el Bayern"
        ],
        "a": 0,
        "hint": "Thomas Müller marcó dos veces y Philippe Coutinho, cedido en el Bayern por el Barcelona, salió del banquillo para añadir otros dos el 14 de agosto de 2020.",
        "en": "8-2 to Bayern"
      },
      {
        "id": "q_2be7cb",
        "q": "El Barcelona jugó más de un siglo sin ningún patrocinador comercial en la parte delantera de la camiseta. Cuando por fin apareció un logo en 2006, el club hizo algo inaudito. ¿El qué?",
        "o": [
          "Cobró una cifra récord al patrocinador",
          "PAGÓ al patrocinador en lugar de cobrar",
          "Subastó el espacio entre los aficionados durante una temporada",
          "Dejó la camiseta en blanco e imprimió el logo en los pantalones"
        ],
        "a": 1,
        "hint": "El Barça pagaba a UNICEF alrededor de 1,5 millones al año por lucir su logo: el primer gran club que puso en el pecho a una organización benéfica y no a un pagador.",
        "en": "They PAID the sponsor instead of being paid"
      },
      {
        "id": "q_dc898d",
        "q": "¿Qué momento se considera el punto de inflexión que lanzó el dominio moderno del Barcelona, su PRIMERA Copa de Europa, conquistada en 1992?",
        "o": [
          "Un 4-0 al AC Milan en Atenas",
          "La falta de Ronald Koeman en la prórroga para ganar a la Sampdoria en Wembley",
          "Una victoria en los penaltis ante el Steaua de Bucarest",
          "La chilena de Rivaldo contra el Valencia"
        ],
        "a": 1,
        "hint": "El 'Dream Team' de Cruyff conquistó por fin Europa cuando Koeman fusiló una falta indirecta en el minuto 112 en Wembley.",
        "en": "Ronald Koeman's extra-time free kick to beat Sampdoria at Wembley"
      },
      {
        "id": "q_85d8f9",
        "q": "En 2017 el Barcelona firmó la mayor remontada de la historia de la Liga de Campeones, dando la vuelta a un 4-0 de la ida ante el PSG. ¿Quién marcó el caótico gol de la victoria en el descuento que puso el 6-1?",
        "o": [
          "Lionel Messi",
          "Luis Suárez",
          "Sergi Roberto",
          "Neymar"
        ],
        "a": 2,
        "hint": "Neymar se la puso y Sergi Roberto, que no era precisamente un goleador, la empujó en el minuto 95 para sellar 'La Remontada'.",
        "en": "Sergi Roberto"
      },
      {
        "id": "q_05c854",
        "q": "Cuando Luis Figo volvió al Camp Nou con la camiseta del Real Madrid en 2002, los enfurecidos aficionados del Barça lanzaron al césped un objeto que se hizo célebre. ¿Cuál?",
        "o": [
          "Un muñeco en llamas",
          "Una cabeza de cerdo cortada",
          "Una caja de petardos",
          "Una gallina viva"
        ],
        "a": 1,
        "hint": "El fichaje de Figo por el Madrid en 2000 lo convirtió en el 'Judas' del fútbol; durante el Clásico de noviembre de 2002 una cabeza de cochinillo cayó cerca de su banderín de córner.",
        "en": "A severed pig's head"
      },
      {
        "id": "q_4147b6",
        "q": "¿Qué delantero búlgaro, apodado 'El Pistolero', fue una estrella temperamental del Dream Team de Cruyff y ganó el Balón de Oro de 1994 estando en el Barça?",
        "o": [
          "Hristo Stoichkov",
          "Lyuboslav Penev",
          "Krasimir Balakov",
          "Emil Kostadinov"
        ],
        "a": 0,
        "hint": "Su carácter volcánico le llevó una vez a pisar el pie de un árbitro, lo que le costó una larga sanción; su pierna izquierda ayudó a ganar cuatro Ligas consecutivas en el Camp Nou.",
        "en": "Hristo Stoichkov"
      },
      {
        "id": "q_f56836",
        "q": "¿Quién fundó el FC Barcelona en 1899 poniendo un anuncio en un periódico para buscar jugadores, un hombre nacido en Suiza cuyo nombre se catalanizó con el tiempo?",
        "o": [
          "Joan Gamper",
          "Josep Sunyol",
          "Paulino Alcántara",
          "Josep Samitier"
        ],
        "a": 0,
        "hint": "Nacido como Hans Gamper en Winterthur, llegó a ser presidente del club en cinco etapas; el trofeo actual de pretemporada lleva su nombre.",
        "en": "Joan Gamper"
      },
      {
        "id": "q_4f7ca6",
        "q": "¿Qué significa literalmente el nombre 'Camp Nou' en catalán?",
        "o": [
          "La Catedral",
          "Campo Nuevo",
          "El Campo de los Sueños",
          "La Gran Tribuna"
        ],
        "a": 1,
        "hint": "Era el campo 'nuevo' (camp = campo, nou = nuevo) que sustituyó a Les Corts en 1957. La afición lo llamó 'el campo nuevo' con tanta insistencia que los socios acabaron votando para convertir Camp Nou en el nombre oficial del estadio.",
        "en": "New Field"
      },
      {
        "id": "q_46b80d",
        "q": "El 19 de noviembre de 2005, un jugador del Barcelona hizo algo tan brillante en el Bernabéu que hasta los aficionados del Real Madrid se levantaron a aplaudirle. ¿Quién?",
        "o": [
          "Ronaldinho",
          "Lionel Messi",
          "Samuel Eto'o",
          "Deco"
        ],
        "a": 0,
        "hint": "Ronaldinho marcó dos goles en un 3-0 y la afición del Real Madrid se levantó a aplaudirle, algo que ningún jugador del Barça vivía en el Bernabéu desde Maradona.",
        "en": "Ronaldinho"
      },
      {
        "id": "q_ea8088",
        "q": "¿Cuántas veces ha ganado el Barcelona la Copa de Europa / Liga de Campeones a lo largo de su historia?",
        "o": [
          "Tres",
          "Cinco",
          "Siete",
          "Cuatro"
        ],
        "a": 1,
        "hint": "1992, 2006, 2009, 2011 y 2015: su último título llegó con Luis Enrique y el tridente MSN en Berlín.",
        "en": "Five"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del Barça?",
      "tasterPh": "Prueba una pregunta antes de jugar",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del Barça",
      "playSub": "Toca una respuesta para comprobarla — acierto o fallo al instante, y la historia detrás.",
      "faqH": "Preguntas frecuentes",
      "aboutQ": "¿De qué va el quiz del FC Barcelona?",
      "bandH": "¿Crees que sabes del Barça? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del Barça. La original, en inglés, está aquí:",
      "alsoLink": "Barcelona quiz (English)",
      "statsLine": "De Joan Gamper a La Masia, de Wembley 92 a la Remontada del 6-1."
    }
  },
  {
    "club": "Sevilla",
    "slug": "sevilla",
    "lang": "es",
    "name": "Sevilla",
    "h1": "Quiz del Sevilla FC",
    "title": "Quiz del Sevilla FC — preguntas | Ball IQ",
    "description": "Kanouté, Palop, Monchi y las noches europeas. Pon a prueba tu Ball IQ con el quiz del Sevilla FC: Nervión, la Copa del Rey y el Gran Derbi.",
    "kind": "Quiz de club",
    "statLine": "De Eindhoven 2006 a Budapest 2023: el club de las noches europeas.",
    "playLabel": "Jugar el quiz",
    "intro": [
      "Fundado el 25 de enero de 1890, el Sevilla FC es uno de los clubes más antiguos del fútbol español, y también uno de los que mejor ha aprendido a ganar fuera de casa. Este quiz recorre esa historia desde Nervión hasta las finales continentales.",
      "Hay preguntas sobre el Ramón Sánchez-Pizjuán y el presidente que le da nombre, sobre el título de Liga de 1945-46 y sobre la primera Copa del Rey de 1935 ante el Sabadell. Y, por supuesto, sobre El Gran Derbi.",
      "La parte europea es la que separa al aficionado del erudito: Eindhoven 2006, Glasgow 2007, Turín 2014, Varsovia 2015, Basilea 2016, Colonia 2020 y Budapest 2023. Si sabes qué portero paró el penalti decisivo en Hungría, este quiz es tuyo.",
      "También aparecen los nombres que hicieron grande al club: Kanouté, Palop, Luís Fabiano, Dani Alves, Rakitić, Jesús Navas, Bacca, Banega, Antonio Puerta y el paso fugaz de Maradona en 1992-93."
    ],
    "faq": [
      {
        "q": "¿De qué va el quiz del Sevilla FC?",
        "a": "Cubre la historia del club desde su fundación en 1890 hasta la Liga Europa de 2023: estadio, apodos, títulos, entrenadores, fichajes y las finales europeas."
      },
      {
        "q": "¿Qué títulos europeos ha ganado el Sevilla?",
        "a": "La Copa de la UEFA en 2006 y 2007, y la Liga Europa en 2014, 2015, 2016, 2020 y 2023. También la Supercopa de Europa de 2006, tras ganar 3-0 al Barcelona en Mónaco."
      },
      {
        "q": "¿Hay que registrarse para jugar?",
        "a": "No. El quiz se juega gratis en el navegador. Si creas una cuenta guardarás tus resultados y podrás comparar tu Ball IQ con el de tus amigos."
      },
      {
        "q": "¿Es difícil?",
        "a": "Está pensado para que un sevillista se sienta como en casa y un aficionado neutral aprenda algo. Las preguntas van de lo básico (colores, rival de ciudad) a detalles de finales concretas."
      }
    ],
    "taster": [
      {
        "id": "q_f47bcc",
        "q": "¿En qué año se fundó el Sevilla FC, uno de los clubes de fútbol más antiguos de España?",
        "o": [
          "1890",
          "1905",
          "1878",
          "1923"
        ],
        "a": 0,
        "hint": "El Sevilla FC se fundó el 25 de enero de 1890, uno de los primerísimos clubes de España dedicados al fútbol.",
        "en": "1890"
      },
      {
        "id": "q_ee7066",
        "q": "¿Cuáles son los colores tradicionales de la primera equipación del Sevilla FC?",
        "o": [
          "Rojo y blanco",
          "Azul y blanco",
          "Todo rojo",
          "Azul celeste"
        ],
        "a": 0,
        "hint": "El Sevilla viste tradicionalmente camiseta blanca con detalles rojos, de ahí su identidad blanquirroja.",
        "en": "Red and white"
      },
      {
        "id": "q_d8e3a5",
        "q": "El Gran Derbi enfrenta al Sevilla con ¿qué gran rival de la ciudad?",
        "o": [
          "Real Betis",
          "Real Madrid",
          "Valencia",
          "Villarreal"
        ],
        "a": 0,
        "hint": "El derbi sevillano, El Gran Derbi, se disputa contra el vecino Real Betis.",
        "en": "Real Betis"
      },
      {
        "id": "q_274120",
        "q": "El Sevilla ganó 3-1 a ¿qué club inglés en la final de la Liga Europa de 2016?",
        "o": [
          "Liverpool",
          "Everton",
          "Tottenham Hotspur",
          "Aston Villa"
        ],
        "a": 0,
        "hint": "El Sevilla remontó para derrotar 3-1 al Liverpool en la final de 2016.",
        "en": "Liverpool"
      },
      {
        "id": "q_9133c7",
        "q": "¿Qué delantero internacional maliense se convirtió en icono del Sevilla y ganó el premio al Futbolista Africano del Año en 2007?",
        "o": [
          "Frédéric Kanouté",
          "Didier Drogba",
          "Samuel Eto'o",
          "El Hadji Diouf"
        ],
        "a": 0,
        "hint": "Frédéric Kanouté, nacido en Francia pero internacional con Malí, fue elegido Futbolista Africano del Año en 2007.",
        "en": "Frédéric Kanouté"
      },
      {
        "id": "q_b9f89b",
        "q": "Diego Maradona, que llegó a jugar en el Sevilla, ¿a qué selección representó?",
        "o": [
          "Argentina",
          "Brasil",
          "Uruguay",
          "Colombia"
        ],
        "a": 0,
        "hint": "Maradona fue el legendario capitán de Argentina, a la que llevó al título del Mundial de 1986.",
        "en": "Argentina"
      },
      {
        "id": "q_b9bcab",
        "q": "¿Qué entrenador llevó al Sevilla a tres Ligas Europa consecutivas en 2014, 2015 y 2016?",
        "o": [
          "Unai Emery",
          "Julen Lopetegui",
          "Juande Ramos",
          "Jorge Sampaoli"
        ],
        "a": 0,
        "hint": "Unai Emery ideó los tres triunfos europeos seguidos del Sevilla entre 2014 y 2016.",
        "en": "Unai Emery"
      },
      {
        "id": "q_007d35",
        "q": "El lateral ofensivo del Sevilla Dani Alves, ¿a qué selección representó a nivel internacional?",
        "o": [
          "Brasil",
          "Argentina",
          "Portugal",
          "Colombia"
        ],
        "a": 0,
        "hint": "Dani Alves, lateral derecho incansable en el Sevilla, fue durante años internacional con Brasil.",
        "en": "Brazil"
      },
      {
        "id": "q_4055f6",
        "q": "El estadio del Sevilla, inaugurado en 1958, lleva el nombre de ¿qué expresidente del club?",
        "o": [
          "Ramón Sánchez-Pizjuán",
          "Santiago Bernabéu",
          "Luis Casanova",
          "José Zorrilla"
        ],
        "a": 0,
        "hint": "El estadio Ramón Sánchez-Pizjuán honra al presidente que impulsó su construcción y que murió en 1956, dos años antes de la inauguración.",
        "en": "Ramón Sánchez-Pizjuán"
      },
      {
        "id": "q_869605",
        "q": "¿En qué temporada ganó el Sevilla su primer campeonato de Liga?",
        "o": [
          "1945-46",
          "1955-56",
          "1963-64",
          "1935-36"
        ],
        "a": 0,
        "hint": "El Sevilla se proclamó campeón de España en la temporada 1945-46.",
        "en": "1945-46"
      }
    ],
    "sample": [
      {
        "id": "q_af6698",
        "q": "El estadio del Sevilla y uno de los apodos del club proceden de ¿qué barrio de Sevilla?",
        "o": [
          "Nervión",
          "Triana",
          "Macarena",
          "Los Remedios"
        ],
        "a": 0,
        "hint": "El club está arraigado en el barrio de Nervión, lo que da a su afición el apodo de 'los nervionenses'.",
        "en": "Nervión"
      },
      {
        "id": "q_4c2057",
        "q": "El Sevilla ganó la final de la Copa de la UEFA de 2006 por 4-0 ante ¿qué club inglés?",
        "o": [
          "Middlesbrough",
          "Newcastle United",
          "Bolton Wanderers",
          "Charlton Athletic"
        ],
        "a": 0,
        "hint": "El Sevilla goleó 4-0 al Middlesbrough en la final de 2006 y ganó su primer gran título europeo.",
        "en": "Middlesbrough"
      },
      {
        "id": "q_934b13",
        "q": "La final de la Copa de la UEFA de 2007 fue un duelo español en el que el Sevilla ganó en los penaltis a ¿qué club?",
        "o": [
          "Espanyol",
          "Valencia",
          "Real Zaragoza",
          "Villarreal"
        ],
        "a": 0,
        "hint": "El Sevilla venció al Espanyol en los penaltis tras el 2-2 y retuvo la Copa de la UEFA en 2007.",
        "en": "Espanyol"
      },
      {
        "id": "q_3dc3b4",
        "q": "En la final de la Liga Europa de 2015, el Sevilla venció 3-2 a ¿qué club ucraniano?",
        "o": [
          "Dnipro",
          "Shakhtar Donetsk",
          "Dynamo Kyiv",
          "Metalist Kharkiv"
        ],
        "a": 0,
        "hint": "El Sevilla se impuso por 3-2 al Dnipro Dnipropetrovsk y levantó el título de 2015.",
        "en": "Dnipro"
      },
      {
        "id": "q_fc5174",
        "q": "En la final de la Liga Europa de 2020, el Sevilla ganó 3-2 a ¿qué club italiano?",
        "o": [
          "Inter de Milán",
          "AC Milan",
          "Juventus",
          "Nápoles"
        ],
        "a": 0,
        "hint": "El Sevilla venció 3-2 al Inter de Milán en la final de 2020, disputada en Alemania.",
        "en": "Inter Milan"
      },
      {
        "id": "q_5ca90b",
        "q": "El Sevilla ganó la final de la Liga Europa de 2023 ante ¿qué club italiano, en la tanda de penaltis?",
        "o": [
          "Roma",
          "Atalanta",
          "Lazio",
          "Fiorentina"
        ],
        "a": 0,
        "hint": "El Sevilla superó a la Roma en los penaltis tras el 1-1 de la final de 2023.",
        "en": "Roma"
      },
      {
        "id": "q_dd9354",
        "q": "El Sevilla ganó la Supercopa de Europa de 2006 por 3-0 ante ¿qué club, en Mónaco?",
        "o": [
          "Barcelona",
          "Real Madrid",
          "Valencia",
          "Chelsea"
        ],
        "a": 0,
        "hint": "El Sevilla venció 3-0 al Barcelona en Mónaco y se llevó la Supercopa de Europa de 2006.",
        "en": "Barcelona"
      },
      {
        "id": "q_cbece8",
        "q": "El Sevilla vendió al centrocampista Ivan Rakitić en 2014 a ¿qué club?",
        "o": [
          "Barcelona",
          "Real Madrid",
          "Bayern de Múnich",
          "Juventus"
        ],
        "a": 0,
        "hint": "Rakitić fichó por el Barcelona en 2014, donde llegó a ganar la Liga de Campeones.",
        "en": "Barcelona"
      },
      {
        "id": "q_fbf8c4",
        "q": "¿Qué extremo, producto de la cantera del Sevilla, formó parte de la selección española campeona del Mundial de 2010?",
        "o": [
          "Jesús Navas",
          "David Silva",
          "Pedro",
          "Santi Cazorla"
        ],
        "a": 0,
        "hint": "El canterano Jesús Navas ganó el Mundial de 2010 con España.",
        "en": "Jesús Navas"
      },
      {
        "id": "q_913cc4",
        "q": "Diego Maradona tuvo un breve paso por el Sevilla, ¿en qué periodo?",
        "o": [
          "1992-93",
          "1986-87",
          "1996-97",
          "1982-83"
        ],
        "a": 0,
        "hint": "Maradona jugó en el Sevilla en la temporada 1992-93, en una etapa breve y discreta.",
        "en": "1992-93"
      },
      {
        "id": "q_2e63bb",
        "q": "¿Quién fue el director deportivo de largo recorrido del Sevilla, célebre por su olfato en los fichajes durante el crecimiento del club?",
        "o": [
          "Monchi",
          "Txiki Begiristain",
          "Luis Campos",
          "Andrea Berta"
        ],
        "a": 0,
        "hint": "Ramón Rodríguez Verdejo, conocido como Monchi, forjó como director deportivo la fama del Sevilla en el mercado.",
        "en": "Monchi"
      },
      {
        "id": "q_8b9b18",
        "q": "¿Qué entrenador guio al Sevilla en sus dos Copas de la UEFA consecutivas de 2006 y 2007?",
        "o": [
          "Juande Ramos",
          "Unai Emery",
          "Joaquín Caparrós",
          "Manolo Jiménez"
        ],
        "a": 0,
        "hint": "Juande Ramos estaba al mando en las victorias consecutivas del Sevilla en la Copa de la UEFA de 2006 y 2007.",
        "en": "Juande Ramos"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del Sevilla?",
      "tasterPh": "Elige una respuesta para empezar",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del Sevilla",
      "playSub": "Toca una respuesta para comprobarla — acierto o fallo al instante, y la historia detrás.",
      "faqH": "Preguntas frecuentes",
      "aboutQ": "¿De qué va este quiz?",
      "bandH": "¿Crees que sabes del Sevilla? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del Sevilla. La original, en inglés, está aquí:",
      "alsoLink": "Sevilla quiz (English)",
      "statsLine": "De Eindhoven 2006 a Budapest 2023: el club de las noches europeas."
    }
  },
  {
    "club": "Real Madrid",
    "slug": "real-madrid",
    "lang": "es",
    "name": "Real Madrid",
    "h1": "Quiz del Real Madrid",
    "title": "Quiz del Real Madrid — Trivia madridista | Ball IQ",
    "description": "Quiz gratis del Real Madrid con respuestas explicadas: las cinco primeras Copas de Europa, la Quinta del Buitre, los Galácticos y La Décima.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas del Real Madrid con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "Ningún club ha convivido tanto tiempo con el listón tan alto como el Real Madrid. Este quiz gratuito está hecho para quien conoce la historia entera y no solo el último título: las cinco primeras Copas de Europa entre 1956 y 1960 con Di Stéfano, Puskás y Gento, el 7-3 de Hampden Park, la Quinta del Buitre y las cinco Ligas seguidas desde 1986, la era de los Galácticos y la volea de Zidane de 2002, La Décima de Lisboa en 2014 y los tres títulos europeos consecutivos entre 2016 y 2018.",
      "Las preguntas se ponen difíciles de verdad. Hay una para el gol de Mijatovic en Ámsterdam, otra para los 100 puntos de la Liga 2011-12 y otra para el rey que puso la corona en el escudo en 1920. Los datos van anclados a su momento: cuando un récord puede cambiar, la pregunta dice en qué temporada o en qué año se midió, para que la respuesta correcta siga siéndolo dentro de cinco años.",
      "Cada pregunta del set del Real Madrid trae una explicación escrita, así que fallar también enseña algo sobre cómo el Madrid ganó lo que ganó. Con quince Copas de Europa hasta 2024, hay bastante que explicar.",
      "Se juega aquí mismo, en el navegador, sin registro y sin descargar nada."
    ],
    "faq": [
      {
        "q": "¿El quiz del Real Madrid es gratis?",
        "a": "Sí. Se juega aquí mismo en el navegador, sin registro y sin descargar nada. Todas las preguntas de esta página son gratuitas."
      },
      {
        "q": "¿Qué temas cubre?",
        "a": "Historia del club, las cinco Copas de Europa consecutivas de 1956 a 1960, la Quinta del Buitre, la era de los Galácticos, La Décima de 2014, los tres títulos europeos seguidos de 2016 a 2018, el Bernabéu, los presidentes, los fichajes récord y el palmarés del club. Va de fácil a realmente difícil."
      },
      {
        "q": "¿De dónde salen las preguntas?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale."
      },
      {
        "q": "¿La aplicación Ball IQ está en español?",
        "a": "Todavía no: esta página está en español, pero la app está en inglés. Estamos midiendo el interés antes de traducirla — si has llegado hasta aquí, ya nos estás ayudando a decidirlo."
      }
    ],
    "taster": [
      {
        "id": "q_4d89c7",
        "q": "En la final de 2014, el Real Madrid estaba a 90 segundos de perder «La Décima» ante el Atlético, hasta que un cabezazo en el minuto 93 la llevó a la prórroga. ¿Quién marcó ese gol salvador?",
        "o": [
          "Gareth Bale",
          "Cristiano Ronaldo",
          "Sergio Ramos",
          "Marcelo"
        ],
        "a": 2,
        "hint": "Sergio Ramos se elevó a un córner de Modric para poner el 1-1; el Madrid arrasó después en la prórroga para ganar 4-1 y conquistar por fin su décima corona europea, 12 años después de la novena.",
        "en": "Sergio Ramos"
      },
      {
        "id": "q_140c04",
        "q": "La Copa de Europa de 2002 del Real Madrid, «La Novena», se selló con un gol votado a menudo como el mejor de la historia de la Liga de Campeones. ¿Quién marcó aquella volea de zurda?",
        "o": [
          "Raúl",
          "Zinedine Zidane",
          "Roberto Carlos",
          "Luis Figo"
        ],
        "a": 1,
        "hint": "Enganchó un centro bombeado de Roberto Carlos en la frontal del área y lo voleó a la escuadra en Hampden Park para batir al Bayer Leverkusen.",
        "en": "Zinedine Zidane"
      },
      {
        "id": "q_be3cce",
        "q": "¿Qué lateral izquierdo brasileño, famoso en el Real Madrid por un libre directo que desafiaba a la física ante Francia en 1997, se pasó más de una década desbordando por la banda del Madrid?",
        "o": [
          "Marcelo",
          "Roberto Carlos",
          "Sylvinho",
          "Branco"
        ],
        "a": 1,
        "hint": "El libre directo con efecto de Roberto Carlos, que se curvó de forma imposible hasta entrar en la portería, se hizo legendario; fue fijo de la era galáctica entre 1996 y 2007.",
        "en": "Roberto Carlos"
      },
      {
        "id": "q_332594",
        "q": "¿Qué «destructor» brasileño, apodado El Tanque, fue el ancla del centro del campo del Madrid en cuatro Ligas de Campeones junto a Modric y Kroos?",
        "o": [
          "Emerson",
          "Casemiro",
          "Flávio Conceição",
          "Gilberto Silva"
        ],
        "a": 1,
        "hint": "Casemiro era el recuperador del célebre trío Modric-Kroos-Casemiro; se marchó al Manchester United en 2022, tras el triunfo europeo de 2021-22.",
        "en": "Casemiro"
      },
      {
        "id": "q_bba20a",
        "q": "Las victorias del Real Madrid en la Liga de Campeones de 2016, 2017 y 2018 lo convirtieron en el primer club de la era moderna en lograr ¿qué?",
        "o": [
          "Ganarla con un entrenador español",
          "Ganarla tres veces seguidas",
          "Ganarla sin perder un partido",
          "Ganarla sin encajar un gol"
        ],
        "a": 1,
        "hint": "El equipo de Zidane la levantó tres temporadas consecutivas: ningún club había ganado tres seguidas desde que la competición pasó a llamarse Liga de Campeones en 1992 (el Bayern fue el último en lograrlo, en la antigua Copa de Europa, entre 1974 y 1976).",
        "en": "Win three in a row"
      },
      {
        "id": "q_7accaa",
        "q": "¿Qué veterano centrocampista alemán, un metrónomo del pase fichado en 2014, se retiró tras la Liga de Campeones de 2024 del Madrid y se marchó en lo más alto?",
        "o": [
          "Mesut Özil",
          "Toni Kroos",
          "Sami Khedira",
          "Bastian Schweinsteiger"
        ],
        "a": 1,
        "hint": "Kroos ganó cinco Ligas de Campeones en el Madrid y se despidió en 2024, eligiendo retirarse en lugar de perseguir más títulos: una salida elegante y poco habitual.",
        "en": "Toni Kroos"
      },
      {
        "id": "q_0a308b",
        "q": "La victoria del Real Madrid ante el Liverpool en la final de la Liga de Campeones de 2018 en Kiev la iluminó una chilena espectacular desde el banquillo. ¿Quién la marcó?",
        "o": [
          "Karim Benzema",
          "Cristiano Ronaldo",
          "Gareth Bale",
          "Marco Asensio"
        ],
        "a": 2,
        "hint": "Gareth Bale salió y marcó una chilena espectacular, y después añadió un segundo gol, en el 3-1 que selló el tercer título consecutivo del Madrid.",
        "en": "Gareth Bale"
      },
      {
        "id": "q_7661e2",
        "q": "¿Qué exgaláctico centrocampista dirigió al Real Madrid hasta tres Ligas de Campeones consecutivas entre 2016 y 2018?",
        "o": [
          "Guti",
          "Zinedine Zidane",
          "Xabi Alonso",
          "Santiago Solari"
        ],
        "a": 1,
        "hint": "Zinedine Zidane, héroe de la final de 2002 como jugador, volvió como entrenador y la ganó en cada una de sus tres primeras temporadas en el banquillo.",
        "en": "Zinedine Zidane"
      },
      {
        "id": "q_89bdc8",
        "q": "En 2009 el Real Madrid batió el récord mundial de traspasos para fichar a Cristiano Ronaldo. ¿De qué club llegó?",
        "o": [
          "Sporting CP",
          "Manchester United",
          "Juventus",
          "Manchester City"
        ],
        "a": 1,
        "hint": "Ronaldo llegó del Manchester United por unos 80 millones de libras, entonces récord mundial, tras seis años cargados de títulos en Old Trafford.",
        "en": "Manchester United"
      },
      {
        "id": "q_6d6fe3",
        "q": "A finales de 2024, ¿cuántas Copas de Europa / Ligas de Campeones había ganado el Real Madrid, un récord de la competición?",
        "o": [
          "13",
          "14",
          "15",
          "16"
        ],
        "a": 2,
        "hint": "Su victoria de 2024 ante el Borussia Dortmund en Wembley fue la decimoquinta, muy por delante de cualquier otro club.",
        "en": "15"
      }
    ],
    "sample": [
      {
        "id": "q_04c278",
        "q": "¿Qué centrocampista del Real Madrid ganó el Balón de Oro de 2018, poniendo fin a una década de dominio de Messi y Ronaldo?",
        "o": [
          "Toni Kroos",
          "Luka Modric",
          "Isco",
          "Marco Asensio"
        ],
        "a": 1,
        "hint": "El croata Luka Modric se llevó el premio de 2018 tras el triplete de Ligas de Campeones del Madrid y su camino hasta la final del Mundial.",
        "en": "Luka Modric"
      },
      {
        "id": "q_20922e",
        "q": "En 2003, en plena era de los Galácticos, el Real Madrid fichó del Manchester United a ¿qué centrocampista inglés?",
        "o": [
          "Steve McManaman",
          "David Beckham",
          "Paul Scholes",
          "Nicky Butt"
        ],
        "a": 1,
        "hint": "David Beckham llegó del Manchester United en 2003 y se convirtió en uno de los grandes fichajes galácticos.",
        "en": "David Beckham"
      },
      {
        "id": "q_2f1f5c",
        "q": "¿Qué delantero mexicano, célebre por sus definiciones acrobáticas de chilena, ganó varios Pichichis en el Real Madrid a finales de los años ochenta?",
        "o": [
          "Hugo Sánchez",
          "Jorge Valdano",
          "Iván Zamorano",
          "Emilio Butragueño"
        ],
        "a": 0,
        "hint": "Hugo Sánchez fue máximo goleador de LaLiga cuatro veces como jugador del Madrid y es famoso por marcar toda una temporada de goles a primer toque.",
        "en": "Hugo Sanchez"
      },
      {
        "id": "q_2c3b79",
        "q": "Junto a Cristiano Ronaldo en 2009, el Real Madrid fichó también del AC Milan a ¿qué brasileño ganador del Balón de Oro?",
        "o": [
          "Robinho",
          "Kaká",
          "Ronaldinho",
          "Alexandre Pato"
        ],
        "a": 1,
        "hint": "Kaká, Balón de Oro en 2007, llegó del AC Milan en el mismo verano de récords que trajo a Ronaldo al Madrid.",
        "en": "Kaka"
      },
      {
        "id": "q_c19fce",
        "q": "La racha de CINCO Copas de Europa consecutivas del Real Madrid (1956-60) se cerró con un demoledor 7-3 al Eintracht Frankfurt. Aquella noche dos jugadores madridistas marcaron sendos hat-tricks: ¿qué pareja fue?",
        "o": [
          "Di Stéfano y Puskás",
          "Gento y Kopa",
          "Di Stéfano y Gento",
          "Puskás y Rial"
        ],
        "a": 0,
        "hint": "Di Stéfano firmó tres y Puskás cuatro ante 127.000 espectadores en Hampden Park: sigue siendo la final de Copa de Europa con más goles y muchos la consideran la mejor final de la historia.",
        "en": "Di Stefano and Puskas"
      },
      {
        "id": "q_dc4abb",
        "q": "El Real Madrid fichó a Alfredo Di Stéfano en 1953 solo tras un extraño tira y afloja con un rival español que también había cerrado un acuerdo por él. ¿Qué club era?",
        "o": [
          "Barcelona",
          "Atlético de Madrid",
          "Valencia",
          "Athletic de Bilbao"
        ],
        "a": 0,
        "hint": "Dos clubes, uno de Colombia y otro de Argentina, reclamaban sus derechos; un mediador propuso repartírselo en temporadas alternas antes de que el Barcelona se retirara y el Madrid se lo quedara en exclusiva.",
        "en": "Barcelona"
      },
      {
        "id": "q_bd9e37",
        "q": "¿Qué rey de España concedió al club el título que llevó la corona real al escudo del Real Madrid en 1920?",
        "o": [
          "Amadeo I",
          "Alfonso XII",
          "Alfonso XIII",
          "Fernando VII"
        ],
        "a": 2,
        "hint": "Concedió el título de «Real» al club en junio de 1920; la corona se retiró brevemente con la República de 1931 y se restauró en 1941. Ojo: el rey que murió en 1885 es otro Alfonso.",
        "en": "Alfonso XIII"
      },
      {
        "id": "q_13ae58",
        "q": "¿Quién tiene el récord de partidos con el Real Madrid, con 741 encuentros entre 1994 y 2010?",
        "o": [
          "Iker Casillas",
          "Sergio Ramos",
          "Manuel Sanchís",
          "Raúl"
        ],
        "a": 3,
        "hint": "Raúl supera a Casillas (725) y a Sanchís (710); el capitán formado en la cantera ganó seis Ligas y tres Ligas de Campeones a lo largo de 16 temporadas.",
        "en": "Raul"
      },
      {
        "id": "q_b89a9a",
        "q": "Cristiano Ronaldo es el máximo goleador histórico del Real Madrid con unos 450 goles. ¿Quién ocupa el segundo puesto de esa lista?",
        "o": [
          "Raúl",
          "Karim Benzema",
          "Ferenc Puskás",
          "Hugo Sánchez"
        ],
        "a": 1,
        "hint": "Durante años el segundo puesto fue de Raúl, pero un francés se destapó en sus últimas temporadas y lo adelantó antes de marcharse a Arabia Saudí en 2023.",
        "en": "Karim Benzema"
      },
      {
        "id": "q_890e78",
        "q": "El estadio Santiago Bernabéu lleva el nombre de un hombre que sirvió al club como jugador y como presidente durante muchísimos años. ¿En qué década lo rebautizó el club en su honor?",
        "o": [
          "Los años 40",
          "Los años 50",
          "Los años 60",
          "Los años 70"
        ],
        "a": 1,
        "hint": "Inaugurado en 1947 como «Nuevo Estadio Chamartín», pasó a llamarse Santiago Bernabéu en 1955, cuando él seguía siendo presidente e impulsaba la época dorada del Madrid.",
        "en": "1950s"
      },
      {
        "id": "q_ed3c7d",
        "q": "El apodo del Real Madrid, «Los Merengues», ¿a qué aspecto del club se refiere?",
        "o": [
          "Sus celebraciones en las finales de copa",
          "Su equipación totalmente blanca",
          "La pastelería de un fundador",
          "La cúpula de su estadio"
        ],
        "a": 1,
        "hint": "Piensa en algo blanco y esponjoso como el merengue montado: el club lo viste desde sus primeros días, inspirado por el Corinthians inglés.",
        "en": "Their all-white kit"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del Real Madrid?",
      "tasterPh": "Preguntas rápidas para medir tu Ball IQ madridista.",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del Real Madrid",
      "playSub": "Toca una respuesta para comprobarla — acierto o fallo al instante, y la historia detrás.",
      "faqH": "Quiz del Real Madrid — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz del Real Madrid",
      "bandH": "¿Crees que sabes del Real Madrid? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del Real Madrid. La original, en inglés, está aquí:",
      "alsoLink": "Real Madrid quiz (English)",
      "statsLine": "Gratis · Preguntas del Real Madrid con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "Atlético Madrid",
    "slug": "atletico-madrid",
    "lang": "es",
    "name": "Atlético Madrid",
    "h1": "Quiz del Atlético de Madrid",
    "title": "Quiz del Atlético de Madrid | Ball IQ",
    "description": "Pon a prueba tu Ball IQ colchonero: del Atlético Aviación al Cholismo, la Liga del Camp Nou y las finales de Lisboa y Milán. Gratis y sin registro.",
    "kind": "Quiz de club",
    "statLine": "Del Metropolitano al Calderón: la historia rojiblanca, pregunta a pregunta.",
    "playLabel": "Jugar el quiz",
    "intro": [
      "El Atlético de Madrid no se explica solo con títulos. Nació en 1903 como filial del Athletic Club, fundada por estudiantes vascos, sobrevivió a una unión con la aviación militar, bajó a Segunda en 2000 y volvió para ganar la Liga en el Camp Nou. Este quiz recorre esa historia.",
      "Hay preguntas de la era Simeone —el Cholismo, las dos finales perdidas ante el Real Madrid, el título sellado en Valladolid en 2021— y otras del Atlético anterior: la final repetida de 1974, la Recopa de 1962, el Doblete de Radomir Antić.",
      "Cada pregunta trae una pista para los momentos en los que la memoria falla, y cuatro opciones con respuesta inmediata. Se juega en un par de minutos, en el móvil o en el ordenador.",
      "Los datos están verificados y los superlativos van anclados a un año o a una temporada concreta, para que la respuesta correcta siga siéndolo dentro de dos años."
    ],
    "faq": [
      {
        "q": "¿Es gratis el quiz del Atlético de Madrid?",
        "a": "Sí. Se juega directamente en el navegador, sin registro ni descarga. Si quieres guardar tu racha y comparar resultados con tus amigos, puedes crear una cuenta en Ball IQ."
      },
      {
        "q": "¿De qué épocas son las preguntas?",
        "a": "Sobre todo del Atlético moderno, de los años noventa en adelante: el Doblete de 1995-96, los años de Torres y Agüero y toda la etapa de Simeone. También aparecen hitos clásicos como la Recopa de 1962, la final de 1974 y el primer título de 1940."
      },
      {
        "q": "¿Cómo comprobáis los datos?",
        "a": "Cada pregunta pasa por dos revisiones antes de publicarse, y toda afirmación de récord o de 'el primero' va fechada o atada a una temporada concreta, para que no se vuelva falsa con el paso del tiempo."
      },
      {
        "q": "¿Puedo jugar desde el móvil?",
        "a": "Sí. La página funciona igual de bien en el móvil, y Ball IQ está además disponible como aplicación para iOS y Android."
      }
    ],
    "taster": [
      {
        "id": "q_9854d4",
        "q": "El Atlético ha perdido dos finales de la Liga de Campeones ante un mismo rival, en 2014 y 2016. ¿Cuál?",
        "o": [
          "Real Madrid",
          "Bayern de Múnich",
          "Liverpool",
          "Juventus"
        ],
        "a": 0,
        "hint": "El empate de Sergio Ramos en el minuto 93 en 2014 y una tanda de penaltis en 2016 convirtieron ambas finales en dolorosos derbis madrileños.",
        "en": "Real Madrid"
      },
      {
        "id": "q_641eeb",
        "q": "¿Qué delantero de la cantera, apodado 'El Niño', se convirtió con 19 años en el capitán más joven de la historia del Atlético antes de fichar por el Liverpool en 2007?",
        "o": [
          "Fernando Torres",
          "Sergio Agüero",
          "David Villa",
          "Raúl"
        ],
        "a": 0,
        "hint": "Seguidor del Liverpool desde niño, llevaba en el Atlético un brazalete de capitán con 'You'll Never Walk Alone' escrito por dentro, algo que se descubrió por accidente meses antes de su marcha a Anfield.",
        "en": "Fernando Torres"
      },
      {
        "id": "q_49439e",
        "q": "Diego Simeone se hizo cargo del Atlético en diciembre de 2011. ¿Qué había sido antes en el club?",
        "o": [
          "Un centrocampista combativo que jugó en el equipo",
          "Entrenador de las categorías inferiores",
          "Director general del club",
          "Fisioterapeuta"
        ],
        "a": 0,
        "hint": "El 'Cholo' fue un mediocentro tenaz en el equipo del Doblete de 1996 antes de volver como el entrenador que marcaría a una generación.",
        "en": "A combative midfielder who played for them"
      },
      {
        "id": "q_9f36f3",
        "q": "Sergio 'Kun' Agüero dejó el Atlético de Madrid en 2011 para fichar por un club inglés. ¿Cuál?",
        "o": [
          "Manchester City",
          "Chelsea",
          "Manchester United",
          "Liverpool"
        ],
        "a": 0,
        "hint": "Se marchó al Manchester City, donde acabó siendo su máximo goleador histórico.",
        "en": "Manchester City"
      },
      {
        "id": "q_769de3",
        "q": "¿Cuál es la nacionalidad de Diego Simeone, entrenador de larga trayectoria en el Atlético?",
        "o": [
          "Argentina",
          "Uruguaya",
          "Chilena",
          "Española"
        ],
        "a": 0,
        "hint": "El 'Cholo' Simeone es argentino, nacido en Buenos Aires.",
        "en": "Argentine"
      },
      {
        "id": "q_ec7cf2",
        "q": "El Atlético de Madrid disputa el derbi madrileño contra un gran rival de la ciudad. ¿Cuál?",
        "o": [
          "Real Madrid",
          "Rayo Vallecano",
          "Getafe",
          "CD Leganés"
        ],
        "a": 0,
        "hint": "El derbi madrileño enfrenta al Atlético con su vecino, el Real Madrid.",
        "en": "Real Madrid"
      },
      {
        "id": "q_5f0218",
        "q": "¿Con qué selección fue internacional Diego Godín, icónico capitán y central del Atlético?",
        "o": [
          "Uruguay",
          "Argentina",
          "Colombia",
          "Chile"
        ],
        "a": 0,
        "hint": "Godín fue un fijo en la selección de Uruguay durante más de una década.",
        "en": "Uruguay"
      },
      {
        "id": "q_588485",
        "q": "¿Al frente de qué selección ganó Luis Aragonés la Eurocopa 2008, tras ser leyenda del Atlético como jugador y como entrenador?",
        "o": [
          "España",
          "Grecia",
          "Portugal",
          "Italia"
        ],
        "a": 0,
        "hint": "'El Sabio de Hortaleza' llevó a España al triunfo en la Eurocopa de 2008.",
        "en": "Spain"
      },
      {
        "id": "q_ead9b3",
        "q": "El Atlético de Madrid se fundó en 1903 como filial de otro club español. ¿De cuál?",
        "o": [
          "Athletic Bilbao",
          "Real Madrid",
          "FC Barcelona",
          "Real Sociedad"
        ],
        "a": 0,
        "hint": "Unos estudiantes vascos afincados en Madrid crearon una filial juvenil del equipo de su infancia, y por eso ambos visten de rojiblanco a rayas hasta hoy.",
        "en": "Athletic Bilbao"
      },
      {
        "id": "q_91589b",
        "q": "¿Por qué a los aficionados y jugadores del Atlético se les apoda 'Los Colchoneros'?",
        "o": [
          "Sus rayas rojiblancas eran iguales que la tela con la que se hacían los colchones",
          "Su primer campo se levantó sobre una antigua fábrica de colchones",
          "Su fundador tenía un negocio de ropa de cama",
          "Los aficionados lanzaron colchones al campo en señal de protesta"
        ],
        "a": 0,
        "hint": "La tela barata de rayas rojas y blancas cubría los colchones españoles de la época, y la camiseta era idéntica.",
        "en": "Their red-and-white stripes matched the cloth used to make mattresses"
      }
    ],
    "sample": [
      {
        "id": "q_d4c3b2",
        "q": "El animal del escudo del Atlético, tomado directamente del escudo de Madrid, ¿cuál es?",
        "o": [
          "Un oso empinado sobre un madroño",
          "Un león",
          "Un lobo",
          "Un águila"
        ],
        "a": 0,
        "hint": "'El Oso y el Madroño' simboliza la ciudad desde la Edad Media; hoy una estatua se alza a las puertas del Metropolitano.",
        "en": "A bear reaching up a strawberry tree"
      },
      {
        "id": "q_6573e5",
        "q": "En la última jornada de la temporada 2013-14, el Atlético selló el título de Liga con un empate 1-1 en el Camp Nou gracias al cabezazo de un defensa. ¿Quién fue?",
        "o": [
          "Diego Godín",
          "Miranda",
          "Filipe Luís",
          "Juanfran"
        ],
        "a": 0,
        "hint": "El uruguayo cabeceó un córner en el minuto 49, y el 1-1 dio al Atlético su primera Liga desde 1996.",
        "en": "Diego Godín"
      },
      {
        "id": "q_c80511",
        "q": "¿Quién marcó el gol del Atlético en la final de 2014, antes de que Sergio Ramos rompiera el corazón colchonero en el descuento?",
        "o": [
          "Diego Godín",
          "Diego Costa",
          "Raúl García",
          "Koke"
        ],
        "a": 0,
        "hint": "Fue el mismo que había cabeceado el gol del título en el Camp Nou la semana anterior: Godín marcó en la jornada decisiva de LaLiga y también en la final europea de aquella temporada.",
        "en": "Diego Godín"
      },
      {
        "id": "q_e2ed2a",
        "q": "¿Quién es el máximo goleador histórico del Atlético de Madrid, tras superar en 2024 a la leyenda del club Luis Aragonés?",
        "o": [
          "Antoine Griezmann",
          "Fernando Torres",
          "Diego Costa",
          "Radamel Falcao"
        ],
        "a": 0,
        "hint": "Las dos etapas del francés en el club le permitieron superar en enero de 2024 el récord que Aragonés ostentaba desde hacía décadas.",
        "en": "Antoine Griezmann"
      },
      {
        "id": "q_35f0bf",
        "q": "¿Qué entrenador llevó al Atlético de Madrid al histórico Doblete de Liga y Copa de 1995-96, el único doblete nacional en la historia del club?",
        "o": [
          "Radomir Antić",
          "Luis Aragonés",
          "César Luis Menotti",
          "Javier Aguirre"
        ],
        "a": 0,
        "hint": "El entrenador serbio es el único hombre que ha dirigido a los tres: Real Madrid, Barcelona y Atlético.",
        "en": "Radomir Antić"
      },
      {
        "id": "q_825f86",
        "q": "En 2000, en la era de Jesús Gil, el Atlético sufrió una humillación. ¿Cuál?",
        "o": [
          "El descenso a Segunda División",
          "La expulsión de las competiciones europeas",
          "Una resta de puntos por impago de salarios",
          "El cierre del estadio por incidentes de la afición"
        ],
        "a": 0,
        "hint": "La propia publicidad del club lo llamó 'un añito en el infierno', pero hicieron falta dos temporadas en la categoría de plata para volver a subir.",
        "en": "Relegation to the Segunda División"
      },
      {
        "id": "q_8f9db2",
        "q": "El estadio en el que el Atlético jugó durante décadas hasta 2017 estaba a orillas de un río de Madrid. ¿Cuál?",
        "o": [
          "Manzanares",
          "Jarama",
          "Henares",
          "Tajo"
        ],
        "a": 0,
        "hint": "El Vicente Calderón, bautizado en honor a un presidente muy querido, abrazaba el Manzanares antes de la mudanza al Metropolitano en 2017.",
        "en": "Manzanares"
      },
      {
        "id": "q_e2adde",
        "q": "La filosofía defensiva, de desgaste físico y obsesión por el balón parado que Simeone implantó en el Atlético se conoce popularmente como…",
        "o": [
          "Cholismo",
          "Tiki-taka",
          "Catenaccio",
          "Gegenpressing"
        ],
        "a": 0,
        "hint": "Bautizado por su apodo 'Cholo', prima la organización y la garra sobre la estética: lo contrario del brillo galáctico del vecino de la ciudad.",
        "en": "Cholismo"
      },
      {
        "id": "q_451951",
        "q": "¿En qué final de la Liga Europa marcó Diego Forlán los dos goles del Atlético de Madrid para ganar al Fulham?",
        "o": [
          "2010",
          "2012",
          "2018",
          "2014"
        ],
        "a": 0,
        "hint": "El doblete del uruguayo en Hamburgo, con un gol decisivo en el minuto 116 de la prórroga, dio al club su primer título europeo en décadas.",
        "en": "2010"
      },
      {
        "id": "q_e050c9",
        "q": "¿Quién marcó dos goles en la final de la Liga Europa de 2018, un 3-0 al Marsella en Lyon?",
        "o": [
          "Antoine Griezmann",
          "Diego Costa",
          "Kevin Gameiro",
          "Ángel Correa"
        ],
        "a": 0,
        "hint": "Su doblete, que le valió el premio al mejor del partido, llegó el año antes de su fichaje por el Barcelona; el capitán Gabi anotó el tercero a bocajarro.",
        "en": "Antoine Griezmann"
      },
      {
        "id": "q_f6d25e",
        "q": "La victoria del Atlético en la final de la Copa del Rey de 2013 fue especialmente dulce por dónde se jugó y contra quién. ¿Cuál fue el escenario y el rival?",
        "o": [
          "En el Bernabéu, contra el Real Madrid",
          "En el Camp Nou, contra el Barcelona",
          "En Mestalla, contra el Valencia",
          "En el Calderón, contra el Sevilla"
        ],
        "a": 0,
        "hint": "Los goles de Diego Costa y Miranda pusieron fin a 14 años y 25 partidos sin ganar al eterno rival, y encima en su propia casa.",
        "en": "At the Bernabéu against Real Madrid"
      },
      {
        "id": "q_c9bf32",
        "q": "En 2026, ¿quién ostenta el récord de partidos en la historia del Atlético de Madrid, superando los 700 encuentros como jugador de un solo club?",
        "o": [
          "Koke",
          "Gabi",
          "Adelardo",
          "Tomás Reñones"
        ],
        "a": 0,
        "hint": "El centrocampista y capitán formado en la cantera pulverizó los 553 partidos que Adelardo tenía desde hacía décadas, y siguió sumando.",
        "en": "Koke"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del Atlético?",
      "tasterPh": "Toca una opción para empezar",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del Atlético",
      "playSub": "Toca una respuesta para comprobarla — acierto o fallo al instante, y la historia detrás.",
      "faqH": "Preguntas frecuentes",
      "aboutQ": "Sobre las preguntas",
      "bandH": "¿Crees que sabes del Atlético? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del Atlético. La original, en inglés, está aquí:",
      "alsoLink": "Atlético Madrid quiz (English)",
      "statsLine": "Del Metropolitano al Calderón: la historia rojiblanca, pregunta a pregunta."
    }
  },
  {
    "club": "Real Betis",
    "slug": "real-betis",
    "lang": "es",
    "name": "Real Betis",
    "h1": "Quiz del Real Betis",
    "title": "Quiz del Real Betis — Trivia verdiblanca | Ball IQ",
    "description": "Quiz gratis del Real Betis con respuestas explicadas: la Liga de 1935, las Copas del Rey de 1977, 2005 y 2022, Joaquín y El Gran Derbi.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas del Betis con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "El Real Betis Balompié nació en Sevilla en 1907 y desde entonces vive el fútbol como pocos clubes del mundo. Este quiz gratuito recorre todo el arco verdiblanco: la Liga de 1934-35 con Patrick O'Connell en el banquillo, la Copa del Rey de 1977 decidida en una tanda de penaltis interminable, la de 2005, la de 2022 levantada en La Cartuja ante el Valencia y, en 2025, la primera gran final europea de la historia del club.",
      "Las preguntas se ponen difíciles de verdad: el récord mundial de traspaso que el Betis pagó por Denílson en 1998, el descenso de la 1999-2000, el 1-0 al Chelsea en casa en su estreno en la Liga de Campeones, los 521 partidos de Joaquín. Cuando un dato no se puede verificar, la pregunta no se publica.",
      "Cada respuesta trae una explicación escrita, así que fallar también enseña algo sobre cómo el Betis llegó hasta aquí — y sobre por qué en Sevilla se canta '¡Viva el Betis manque pierda!'."
    ],
    "faq": [
      {
        "q": "¿El quiz del Real Betis es gratis?",
        "a": "Sí. Se juega aquí mismo, en el navegador, sin registro y sin descargar nada. Todas las preguntas de esta página son gratuitas."
      },
      {
        "q": "¿Qué temas cubre?",
        "a": "La fundación de 1907 y el origen del nombre, la Liga de 1934-35, las Copas del Rey de 1977, 2005 y 2022, el Benito Villamarín y Heliópolis, la etapa de Denílson, el descenso de la 1999-2000, la Liga de Campeones de 2005-06, Joaquín, Serra Ferrer, Setién y Pellegrini, y El Gran Derbi. Va de fácil a realmente difícil."
      },
      {
        "q": "¿De dónde salen las preguntas?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale."
      },
      {
        "q": "¿La aplicación Ball IQ está en español?",
        "a": "Todavía no: esta página está en español, pero la app está en inglés. Estamos midiendo el interés antes de traducirla; si has llegado hasta aquí, ya nos estás ayudando a decidirlo."
      }
    ],
    "taster": [
      {
        "id": "q_4664f8",
        "q": "¿En qué año se fundó el Real Betis?",
        "o": [
          "1899",
          "1907",
          "1914",
          "1923"
        ],
        "a": 1,
        "hint": "El Real Betis Balompié se fundó en Sevilla el 12 de septiembre de 1907, originalmente con otro nombre.",
        "en": "1907"
      },
      {
        "id": "q_a97efe",
        "q": "En el nombre del Real Betis, ¿cuál es la traducción al inglés de la palabra 'Real'?",
        "o": [
          "Royal",
          "Genuine",
          "River",
          "Regional"
        ],
        "a": 0,
        "hint": "'Real' se traduce al inglés como 'Royal' en los nombres de clubes españoles, y refleja el patronazgo real concedido en 1914.",
        "en": "Royal"
      },
      {
        "id": "q_8715f1",
        "q": "El Real Betis juega con camiseta de rayas verticales de ¿qué dos colores?",
        "o": [
          "Rojo y blanco",
          "Azul y blanco",
          "Verde y blanco",
          "Verde y negro"
        ],
        "a": 2,
        "hint": "El Betis ha vestido rayas verticales verdiblancas a lo largo de toda su historia.",
        "en": "Green and white"
      },
      {
        "id": "q_beb24b",
        "q": "El famoso cántico bético '¡Viva el Betis manque pierda!' expresa ¿qué sentimiento?",
        "o": [
          "El Betis ganará todos los partidos",
          "Viva el Betis aunque pierda",
          "El Betis no teme a ningún rival",
          "El Betis es el orgullo de España"
        ],
        "a": 1,
        "hint": "'Manque' es una forma arcaica de 'aunque', así que el cántico significa 'aunque pierda': un lema que celebra la lealtad incondicional.",
        "en": "Long live Betis even when they lose"
      },
      {
        "id": "q_222eff",
        "q": "El Real Betis disputa el derbi sevillano, 'El Gran Derbi', ¿contra qué club?",
        "o": [
          "Sevilla FC",
          "Real Zaragoza",
          "Cádiz CF",
          "Málaga CF"
        ],
        "a": 0,
        "hint": "El Gran Derbi es la feroz rivalidad ciudadana entre el Real Betis y el Sevilla FC.",
        "en": "Sevilla FC"
      },
      {
        "id": "q_c3703c",
        "q": "¿En qué año levantó el Real Betis la Copa del Rey por primera vez?",
        "o": [
          "1968",
          "1977",
          "1985",
          "1992"
        ],
        "a": 1,
        "hint": "El Betis ganó su primera Copa del Rey en 1977 tras una final dramática.",
        "en": "1977"
      },
      {
        "id": "q_e4c9f5",
        "q": "En 1998, el Real Betis sorprendió al fútbol pagando un récord mundial de traspaso por ¿qué delantero brasileño?",
        "o": [
          "Sávio",
          "Denílson",
          "Amoroso",
          "Élber"
        ],
        "a": 1,
        "hint": "El Betis batió el récord mundial de traspasos para fichar al joven extremo brasileño Denílson en 1998.",
        "en": "Denílson"
      },
      {
        "id": "q_5d4580",
        "q": "El Real Betis disputó en 2025 la primera gran final europea de su historia. ¿Qué club le ganó?",
        "o": [
          "Chelsea",
          "Fiorentina",
          "Djurgården",
          "Legia de Varsovia"
        ],
        "a": 0,
        "hint": "El Betis ganaba al descanso en Breslavia, pero el Chelsea marcó cuatro en la segunda parte y ganó la final de la Conference League por 4-1.",
        "en": "Chelsea"
      },
      {
        "id": "q_50f994",
        "q": "El ídolo bético Joaquín dejó el club en 2006 para fichar por ¿qué equipo español, antes de volver a casa en 2015?",
        "o": [
          "Atlético de Madrid",
          "Villarreal",
          "Valencia",
          "Real Madrid"
        ],
        "a": 2,
        "hint": "Fichó por el Valencia por unos 25 millones de euros en agosto de 2006, después jugó en el Málaga y la Fiorentina, y volvió al Betis en 2015.",
        "en": "Valencia"
      },
      {
        "id": "q_391de4",
        "q": "El Gran Derbi, una de las rivalidades más pasionales de España, es un derbi ciudadano que se disputa en ¿qué ciudad?",
        "o": [
          "Madrid",
          "Valencia",
          "Sevilla",
          "Bilbao"
        ],
        "a": 2,
        "hint": "El Gran Derbi es el derbi de la ciudad de Sevilla entre sus dos grandes clubes.",
        "en": "Seville"
      }
    ],
    "sample": [
      {
        "id": "q_0c5f58",
        "q": "¿Con qué apodo, basado en sus colores, se conoce ampliamente al Real Betis?",
        "o": [
          "Blaugrana",
          "Verdiblancos",
          "Rojiblancos",
          "Colchoneros"
        ],
        "a": 1,
        "hint": "'Verdiblancos' es el apodo tradicional del club sevillano Real Betis.",
        "en": "Verdiblancos"
      },
      {
        "id": "q_28d628",
        "q": "El 'Betis' del nombre del club viene de Baetis, el nombre romano de ¿qué río andaluz?",
        "o": [
          "Guadalete",
          "Guadiana",
          "Genil",
          "Guadalquivir"
        ],
        "a": 3,
        "hint": "Baetis era el nombre romano del gran río que atraviesa Sevilla.",
        "en": "Guadalquivir"
      },
      {
        "id": "q_330f59",
        "q": "El Real Betis ganó el título de Liga por primera vez, ¿en qué temporada?",
        "o": [
          "1929-30",
          "1934-35",
          "1948-49",
          "1962-63"
        ],
        "a": 1,
        "hint": "A las órdenes del entrenador irlandés Patrick O'Connell, el Betis se proclamó campeón de España en la temporada 1934-35.",
        "en": "1934-35"
      },
      {
        "id": "q_289209",
        "q": "En 1961, el estadio del Real Betis pasó a llamarse como ¿qué expresidente del club, que había comprado el campo?",
        "o": [
          "Ramón Sánchez-Pizjuán",
          "Benito Villamarín",
          "Manuel Ruiz de Lopera",
          "Luis del Sol"
        ],
        "a": 1,
        "hint": "Benito Villamarín, presidente entre 1955 y 1965, compró el estadio, y en 1961 el campo pasó a llevar su nombre en su honor.",
        "en": "Benito Villamarín"
      },
      {
        "id": "q_39acdb",
        "q": "¿Quién es el máximo goleador histórico del Real Betis?",
        "o": [
          "Poli Rincón",
          "Alfonso Pérez",
          "Jorge Molina",
          "Rubén Castro"
        ],
        "a": 3,
        "hint": "Rubén Castro llegó al Betis en 2010 y se marchó en 2018 como máximo goleador de la historia del club, con casi 150 goles, tras ayudar al equipo a ascender dos veces a Primera División.",
        "en": "Rubén Castro"
      },
      {
        "id": "q_c706d3",
        "q": "El Real Betis ganó su primera Copa del Rey en 1977 con una victoria en la final ante ¿qué club?",
        "o": [
          "Real Sociedad",
          "Deportivo Alavés",
          "Athletic Bilbao",
          "Racing de Santander"
        ],
        "a": 2,
        "hint": "El Betis derrotó al Athletic Bilbao para conquistar su primera Copa del Rey en 1977.",
        "en": "Athletic Bilbao"
      },
      {
        "id": "q_7c8718",
        "q": "La final de la Copa del Rey de 1977, primer título copero del Real Betis, ¿cómo se decidió finalmente tras un 2-2?",
        "o": [
          "Un partido de desempate",
          "Una tanda de penaltis",
          "Un gol de oro",
          "Un sorteo a cara o cruz"
        ],
        "a": 1,
        "hint": "Tras el 2-2 en la prórroga, el Betis se impuso en una interminable tanda de penaltis para ganar su primera Copa del Rey.",
        "en": "A penalty shootout"
      },
      {
        "id": "q_043441",
        "q": "El Real Betis ganó la final de la Copa del Rey de 2005 ante ¿qué club?",
        "o": [
          "Espanyol",
          "Getafe",
          "Osasuna",
          "Real Zaragoza"
        ],
        "a": 2,
        "hint": "El Betis ganó 2-1 a Osasuna en la prórroga para conquistar la Copa del Rey de 2005.",
        "en": "Osasuna"
      },
      {
        "id": "q_d4f0fa",
        "q": "Incluyendo el triunfo de 2005, ¿cuántas Copas del Rey había ganado el Real Betis a finales de 2005?",
        "o": [
          "Una",
          "Dos",
          "Tres",
          "Cuatro"
        ],
        "a": 1,
        "hint": "En 2005 el Betis había levantado la Copa del Rey dos veces: el triunfo de 2005 se sumaba a otro de varias décadas antes.",
        "en": "Two"
      },
      {
        "id": "q_98d71f",
        "q": "El Real Betis ganó la final de la Copa del Rey de 2022, ¿ante qué club?",
        "o": [
          "Levante",
          "Espanyol",
          "Valencia",
          "Real Sociedad"
        ],
        "a": 2,
        "hint": "El Betis venció al Valencia en la tanda de penaltis para levantar la Copa del Rey de 2022.",
        "en": "Valencia"
      },
      {
        "id": "q_a91e9d",
        "q": "La final de la Copa del Rey de 2022 que ganó el Real Betis se disputó en ¿qué estadio de Sevilla?",
        "o": [
          "Estadio de La Cartuja",
          "Ramón Sánchez-Pizjuán",
          "Santiago Bernabéu",
          "La Rosaleda"
        ],
        "a": 0,
        "hint": "La final de 2022 se jugó en el Estadio de La Cartuja, en Sevilla.",
        "en": "Estadio de La Cartuja"
      },
      {
        "id": "q_128cca",
        "q": "¿Qué rey de España entregó el trofeo al capitán del Real Betis tras la final de la Copa del Rey de 2022?",
        "o": [
          "Juan Carlos I",
          "Felipe VI",
          "Alfonso XIII",
          "Felipe V"
        ],
        "a": 1,
        "hint": "El rey Felipe VI entregó la Copa del Rey de 2022 al capitán bético, vencedor de la final.",
        "en": "Felipe VI"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del Betis?",
      "tasterPh": "Preguntas rápidas para medir tu Ball IQ bético.",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del Betis",
      "playSub": "Toca una respuesta para comprobarla — acierto o fallo al instante, y la historia detrás.",
      "faqH": "Quiz del Real Betis — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz del Real Betis",
      "bandH": "¿Crees que sabes del Betis? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del Betis. La original, en inglés, está aquí:",
      "alsoLink": "Real Betis quiz (English)",
      "statsLine": "Gratis · Preguntas del Betis con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "Athletic Bilbao",
    "slug": "athletic-bilbao",
    "lang": "es",
    "name": "Athletic Bilbao",
    "h1": "Quiz del Athletic de Bilbao",
    "title": "Quiz del Athletic de Bilbao — Los Leones | Ball IQ",
    "description": "Quiz gratis del Athletic de Bilbao con respuestas explicadas: la cantera, San Mamés, Clemente, Bielsa, la Copa del Rey de 2024 y La Gabarra.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas del Athletic con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "El Athletic Club nació en 1898 y desde entonces juega a otra cosa. Los Leones visten unas de las rayas rojiblancas más reconocibles de España, fueron uno de los clubes fundadores de la Primera División en 1929 y siguen fieles a una filosofía poco común entre los grandes: solo fichan a jugadores nacidos en el País Vasco o formados allí. La cantera se trabaja en Lezama, abierto en 1971, y el escaparate es San Mamés: el original se inauguró en 1913 y el actual, en 2013, con un aforo cercano a los 53.000. Ni el nombre se libró de la historia, porque la castellanización franquista obligó a cambiar el 'Athletic' inglés por 'Atlético de Bilbao' antes de que el club recuperara el suyo. Y el partido que de verdad para la semana es el derbi vasco contra la Real Sociedad.",
      "La sala de trofeos se llenó pronto. El primer título de Liga llegó en 1929-30, en los primeros años de la competición, y el equipo dominador de finales de los veinte y principios de los treinta lo construyó un inglés con bombín, Fred Pentland, al que en Bilbao aún se recuerda como 'el Bombín'. A mediados de los cuarenta llegaron tres Copas seguidas —1943, 1944 y 1945— y en 1955-56 el eslovaco Ferdinand Daučík firmó el doblete, ganando la Liga por un solo punto. El último gran ciclo lo dirigió Javier Clemente: campeón en 1982-83, campeón otra vez en 1983-84 y doblete con la Copa. A mediados de los ochenta el Athletic acumulaba ocho campeonatos de Primera y disputaba la Copa de Europa como vigente campeón de España.",
      "En Europa la historia va de noches grandes y finales que se escaparon. En 1977 el Athletic llegó a la final de la Copa de la UEFA y la perdió contra la Juventus por el valor doble de los goles a domicilio, con 2-2 en el global. El subcampeonato de Liga de 1997-98, con Luis Fernández en el banquillo, devolvió al club a la Liga de Campeones. En 2012, el Athletic de Marcelo Bielsa alcanzó la final de la Liga Europa —perdida 3-0 en Bucarest ante el Atlético de Madrid— y también la de Copa. Dos años después, eliminó al Nápoles en la previa y selló en el nuevo San Mamés el billete a la fase de grupos. En 2015 llegó la Supercopa de España, con triplete de Aritz Aduriz en la ida. La final de Copa de 2021 acabó en 4-0 para el Barcelona, con doblete de Messi; la de 2024, en La Cartuja y ante el Mallorca, se decidió en los penaltis por 4-2 y devolvió la Copa a Bilbao con Ernesto Valverde. La gabarra volvió a bajar por la ría, como viene haciendo desde 1983.",
      "Y luego están los nombres. Telmo Zarra, cuyo apellido da nombre al trofeo del máximo goleador español. José Ángel Iribar, portero y capitán, que ayudó a sacar al campo la ikurriña cuando todavía estaba prohibida, en diciembre de 1976. Andoni Goikoetxea, 'el Carnicero de Bilbao' desde aquella entrada a Maradona en el Camp Nou en 1983. Julen Guerrero, ídolo absoluto de los noventa. Andoni Zubizarreta, cuatro Mundiales con España. Fernando Llorente, campeón del mundo en 2010 siendo jugador del Athletic, y Nico Williams, canterano y campeón de la Eurocopa 2024. Por el camino, Lezama surtió al fútbol europeo: Javi Martínez al Bayern de Múnich en 2012, Ander Herrera al Manchester United en 2014, Aymeric Laporte al Manchester City y Kepa al Chelsea en 2018 por un récord mundial para un portero. Ahora toca ver cuánto de todo esto te sabes de verdad.\n"
    ],
    "faq": [
      {
        "q": "¿El quiz del Athletic de Bilbao es gratis?",
        "a": "Sí. Se juega aquí mismo, en el navegador, sin registro y sin descargar nada. Todas las preguntas de esta página son gratuitas."
      },
      {
        "q": "¿Qué temas cubre?",
        "a": "La historia del club desde 1898, la filosofía de cantera y Lezama, los dos San Mamés, las Ligas de Pentland y de Javier Clemente, las Copas de los años cuarenta y el doblete de 1955-56, las noches europeas de 1977, 2012 y 2014, la Copa del Rey de 2024 y los ídolos: Zarra, Iribar, Guerrero, Zubizarreta, Llorente, Aduriz, Kepa, Laporte y Nico Williams. Va de fácil a realmente difícil."
      },
      {
        "q": "¿De dónde salen las preguntas?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale."
      },
      {
        "q": "¿La aplicación Ball IQ está en español?",
        "a": "Todavía no: esta página está en español, pero la app está en inglés. Estamos midiendo el interés antes de traducirla, así que si has llegado hasta aquí ya nos estás ayudando a decidirlo."
      }
    ],
    "taster": [
      {
        "id": "q_49a5a7",
        "q": "¿En qué año se fundó el Athletic Club (Athletic de Bilbao)?",
        "o": [
          "1912",
          "1878",
          "1898",
          "1928"
        ],
        "a": 2,
        "hint": "El Athletic se fundó en 1898, lo que lo convierte en uno de los clubes de fútbol más antiguos de España.",
        "en": "1898"
      },
      {
        "id": "q_b19250",
        "q": "¿Cuál es el apodo del Athletic de Bilbao?",
        "o": [
          "Los Toros",
          "Los Leones",
          "Las Águilas",
          "Los Lobos"
        ],
        "a": 1,
        "hint": "Se les conoce como Los Leones.",
        "en": "The Lions"
      },
      {
        "id": "q_ec0a38",
        "q": "¿Cuáles son los colores tradicionales de la primera equipación del Athletic de Bilbao?",
        "o": [
          "Rayas azules y blancas",
          "Todo de rojo",
          "Rayas blancas y negras",
          "Rayas verticales rojiblancas"
        ],
        "a": 3,
        "hint": "Su camiseta a rayas rojiblancas es una de las más reconocibles de España.",
        "en": "Red-and-white stripes"
      },
      {
        "id": "q_a501aa",
        "q": "La particular filosofía de fichajes del Athletic de Bilbao limita sus incorporaciones a jugadores con ¿qué característica?",
        "o": [
          "Solo nacionalidad española",
          "Raíces vascas o formación en el País Vasco",
          "Solo canteranos del club",
          "Solo jugadores sub-23"
        ],
        "a": 1,
        "hint": "La célebre política de cantera limita la plantilla a jugadores nacidos en el País Vasco o formados allí.",
        "en": "Basque roots or developed in the Basque region"
      },
      {
        "id": "q_bf668b",
        "q": "El Athletic de Bilbao fue uno de los clubes fundadores de la Primera División española, que arrancó ¿en qué año?",
        "o": [
          "1929",
          "1902",
          "1945",
          "1953"
        ],
        "a": 0,
        "hint": "Fue uno de los clubes fundadores de la primera edición de la Primera División, en 1929.",
        "en": "1929"
      },
      {
        "id": "q_fe937c",
        "q": "¿Cómo celebra tradicionalmente el Athletic de Bilbao sus grandes títulos en la ciudad?",
        "o": [
          "En una gabarra por la ría (La Gabarra)",
          "En autobuses descubiertos",
          "A caballo por el casco viejo",
          "Con una procesión de antorchas por el monte"
        ],
        "a": 0,
        "hint": "La Gabarra, una barcaza fluvial, pasea los títulos por la ría del Nervión desde 1983.",
        "en": "On a barge (La Gabarra) along the river"
      },
      {
        "id": "q_78bdfa",
        "q": "El disputadísimo 'derbi vasco' del Athletic de Bilbao se juega contra ¿qué club vecino?",
        "o": [
          "Real Sociedad",
          "Osasuna",
          "Deportivo Alavés",
          "SD Eibar"
        ],
        "a": 0,
        "hint": "La Real Sociedad, de San Sebastián, es el gran rival vasco del Athletic.",
        "en": "Real Sociedad"
      },
      {
        "id": "q_d74071",
        "q": "¿Qué extremo formado en el Athletic de Bilbao ganó la Eurocopa 2024 con España?",
        "o": [
          "Nico Williams",
          "Iker Muniain",
          "Óscar de Marcos",
          "Unai Gómez"
        ],
        "a": 0,
        "hint": "Nico Williams, canterano del Athletic, marcó en la final de la Eurocopa 2024 que ganó España.",
        "en": "Nico Williams"
      },
      {
        "id": "q_9f86b8",
        "q": "En enero de 2018 el Athletic de Bilbao vendió al defensa Aymeric Laporte, entonces la venta más cara de su historia, ¿a qué club?",
        "o": [
          "Manchester City",
          "Chelsea",
          "Paris Saint-Germain",
          "Bayern de Múnich"
        ],
        "a": 0,
        "hint": "Laporte fichó por el Manchester City por unos 65 millones de euros, el mayor traspaso cobrado por el Athletic hasta entonces.",
        "en": "Manchester City"
      },
      {
        "id": "q_c64db6",
        "q": "Como vigente campeón de la Liga española, ¿en qué competición europea participó el Athletic de Bilbao a mediados de los años ochenta?",
        "o": [
          "La Recopa de Europa",
          "La Copa de la UEFA",
          "La Copa de Europa",
          "La Copa Intertoto"
        ],
        "a": 2,
        "hint": "Los campeones nacionales de aquella época entraban en la Copa de Europa, antecesora de la Liga de Campeones.",
        "en": "The European Cup"
      }
    ],
    "sample": [
      {
        "id": "q_b87434",
        "q": "El estadio original de San Mamés se inauguró ¿en qué año?",
        "o": [
          "1898",
          "1927",
          "1913",
          "1950"
        ],
        "a": 2,
        "hint": "El primer San Mamés se inauguró en 1913 y acogió en sus inicios un partido contra el Racing de Irún.",
        "en": "1913"
      },
      {
        "id": "q_9b259e",
        "q": "El actual San Mamés, ya reconstruido, se inauguró ¿en qué año?",
        "o": [
          "2004",
          "2013",
          "2016",
          "2009"
        ],
        "a": 1,
        "hint": "El nuevo San Mamés se inauguró en 2013 con un aforo cercano a los 53.000 espectadores.",
        "en": "2013"
      },
      {
        "id": "q_df92a5",
        "q": "La cantera y la ciudad deportiva del Athletic de Bilbao están en ¿qué localidad cercana a Bilbao?",
        "o": [
          "Zubieta",
          "Valdebebas",
          "Lezama",
          "Sant Joan Despí"
        ],
        "a": 2,
        "hint": "Lezama, abierto en 1971, es el corazón de la célebre cantera del Athletic.",
        "en": "Lezama"
      },
      {
        "id": "q_cf44a2",
        "q": "A mediados de los años cuarenta el Athletic ganó la Copa tres años seguidos, empezando ¿en qué año?",
        "o": [
          "1943",
          "1942",
          "1944",
          "1945"
        ],
        "a": 0,
        "hint": "El Athletic levantó la Copa (entonces Copa del Generalísimo) en 1943, 1944 y 1945.",
        "en": "1943"
      },
      {
        "id": "q_646173",
        "q": "¿En qué temporada ganó el Athletic de Bilbao su primer título de Liga?",
        "o": [
          "1934-35",
          "1929-30",
          "1942-43",
          "1955-56"
        ],
        "a": 1,
        "hint": "El Athletic se proclamó campeón de España por primera vez en 1929-30, en los primeros años de la Liga.",
        "en": "1929–30"
      },
      {
        "id": "q_ae203f",
        "q": "¿En qué temporada ganó el Athletic de Bilbao el segundo de sus dos títulos de Liga consecutivos de principios de los ochenta?",
        "o": [
          "1983-84",
          "1981-82",
          "1982-83",
          "1984-85"
        ],
        "a": 0,
        "hint": "Tras el campeonato de 1982-83, el Athletic revalidó el título de Liga en 1983-84.",
        "en": "1983–84"
      },
      {
        "id": "q_19d0f3",
        "q": "A mediados de los años ochenta, ¿cuántos títulos de Liga había ganado el Athletic de Bilbao?",
        "o": [
          "Tres",
          "Cinco",
          "Ocho",
          "Doce"
        ],
        "a": 2,
        "hint": "El Athletic sumaba ocho campeonatos de Primera a mediados de los ochenta.",
        "en": "Eight"
      },
      {
        "id": "q_e8d4db",
        "q": "El Athletic de Bilbao ganó la final de la Copa del Rey de 2024 en los penaltis ¿contra qué club?",
        "o": [
          "Sevilla",
          "Real Betis",
          "Valencia",
          "Mallorca"
        ],
        "a": 3,
        "hint": "El Athletic se impuso al Mallorca por 4-2 en los penaltis tras el 1-1.",
        "en": "Mallorca"
      },
      {
        "id": "q_804c9b",
        "q": "¿En qué estadio se disputó la final de la Copa del Rey de 2024?",
        "o": [
          "La Cartuja, Sevilla",
          "Santiago Bernabéu",
          "Metropolitano",
          "Mestalla"
        ],
        "a": 0,
        "hint": "La final se jugó en el estadio neutral de La Cartuja, en Sevilla.",
        "en": "La Cartuja"
      },
      {
        "id": "q_a601fe",
        "q": "El premio de la Liga al máximo goleador español lleva el nombre de ¿qué delantero del Athletic de Bilbao?",
        "o": [
          "Telmo Zarra",
          "Aritz Aduriz",
          "Julen Guerrero",
          "Dani"
        ],
        "a": 0,
        "hint": "El Trofeo Zarra homenajea a Telmo Zarra, un delantero muy goleador de los años cuarenta y cincuenta.",
        "en": "Telmo Zarra"
      },
      {
        "id": "q_51d1f7",
        "q": "¿Qué mediapunta de un solo club fue el emblema y el ídolo de la afición del Athletic de Bilbao durante los años noventa?",
        "o": [
          "Julen Guerrero",
          "Joseba Etxeberria",
          "Ismael Urzaiz",
          "Cuco Ziganda"
        ],
        "a": 0,
        "hint": "Julen Guerrero, organizador salido de la cantera, se convirtió en icono de los noventa e internacional con España.",
        "en": "Julen Guerrero"
      },
      {
        "id": "q_774246",
        "q": "¿Qué veterano delantero marcó un triplete en el partido de ida de la Supercopa de España que el Athletic de Bilbao ganó en 2015?",
        "o": [
          "Iker Muniain",
          "Aritz Aduriz",
          "Iñaki Williams",
          "Markel Susaeta"
        ],
        "a": 1,
        "hint": "Aritz Aduriz, con 34 años, marcó tres en el 4-0 de la ida ante el Barcelona.",
        "en": "Aritz Aduriz"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del Athletic?",
      "tasterPh": "Unas preguntas rápidas para medir tu Ball IQ del Athletic.",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del Athletic",
      "playSub": "Toca una respuesta para comprobarla — acierto o fallo al instante, y la historia detrás.",
      "faqH": "Quiz del Athletic de Bilbao — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz del Athletic de Bilbao",
      "bandH": "¿Crees que sabes del Athletic? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del Athletic. La original, en inglés, está aquí:",
      "alsoLink": "Athletic Bilbao quiz (English)",
      "statsLine": "Gratis · Preguntas del Athletic con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "Valencia",
    "slug": "valencia",
    "lang": "es",
    "name": "Valencia",
    "h1": "Quiz del Valencia CF",
    "title": "Quiz del Valencia CF — Trivia de Mestalla | Ball IQ",
    "description": "Quiz gratis del Valencia CF con respuestas explicadas: Mestalla, las finales de 2000 y 2001, la era Benítez, David Villa y la Copa del Rey de 2019.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas del Valencia con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "Pocos campos de España se levantan como Mestalla. El Valencia juega ahí desde 1923, con el murciélago en el escudo y Los Che empujando desde la grada. Este quiz gratuito recorre todo el arco moderno del club: las dos finales seguidas de la Liga de Campeones con Héctor Cúper en 2000 y 2001, el doblete de Rafael Benítez en 2003-04 con la Liga y la Copa de la UEFA, los goles de David Villa, y la Copa del Rey levantada en 2019, la temporada del centenario.",
      "Las preguntas van en serio. Empiezan por lo que sabe cualquier aficionado —el estadio, el apodo, el escudo— y acaban en la tanda de penaltis de Milán: quién falló el último lanzamiento y quién se lo paró. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale.",
      "Todas las respuestas del set del Valencia llevan una explicación escrita, así que fallar también enseña algo: por qué Benítez ganó lo que ganó, cómo acabó Alfredo Di Stéfano en el banquillo de Mestalla o de dónde salió aquel murciélago. Si os creéis que os lo sabéis todo del Valencia, aquí se ve rápido."
    ],
    "faq": [
      {
        "q": "¿El quiz del Valencia CF es gratis?",
        "a": "Sí. Se juega aquí mismo en el navegador, sin registro y sin descargar nada. Todas las preguntas de esta página son gratuitas."
      },
      {
        "q": "¿Qué temas cubre?",
        "a": "Historia del club, Mestalla y el escudo, la Copa de Ferias de los años sesenta, la Recopa de 1980, Mario Kempes, las finales europeas de 2000 y 2001, el doblete de Benítez en 2004, David Villa y David Silva, la Copa del Rey de 2019 y los récords del club. Va de fácil a realmente difícil."
      },
      {
        "q": "¿De dónde salen las preguntas?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale."
      },
      {
        "q": "¿La aplicación Ball IQ está en español?",
        "a": "Todavía no: esta página está en español, pero la app está en inglés. Estamos midiendo el interés antes de traducirla, así que si has llegado hasta aquí ya nos estás ayudando a decidirlo."
      }
    ],
    "taster": [
      {
        "id": "q_8364ea",
        "q": "¿Cómo se llama el estadio del Valencia?",
        "o": [
          "La Rosaleda",
          "Mestalla",
          "El Sadar",
          "Balaídos"
        ],
        "a": 1,
        "hint": "El Valencia juega en Mestalla desde 1923; el nombre viene de la acequia que pasaba junto al solar.",
        "en": "Mestalla"
      },
      {
        "id": "q_12003a",
        "q": "¿Con qué apodo se conoce habitualmente al Valencia CF?",
        "o": [
          "Los Colchoneros",
          "Los Leones",
          "Los Che",
          "Los Blanquiazules"
        ],
        "a": 2,
        "hint": "«Che» es una interjección valenciana, y tanto el club como su afición son conocidos desde hace mucho como Los Che.",
        "en": "Los Che"
      },
      {
        "id": "q_3ba968",
        "q": "¿Qué animal aparece en el escudo del Valencia CF?",
        "o": [
          "Un murciélago",
          "Un águila",
          "Un león",
          "Un toro"
        ],
        "a": 0,
        "hint": "El murciélago corona el escudo del Valencia, tomado del escudo de armas de la ciudad de Valencia.",
        "en": "A bat"
      },
      {
        "id": "q_8b7c4f",
        "q": "El Valencia perdió la final de la Liga de Campeones de 2000 ante ¿qué club?",
        "o": [
          "Barcelona",
          "Atlético Madrid",
          "Deportivo La Coruña",
          "Real Madrid"
        ],
        "a": 3,
        "hint": "El Real Madrid ganó 3-0 al Valencia en París en la primera final de la Copa de Europa entre dos equipos españoles.",
        "en": "Real Madrid"
      },
      {
        "id": "q_2cbf81",
        "q": "El Valencia perdió la final de la Liga de Campeones de 2001 ante ¿qué club?",
        "o": [
          "Bayern Munich",
          "Juventus",
          "AC Milan",
          "Borussia Dortmund"
        ],
        "a": 0,
        "hint": "El Bayern Munich ganó al Valencia en los penaltis tras un 1-1, la segunda final perdida de forma consecutiva por el equipo español.",
        "en": "Bayern Munich"
      },
      {
        "id": "q_f59f7e",
        "q": "¿A qué delantero fichó el Valencia procedente del Real Zaragoza en 2005, que acabaría marcando más de 100 goles con el club?",
        "o": [
          "Roberto Soldado",
          "David Villa",
          "Fernando Morientes",
          "Nikola Žigić"
        ],
        "a": 1,
        "hint": "David Villa marcó unos 129 goles en cinco temporadas en el Valencia tras llegar del Zaragoza en 2005.",
        "en": "David Villa"
      },
      {
        "id": "q_5ad687",
        "q": "¿A qué club fichó David Silva cuando dejó el Valencia en 2010?",
        "o": [
          "Chelsea",
          "Arsenal",
          "Manchester City",
          "Manchester United"
        ],
        "a": 2,
        "hint": "Silva pasó del Valencia al Manchester City en el verano de 2010 y estuvo allí una década.",
        "en": "Manchester City"
      },
      {
        "id": "q_2fec56",
        "q": "¿Quién era el entrenador del Valencia cuando ganó la Copa de la UEFA de 2004?",
        "o": [
          "Héctor Cúper",
          "Unai Emery",
          "Claudio Ranieri",
          "Rafael Benítez"
        ],
        "a": 3,
        "hint": "Rafael Benítez ganó la Liga y la Copa de la UEFA con el Valencia en 2003-04 antes de marcharse al Liverpool.",
        "en": "Rafael Benítez"
      },
      {
        "id": "q_4e7e86",
        "q": "¿En qué década se fundó el Valencia CF?",
        "o": [
          "Década de 1890",
          "Década de 1910",
          "Década de 1930",
          "Década de 1950"
        ],
        "a": 1,
        "hint": "El Valencia CF se fundó en marzo de 1919 y celebró su centenario en la temporada 2018-19.",
        "en": "1910s"
      },
      {
        "id": "q_4d4954",
        "q": "¿Qué club es el rival ciudadano del Valencia en el derbi valenciano?",
        "o": [
          "Villarreal",
          "Hércules",
          "Elche",
          "Levante"
        ],
        "a": 3,
        "hint": "El Levante UD es el otro gran club de la ciudad de Valencia, lo que convierte ese partido en el verdadero derbi de la ciudad.",
        "en": "Levante"
      }
    ],
    "sample": [
      {
        "id": "q_3dbe59",
        "q": "¿A qué club ganó el Valencia en la final de la Copa de la UEFA de 2004?",
        "o": [
          "Newcastle United",
          "Bordeaux",
          "Marseille",
          "Villarreal"
        ],
        "a": 2,
        "hint": "El Valencia ganó 2-0 al Marseille en la final de Gotemburgo para completar el doblete de Liga y Copa de la UEFA.",
        "en": "Marseille"
      },
      {
        "id": "q_38b80c",
        "q": "¿A qué club fichó Gaizka Mendieta cuando dejó el Valencia en 2001?",
        "o": [
          "Lazio",
          "Roma",
          "Juventus",
          "Internazionale"
        ],
        "a": 0,
        "hint": "Mendieta dejó el Valencia por la Lazio en 2001, en uno de los mayores traspasos de la época.",
        "en": "Lazio"
      },
      {
        "id": "q_cf0bdc",
        "q": "¿Qué entrenador llevó al Valencia a las finales de la Liga de Campeones de 2000 y 2001?",
        "o": [
          "Claudio Ranieri",
          "Héctor Cúper",
          "Luis Aragonés",
          "Rafael Benítez"
        ],
        "a": 1,
        "hint": "El entrenador argentino Héctor Cúper llevó al Valencia a dos finales consecutivas de la Copa de Europa antes de fichar por el Inter.",
        "en": "Héctor Cúper"
      },
      {
        "id": "q_fb7dbf",
        "q": "¿Qué portero llegó al Valencia procedente del Real Madrid en 1998 y acabó pasando una década en el club?",
        "o": [
          "Andrés Palop",
          "Diego Alves",
          "Santiago Cañizares",
          "Vicente Guaita"
        ],
        "a": 2,
        "hint": "Santiago Cañizares dejó el Real Madrid por el Valencia en 1998 y se quedó hasta 2008, atravesando los años de títulos de Cúper y Benítez.",
        "en": "Santiago Cañizares"
      },
      {
        "id": "q_ee11f2",
        "q": "¿En qué estadio se disputó la final de la Liga de Campeones de 2001, en la que el Valencia fue derrotado?",
        "o": [
          "Old Trafford, Mánchester",
          "San Siro, Milán",
          "Stade de France, París",
          "Estadio Olímpico, Atenas"
        ],
        "a": 1,
        "hint": "La final de 2001 entre el Bayern Munich y el Valencia se jugó en San Siro, en Milán.",
        "en": "San Siro, Milan"
      },
      {
        "id": "q_fbb4eb",
        "q": "¿Qué central argentino llegó al Valencia en 2000 y se convirtió en un pilar de la defensa que ganó la Liga?",
        "o": [
          "Walter Samuel",
          "Nicolás Otamendi",
          "Fabricio Coloccini",
          "Roberto Ayala"
        ],
        "a": 3,
        "hint": "Roberto Ayala llegó del Milan en 2000 y fue el ancla de la defensa del Valencia en los dos títulos de Liga.",
        "en": "Roberto Ayala"
      },
      {
        "id": "q_cd8fbb",
        "q": "¿A qué club ganó el Valencia en la final de la Copa del Rey de 2019?",
        "o": [
          "Real Madrid",
          "Barcelona",
          "Sevilla",
          "Atlético Madrid"
        ],
        "a": 1,
        "hint": "El Valencia ganó 2-1 al Barcelona en Sevilla y se llevó la Copa del Rey en su temporada del centenario.",
        "en": "Barcelona"
      },
      {
        "id": "q_299902",
        "q": "El Valencia ganó la Copa de Ferias en ¿qué dos años consecutivos?",
        "o": [
          "1958 y 1959",
          "1962 y 1963",
          "1965 y 1966",
          "1968 y 1969"
        ],
        "a": 1,
        "hint": "El Valencia ganó la Copa de Ferias en 1962 y la revalidó en 1963; después perdió la final de 1964.",
        "en": "1962 and 1963"
      },
      {
        "id": "q_cbe275",
        "q": "¿Qué centrocampista formó pareja en el centro del campo del Valencia con David Albelda a las órdenes de Rafael Benítez?",
        "o": [
          "Pablo Aimar",
          "Miguel Ángel Angulo",
          "Rubén Baraja",
          "Vicente Rodríguez"
        ],
        "a": 2,
        "hint": "Rubén Baraja y David Albelda fueron el doble pivote detrás de los títulos de Liga del Valencia de 2002 y 2004.",
        "en": "Rubén Baraja"
      },
      {
        "id": "q_8c9f62",
        "q": "¿A qué delantero noruego fichó el Valencia procedente del Rosenborg en 2000?",
        "o": [
          "Tore André Flo",
          "Jostein Flo",
          "Ole Gunnar Solskjær",
          "John Carew"
        ],
        "a": 3,
        "hint": "John Carew llegó al Valencia desde el Rosenborg en 2000 y jugó la final de la Liga de Campeones de 2001.",
        "en": "John Carew"
      },
      {
        "id": "q_6bcd28",
        "q": "¿Cuántas temporadas consecutivas terminó el Valencia tercero en Liga con Unai Emery?",
        "o": [
          "Dos",
          "Cuatro",
          "Una",
          "Tres"
        ],
        "a": 3,
        "hint": "El Valencia de Emery terminó tercero en 2009-10, 2010-11 y 2011-12, por detrás del Barcelona y el Real Madrid en cada una.",
        "en": "Three"
      },
      {
        "id": "q_8001d6",
        "q": "¿A qué club inglés eliminó el Valencia en las semifinales de la Liga de Campeones 2000-01?",
        "o": [
          "Leeds United",
          "Arsenal",
          "Manchester United",
          "Liverpool"
        ],
        "a": 0,
        "hint": "El Valencia empató 0-0 en Elland Road y ganó la vuelta 3-0 en Mestalla para eliminar al Leeds United y llegar a la final de 2001.",
        "en": "Leeds United"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del Valencia?",
      "tasterPh": "Unas preguntas rápidas para medir tu Ball IQ del Valencia.",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del Valencia",
      "playSub": "Toca una respuesta para comprobarla — acierto o fallo al instante, y la historia detrás.",
      "faqH": "Quiz del Valencia CF — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz del Valencia CF",
      "bandH": "¿Crees que sabes del Valencia? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del Valencia. La original, en inglés, está aquí:",
      "alsoLink": "Valencia quiz (English)",
      "statsLine": "Gratis · Preguntas del Valencia con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "Real Sociedad",
    "slug": "real-sociedad",
    "lang": "es",
    "name": "Real Sociedad",
    "h1": "Quiz de la Real Sociedad",
    "title": "Quiz de la Real Sociedad | Ball IQ",
    "description": "Pon a prueba lo que sabes de la Real Sociedad: las Ligas de Ormaetxea, la Copa de La Cartuja, Arconada, Xabi Alonso e Isak.",
    "kind": "Quiz de club",
    "statLine": "Ligas, Copas y cantera: de Atotxa al Reale Arena",
    "playLabel": "Jugar el quiz",
    "intro": [
      "De Atotxa al Reale Arena, de las dos Ligas seguidas de principios de los ochenta a la Copa del Rey levantada a puerta cerrada en La Cartuja: la historia de la Real Sociedad tiene capítulos que cualquier txuri-urdin se sabe de memoria y detalles que separan al aficionado del erudito.",
      "Aquí hay preguntas sobre el gol de Zamora en El Molinón, sobre el título que se decidió por el particular con el Real Madrid, sobre la falta de Platini que persigue a Luis Arconada y sobre el fichaje de John Aldridge que cambió para siempre la política de cantera del club.",
      "También sobre lo moderno: la Real de Denoueix que aguantó hasta la última jornada, el penalti de Oyarzabal, la noche de Old Trafford y los traspasos de Xabi Alonso, Griezmann e Isak.",
      "Todas las respuestas están verificadas y cada pregunta lleva su pista. Juega y descubre hasta dónde llega tu Ball IQ realista."
    ],
    "faq": [
      {
        "q": "¿Cuántas Ligas ha ganado la Real Sociedad?",
        "a": "Dos, ganadas de forma consecutiva en la 1980-81 y la 1981-82, ambas con Alberto Ormaetxea en el banquillo. La primera se decidió por el particular ante el Real Madrid tras acabar empatados a 45 puntos."
      },
      {
        "q": "¿Cuándo dejó la Real Sociedad de fichar solo a jugadores vascos?",
        "a": "En 1989, con la llegada del delantero irlandés John Aldridge desde el Liverpool. Fue el primer jugador no vasco fichado por el club en más de cuatro décadas; Dalian Atkinson llegó al año siguiente."
      },
      {
        "q": "¿Qué gran título ganó la Real Sociedad en 2020?",
        "a": "La Copa del Rey de 2020, disputada en abril de 2021 en La Cartuja y ganada por 1-0 al Athletic Club con un penalti de Mikel Oyarzabal. Era su primer título importante desde la Copa de 1987."
      },
      {
        "q": "¿Dónde juega la Real Sociedad?",
        "a": "En el Reale Arena de San Sebastián, inaugurado en 1993 como Anoeta. La reforma terminada en octubre de 2019 eliminó la pista de atletismo y dejó el aforo en unos 40.000 espectadores."
      }
    ],
    "taster": [
      {
        "id": "q_6fe7d2",
        "q": "¿En qué año se fundó formalmente la Real Sociedad?",
        "o": [
          "1898",
          "1902",
          "1909",
          "1919"
        ],
        "a": 2,
        "hint": "El club se constituyó el 7 de septiembre de 1909, a partir del San Sebastián Recreation Club. El rey Alfonso XIII le concedió el título de 'Real' unos meses después, en febrero de 1910.",
        "en": "1909"
      },
      {
        "id": "q_d86e6b",
        "q": "¿Cuántas veces se ha proclamado campeona de Liga la Real Sociedad?",
        "o": [
          "Una vez",
          "Dos veces",
          "Tres veces",
          "Cuatro veces"
        ],
        "a": 1,
        "hint": "La Real Sociedad tiene dos títulos de Liga, ganados de forma consecutiva a principios de los años ochenta con Alberto Ormaetxea en el banquillo. No ha vuelto a ganarla desde entonces.",
        "en": "Twice"
      },
      {
        "id": "q_5f0bf6",
        "q": "La Real Sociedad jugó su último partido en Atotxa en 1993. ¿Qué estadio pasó a ser su nueva casa?",
        "o": [
          "San Mamés",
          "El Sadar",
          "Mendizorroza",
          "Anoeta"
        ],
        "a": 3,
        "hint": "Anoeta se inauguró en agosto de 1993 y hoy se conoce como Reale Arena. San Mamés pertenece al Athletic Club, El Sadar a Osasuna y Mendizorroza al Alavés.",
        "en": "Anoeta"
      },
      {
        "id": "q_c34330",
        "q": "John Aldridge fue el fichaje que puso fin a la larga tradición de la Real Sociedad de alinear solo a jugadores vascos. ¿A qué club se lo compró?",
        "o": [
          "Oxford United",
          "Liverpool",
          "Everton",
          "Newcastle United"
        ],
        "a": 1,
        "hint": "Aldridge pasó del Liverpool a la Real Sociedad en septiembre de 1989 por cerca de un millón de libras, y se convirtió en el primer jugador no vasco fichado por el club en varias décadas. Había llegado al Liverpool desde el Oxford United en enero de 1987, y por eso el Oxford es una respuesta errónea tan tentadora.",
        "en": "Liverpool"
      },
      {
        "id": "q_4f4af2",
        "q": "La final de la Copa del Rey de 2020 de la Real Sociedad se acabó jugando en abril de 2021 en La Cartuja, en Sevilla, y se resolvió por 1-0. ¿A qué equipo ganó para levantar el título?",
        "o": [
          "Valencia",
          "Athletic Club",
          "Real Betis",
          "Sevilla"
        ],
        "a": 1,
        "hint": "La Real Sociedad ganó 1-0 al Athletic Club con un penalti de Mikel Oyarzabal, en el primer derbi vasco en una final de Copa del Rey, disputada a puerta cerrada por la pandemia.",
        "en": "Athletic Club"
      },
      {
        "id": "q_394a3e",
        "q": "¿Quién transformó el penalti del minuto 63 que dio a la Real Sociedad la Copa del Rey de 2020?",
        "o": [
          "Alexander Isak",
          "David Silva",
          "Mikel Oyarzabal",
          "Mikel Merino"
        ],
        "a": 2,
        "hint": "El capitán Mikel Oyarzabal engañó a Unai Simón desde los once metros después de que Portu fuera derribado en el área.",
        "en": "Mikel Oyarzabal"
      },
      {
        "id": "q_a1f3c3",
        "q": "Xabi Alonso se formó en la cantera de la Real Sociedad y dejó el club en agosto de 2004. ¿Qué equipo lo fichó?",
        "o": [
          "Liverpool",
          "Chelsea",
          "Real Madrid",
          "Bayern de Múnich"
        ],
        "a": 0,
        "hint": "El Liverpool pagó unos 10,5 millones de libras por él en 2004; sus traspasos al Real Madrid (2009) y al Bayern de Múnich (2014) llegaron mucho después.",
        "en": "Liverpool"
      },
      {
        "id": "q_268f2b",
        "q": "Antoine Griezmann, que entró en la cantera de la Real Sociedad siendo adolescente, fue traspasado en el verano de 2014. ¿Adónde fue?",
        "o": [
          "Barcelona",
          "Atlético de Madrid",
          "Valencia",
          "Real Madrid"
        ],
        "a": 1,
        "hint": "El Atlético de Madrid pagó unos 30 millones de euros en 2014 tras una temporada de 16 goles de Griezmann en Liga; su marcha al Barcelona no llegó hasta 2019.",
        "en": "Atlético Madrid"
      },
      {
        "id": "q_d76673",
        "q": "En agosto de 2022 la Real Sociedad ingresó el mayor traspaso de su historia por Alexander Isak. ¿Qué club lo compró?",
        "o": [
          "Arsenal",
          "Tottenham Hotspur",
          "Liverpool",
          "Newcastle United"
        ],
        "a": 3,
        "hint": "El Newcastle United pagó 70 millones de euros, entonces récord del club; la Real Sociedad había fichado a Isak del Borussia Dortmund por unos 10 millones en 2019.",
        "en": "Newcastle United"
      },
      {
        "id": "q_051ee5",
        "q": "¿En qué ciudad disputa la Real Sociedad sus partidos como local en el Reale Arena?",
        "o": [
          "Bilbao",
          "Vitoria-Gasteiz",
          "San Sebastián",
          "Pamplona"
        ],
        "a": 2,
        "hint": "El campo, conocido durante mucho tiempo simplemente como su estadio, está en San Sebastián (Donostia), capital de Gipuzkoa.",
        "en": "San Sebastián"
      }
    ],
    "sample": [
      {
        "id": "q_1aa6db",
        "q": "¿En qué año abandonó la Real Sociedad su política de fichar únicamente a jugadores vascos?",
        "o": [
          "1979",
          "1985",
          "1989",
          "1994"
        ],
        "a": 2,
        "hint": "La política se mantuvo hasta 1989, cuando el club fichó al delantero de la República de Irlanda John Aldridge, nacido en Liverpool. Dalian Atkinson llegó en 1990.",
        "en": "1989"
      },
      {
        "id": "q_238299",
        "q": "Un gol del empate en el último suspiro en el campo del Sporting de Gijón, en la última jornada de la 1980-81, dio a la Real Sociedad su primer título de Liga. ¿Quién lo marcó?",
        "o": [
          "Roberto López Ufarte",
          "Jesús María Zamora",
          "Jesús María Satrústegui",
          "Periko Alonso"
        ],
        "a": 1,
        "hint": "Jesús María Zamora marcó en los segundos finales en El Molinón para poner el 2-2 y arrebatar el campeonato. El Real Madrid había ganado su partido y llegó a creer por un momento que el título era suyo.",
        "en": "Jesús María Zamora"
      },
      {
        "id": "q_57b341",
        "q": "La Real Sociedad se llevó el campeonato de la 1980-81 por el particular tras acabar empatada a puntos con el subcampeón. ¿Qué club se quedó sin el título?",
        "o": [
          "Barcelona",
          "Atlético de Madrid",
          "Real Madrid",
          "Athletic Club"
        ],
        "a": 2,
        "hint": "Tanto la Real Sociedad como el Real Madrid terminaron con 45 puntos. El 3-1 de la Real en casa ante el Madrid pesó más que su derrota por 1-0 en la capital, y le dio el título.",
        "en": "Real Madrid"
      },
      {
        "id": "q_067903",
        "q": "¿Qué entrenador dirigía a la Real Sociedad en sus dos títulos de Liga?",
        "o": [
          "John Toshack",
          "Javier Clemente",
          "Miguel Muñoz",
          "Alberto Ormaetxea"
        ],
        "a": 3,
        "hint": "Alberto Ormaetxea, exjugador de la Real Sociedad, dirigió al equipo en el subcampeonato agónico de la 1979-80 y después en los títulos de la 1980-81 y la 1981-82.",
        "en": "Alberto Ormaetxea"
      },
      {
        "id": "q_cb7d3b",
        "q": "¿Quién era el entrenador de la Real Sociedad cuando ganó la Copa del Rey de 1987?",
        "o": [
          "Alberto Ormaetxea",
          "Luis Aragonés",
          "John Toshack",
          "Javier Clemente"
        ],
        "a": 2,
        "hint": "El galés John Toshack dirigió a la Real Sociedad entre 1985 y 1989 y ganó la Copa del Rey 1986-87, batiendo al Atlético de Madrid por 4-2 en los penaltis tras un 2-2 en La Romareda. Se marchó al Real Madrid en 1989 y más tarde volvió a San Sebastián en dos ocasiones.",
        "en": "John Toshack"
      },
      {
        "id": "q_ce5078",
        "q": "Dalian Atkinson, fichado del Sheffield Wednesday en 1990 una vez que la Real Sociedad abrió sus puertas a los no vascos, se quedó una sola temporada. ¿A qué club inglés fue después?",
        "o": [
          "Manchester City",
          "Aston Villa",
          "Ipswich Town",
          "Coventry City"
        ],
        "a": 1,
        "hint": "Atkinson fichó por el Aston Villa en 1991 por unos 1,6 millones de libras y en octubre de 1992 marcó en Wimbledon el gol en solitario elegido mejor gol de la temporada en la primera campaña de la Premier League. El Ipswich Town había sido su primer club.",
        "en": "Aston Villa"
      },
      {
        "id": "q_3b3d25",
        "q": "El momento más repetido de Luis Arconada llegó en la final de la Eurocopa de 1984, cuando una falta se le coló por debajo del cuerpo. ¿Quién la lanzó?",
        "o": [
          "Michel Platini",
          "Alain Giresse",
          "Jean Tigana",
          "Luis Fernández"
        ],
        "a": 0,
        "hint": "La falta de Michel Platini se deslizó por debajo del portero de la Real Sociedad y Francia acabó ganando por 2-0. Sigue siendo el momento por el que más se recuerda a Arconada.",
        "en": "Michel Platini"
      },
      {
        "id": "q_103183",
        "q": "¿Qué entrenador dirigía a la Real Sociedad que peleó la Liga hasta el final con el Real Madrid en la 2002-03?",
        "o": [
          "John Toshack",
          "Raynald Denoueix",
          "Philippe Montanier",
          "Martín Lasarte"
        ],
        "a": 1,
        "hint": "El francés Raynald Denoueix, antes en el Nantes, llevó a la Real Sociedad al segundo puesto en su primera temporada en España.",
        "en": "Raynald Denoueix"
      },
      {
        "id": "q_dfe900",
        "q": "La Real Sociedad terminó subcampeona de Liga en la 2002-03. ¿A cuánto acabó del campeón, el Real Madrid?",
        "o": [
          "Dos puntos",
          "Un punto",
          "Seis puntos",
          "Nueve puntos"
        ],
        "a": 0,
        "hint": "El Real Madrid terminó con 78 puntos por los 76 de la Real Sociedad, y cerró el título en la última jornada ante el Athletic.",
        "en": "Two points"
      },
      {
        "id": "q_5aec3d",
        "q": "Junto al turco Nihat Kahveci, el ataque de la Real Sociedad de la 2002-03 lo lideraba un delantero serbio que vivía su segunda etapa en el club. ¿Quién era?",
        "o": [
          "Savo Milošević",
          "Darko Kovačević",
          "Mateja Kežman",
          "Nikola Žigić"
        ],
        "a": 1,
        "hint": "Darko Kovačević jugó primero en la Real Sociedad entre 1996 y 1999, y volvió a mitad de la temporada 2001-02 tras sus etapas en la Juventus y la Lazio.",
        "en": "Darko Kovačević"
      },
      {
        "id": "q_e2ffb7",
        "q": "¿En qué temporada descendió la Real Sociedad de Primera a Segunda División?",
        "o": [
          "2004-05",
          "2008-09",
          "2006-07",
          "2001-02"
        ],
        "a": 2,
        "hint": "Terminó decimonovena en la 2006-07 y bajó a la segunda categoría, donde permaneció tres temporadas.",
        "en": "2006-07"
      },
      {
        "id": "q_55cdb2",
        "q": "La Copa del Rey levantada en La Cartuja en abril de 2021 fue el primer título importante de la Real Sociedad desde... ¿qué año?",
        "o": [
          "1987",
          "1982",
          "1993",
          "2003"
        ],
        "a": 0,
        "hint": "Su título anterior era la Copa del Rey de 1987; las dos Ligas consecutivas de 1981 y 1982 son todavía anteriores.",
        "en": "1987"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes de la Real Sociedad?",
      "tasterPh": "Prueba una pregunta antes de empezar",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz de la Real Sociedad",
      "playSub": "Toca una respuesta para comprobarla — acierto o fallo al instante, y la historia detrás.",
      "faqH": "Preguntas frecuentes sobre la Real Sociedad",
      "aboutQ": "Sobre este quiz de la Real Sociedad",
      "bandH": "¿Crees que sabes de la Real Sociedad? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz de la Real Sociedad. La original, en inglés, está aquí:",
      "alsoLink": "Real Sociedad quiz (English)",
      "statsLine": "Ligas, Copas y cantera: de Atotxa al Reale Arena"
    }
  },

  // ── ARGENTINA WAVE, 2026-09-15 ───────────────────────────────────────────
  // Racing, Independiente and San Lorenzo. Their English packs shipped last
  // week; this layer asserts no new football facts — every entry carries the
  // `id` of the English question it came from and `en`, the English answer as
  // the bank spells it TODAY, so a later bank correction fails the build by
  // name instead of leaving this page quoting a fact that has since changed.
  //
  // ⚠️ RIOPLATENSE, like Boca and River above and unlike the eight Spanish
  // clubs below them: voseo, arquero/técnico/hinchada, and NO definite article
  // ("de Racing", never "del Racing"). Assembled by build-es-entries-latam.mjs,
  // which checks the register and the answer indices rather than trusting them.
  //
  // Chosen on measurement, not coverage: /es/ River Plate pulls 134 impressions
  // to the English page's 8, Boca 38 to 0, and Argentina is a top-7 country for
  // us while Spain is not top-12.
  {
    "club": "Racing Club",
    "slug": "racing-club",
    i18n: ES_AR,
    "lang": "es",
    "name": "Racing Club",
    "h1": "Quiz de Racing Club",
    "title": "Quiz de Racing Club con respuestas — La Academia | Ball IQ",
    "description": "Quiz gratis de Racing con respuestas explicadas: La Academia, el Equipo de José, la Intercontinental del 67 y la Sudamericana 2024.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas de Racing con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "Racing es La Academia, y el apodo no es marketing: salió de los años en que el club ganó siete campeonatos seguidos, de 1913 a 1919, y quedó como la escuela donde el fútbol argentino aprendía a jugar. Este quiz gratuito arranca ahí, el 25 de marzo de 1903, en el pueblo que todavía se llamaba Barracas al Sud y que después sería Avellaneda, y sigue por el tricampeonato de 1949, 1950 y 1951 con Guillermo Stábile en el banco — el primero de un club argentino en la era profesional — hasta El Cilindro, inaugurado como Estadio Presidente Perón el 3 de septiembre de 1950 con un 1-0 a Vélez Sarsfield.",
      "Después viene el año que ningún hincha de Racing deja pasar. El equipo de Juan José Pizzuti, el que quedó en la memoria como El Equipo de José, fue campeón argentino en 1966, ganó la Copa Libertadores de 1967 ante Nacional de Montevideo en un desempate jugado en Santiago y en noviembre se quedó con la Intercontinental frente al Celtic, en el Centenario, con el remate de lejos de Juan Carlos «Chango» Cárdenas. De ese mismo año sale la historia de los gatos negros enterrados en la cancha para hacerle daño al club: seis aparecieron con el tiempo, el último tardó décadas.",
      "Acá tampoco se esquiva la parte fea, porque Racing no la esquivó. Está el descenso de diciembre de 1983 y los dos años en el ascenso antes de volver a fines de 1985; está la quiebra declarada por la justicia en marzo de 1999, el gerenciamiento privado que se hizo cargo del fútbol a fines de 2000 y que terminó cayéndose en 2008; y está el 27 de diciembre de 2001, cuando un empate 1-1 en cancha de Vélez Sarsfield, con gol del central Gabriel Loeschbor, cortó una sequía larguísima sin campeonato y dejó el «paso a paso» de Reinaldo «Mostaza» Merlo convertido en el lema de la campaña.",
      "Y después está todo lo reciente, que para muchos hinchas es lo que más duele acertar o errar: el Torneo de Transición 2014 con Diego Cocca y con Diego Milito de vuelta en casa después de dejar el Inter; la Superliga 2018-19 de Eduardo «Chacho» Coudet, sellada en cancha de Tigre con Lisandro López de capitán y goleador del torneo; la noche del Maracaná en diciembre de 2020, cuando Racing dejó afuera por penales al Flamengo campeón; y la Copa Sudamericana 2024, el 3-1 a Cruzeiro en Asunción con Gustavo Costas en el banco. Cada respuesta viene con su explicación escrita, así que errarle también enseña algo."
    ],
    "faq": [
      {
        "q": "¿El quiz de Racing es gratis?",
        "a": "Sí. Se juega acá mismo en el navegador, sin registro y sin descargar nada. Todas las preguntas de esta página son gratuitas, y el quiz completo tiene muchas más."
      },
      {
        "q": "¿Qué temas cubre?",
        "a": "Historia del club desde 1903, los siete campeonatos seguidos del amateurismo, el tricampeonato de Stábile, El Equipo de José y la Intercontinental del 67 ante el Celtic, el clásico de Avellaneda con Independiente, la Supercopa del 88 con Alfio Basile, el Apertura 2001, el descenso y la quiebra, el título de 2014, la Superliga 2018-19 y la Copa Sudamericana 2024. También las ventas: Lautaro Martínez, Rodrigo De Paul, Luciano Vietto, Claudio «Piojo» López y Claudio Yacob. Va de fácil a realmente difícil."
      },
      {
        "q": "¿De dónde salen las preguntas?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale. Si un partido o una fecha están en discusión, la dejamos afuera antes que elegir una versión."
      },
      {
        "q": "¿La aplicación Ball IQ está en español?",
        "a": "Todavía no: esta página está en español, pero la app está en inglés. Estamos midiendo el interés antes de traducirla — si llegaste hasta acá, ya nos estás ayudando a decidirlo."
      }
    ],
    "taster": [
      {
        "id": "q_71c1e8",
        "q": "¿Con qué apodo se conoce a Racing Club de Avellaneda en todo el fútbol argentino?",
        "o": [
          "La Academia",
          "El Ciclón",
          "El Rojo",
          "El Fortín"
        ],
        "a": 0,
        "hint": "La Academia quedó pegado durante el dominio de la década del 10, cuando a Racing se lo veía como la escuela donde se aprendía el fútbol argentino. El Ciclón es San Lorenzo, El Rojo es Independiente y El Fortín es Vélez Sarsfield.",
        "en": "La Academia"
      },
      {
        "id": "q_d6c69b",
        "q": "¿En qué año se fundó Racing Club?",
        "o": [
          "1901",
          "1903",
          "1905",
          "1911"
        ],
        "a": 1,
        "hint": "Racing se fundó el 25 de marzo de 1903 en el pueblo que entonces se llamaba Barracas al Sud, después rebautizado Avellaneda. Independiente, el vecino, llegó en 1905.",
        "en": "1903"
      },
      {
        "id": "q_df3110",
        "q": "Racing ganó la Copa Intercontinental de 1967 venciendo al campeón europeo vigente. ¿Qué club era?",
        "o": [
          "Manchester United",
          "Celtic",
          "Internazionale",
          "Real Madrid"
        ],
        "a": 1,
        "hint": "Celtic había ganado la Copa de Europa en Lisboa en mayo de 1967, y la serie con Racing se terminó definiendo en un partido de desempate. Manchester United fue campeón de Europa en 1968, Inter en 1964 y 1965, y Real Madrid en 1966.",
        "en": "Celtic"
      },
      {
        "id": "q_197a95",
        "q": "Racing juega el clásico de Avellaneda, una de las rivalidades más bravas de Argentina, ¿contra qué club?",
        "o": [
          "Independiente",
          "San Lorenzo",
          "Banfield",
          "Lanús"
        ],
        "a": 0,
        "hint": "La cancha de Independiente está a apenas unos cientos de metros de El Cilindro, del otro lado de la avenida Mitre: los dos clubes comparten las mismas calles de Avellaneda.",
        "en": "Independiente"
      },
      {
        "id": "q_b49c2b",
        "q": "¿Qué técnico, recordado por su lema «paso a paso», llevó a Racing al título del Apertura 2001?",
        "o": [
          "Carlos Bianchi",
          "Reinaldo Merlo",
          "Américo Gallego",
          "Manuel Pellegrini"
        ],
        "a": 1,
        "hint": "El «paso a paso» repetido de Reinaldo «Mostaza» Merlo se convirtió en el lema de la campaña. Bianchi, en ese mismo período, ganaba Libertadores en Boca.",
        "en": "Reinaldo Merlo"
      },
      {
        "id": "q_3e0a39",
        "q": "¿Qué jugador de Racing fue vendido a un club de la Serie A en julio de 2018?",
        "o": [
          "Gustavo Bou",
          "Lautaro Martínez",
          "Matías Zaracho",
          "Iván Pillud"
        ],
        "a": 1,
        "hint": "Lautaro Martínez pasó a Inter, la venta más grande de la historia moderna de Racing. Zaracho se fue a Atlético Mineiro dos años después.",
        "en": "Lautaro Martínez"
      },
      {
        "id": "q_401cf0",
        "q": "Racing ganó la Copa Sudamericana 2024 con un 3-1 en la final jugada en Asunción. ¿A qué club brasileño le ganó?",
        "o": [
          "Corinthians",
          "Fluminense",
          "Vasco da Gama",
          "Cruzeiro"
        ],
        "a": 3,
        "hint": "Cruzeiro cayó 3-1 el 23 de noviembre de 2024 con goles de Martirena, Adrián Martínez y un tanto de Roger Martínez sobre el final. Corinthians había quedado eliminado por Racing en semifinales.",
        "en": "Cruzeiro"
      },
      {
        "id": "q_df97f3",
        "q": "Cuando se inauguró en 1950, El Cilindro, el estadio de Racing, llevó oficialmente el nombre de un presidente argentino. ¿Cuál?",
        "o": [
          "Hipólito Yrigoyen",
          "Juan Domingo Perón",
          "Bartolomé Mitre",
          "Domingo Faustino Sarmiento"
        ],
        "a": 1,
        "hint": "El Estadio Presidente Perón se inauguró el 3 de septiembre de 1950 con un triunfo 1-0 sobre Vélez Sarsfield; el gobierno de Perón había ayudado a conseguir el financiamiento. Su forma de tambor le dio el apodo de El Cilindro.",
        "en": "Juan Domingo Perón"
      },
      {
        "id": "q_93dfc8",
        "q": "Racing ganó su primer campeonato argentino en 1913 y después se adueñó de la era amateur. ¿Cuántos títulos de liga ganó al hilo?",
        "o": [
          "Cuatro",
          "Cinco",
          "Siete",
          "Nueve"
        ],
        "a": 2,
        "hint": "Siete campeonatos seguidos, de 1913 a 1919: la racha que lo convirtió en La Academia y en heredero de Alumni como el equipo dominante de Argentina.",
        "en": "Seven"
      },
      {
        "id": "q_0add2d",
        "q": "Al Racing campeón de 1966 se lo recuerda como «El Equipo de José», por el técnico que lo armó. ¿Quién era?",
        "o": [
          "Osvaldo Zubeldía",
          "Ángel Labruna",
          "Juan José Pizzuti",
          "Victorio Spinetto"
        ],
        "a": 2,
        "hint": "Juan José Pizzuti se hizo cargo en 1965 y el equipo quedó bautizado con su segundo nombre. Después del título de liga llegaron la Copa Libertadores y la Copa Intercontinental en 1967.",
        "en": "Juan José Pizzuti"
      }
    ],
    "sample": [
      {
        "id": "q_b99f98",
        "q": "Racing ganó la Copa Libertadores 1967 después de una final que necesitó un tercer partido. ¿A qué club le ganó?",
        "o": [
          "Peñarol",
          "Nacional de Montevideo",
          "Palmeiras",
          "Universitario de Deportes"
        ],
        "a": 1,
        "hint": "Los dos partidos contra Nacional terminaron 0-0 —uno en Avellaneda y otro en el Centenario— antes de que Racing ganara el desempate 2-1 en Santiago, en agosto de 1967.",
        "en": "Nacional of Montevideo"
      },
      {
        "id": "q_1aa4d8",
        "q": "¿En qué año se fue Racing al descenso por primera vez en su historia?",
        "o": [
          "1977",
          "1983",
          "1989",
          "1994"
        ],
        "a": 1,
        "hint": "Racing descendió en diciembre de 1983 por los promedios. Pasó dos temporadas en el ascenso y volvió a subir a fines de 1985.",
        "en": "1983"
      },
      {
        "id": "q_661d58",
        "q": "¿Qué trofeo ganó Racing en 1988 —su primer título internacional desde 1967— con Alfio Basile como técnico?",
        "o": [
          "Copa Libertadores",
          "Supercopa Sudamericana",
          "Recopa Sudamericana",
          "Copa Intercontinental"
        ],
        "a": 1,
        "hint": "Racing ganó la primera Supercopa (entonces llamada Supercopa Libertadores), venciendo a Cruzeiro 3-2 en el global entre Avellaneda y el Mineirão. Unos meses después llegó a la primera Recopa y la perdió con Nacional.",
        "en": "Supercopa Sudamericana"
      },
      {
        "id": "q_6c1e77",
        "q": "Claudio «Piojo» López se hizo un nombre en Racing antes de irse a Europa en 1996. ¿Qué club lo compró?",
        "o": [
          "Atlético Madrid",
          "Valencia",
          "Lazio",
          "Real Betis"
        ],
        "a": 1,
        "hint": "Valencia pagó alrededor de cuatro millones de dólares por él en el pase de mediados de 1996, y se convirtió en ídolo en Mestalla antes de pasar a Lazio en 2000.",
        "en": "Valencia"
      },
      {
        "id": "q_5b9938",
        "q": "El folclore de Avellaneda cuenta que hinchas rivales enterraron gatos negros en El Cilindro en 1967 para embrujar a Racing. ¿Cuántos gatos dice la leyenda?",
        "o": [
          "Tres",
          "Cinco",
          "Siete",
          "Trece"
        ],
        "a": 2,
        "hint": "Siete, según la historia. Con los años se desenterraron seis, y la búsqueda del último se estiró durante décadas: se rompió hormigón colocado desde 1967 para revisar la tierra de abajo.",
        "en": "Seven"
      },
      {
        "id": "q_9cbabd",
        "q": "Racing salió campeón argentino en 1966 y después pasó décadas sin ganar un título de liga local. ¿En qué año volvió a ganar uno?",
        "o": [
          "1988",
          "1995",
          "2001",
          "2004"
        ],
        "a": 2,
        "hint": "El Apertura 2001, gritado campeón el 27 de diciembre con Reinaldo «Mostaza» Merlo, cortó una espera de 35 años sin campeonatos de liga.",
        "en": "2001"
      },
      {
        "id": "q_2981ff",
        "q": "Racing selló el Apertura 2001 en la última fecha con un 1-1 de visitante. ¿Contra qué club empató?",
        "o": [
          "River Plate",
          "San Lorenzo",
          "Independiente",
          "Vélez Sarsfield"
        ],
        "a": 3,
        "hint": "El 1-1 en la cancha de Vélez Sarsfield, el 27 de diciembre de 2001, alcanzó para dar la vuelta, en plena crisis económica y política de Argentina.",
        "en": "Vélez Sarsfield"
      },
      {
        "id": "q_c7470c",
        "q": "Un juzgado argentino declaró la quiebra de Racing, el fallo que dejó el fútbol del club en manos de una gerenciadora privada. ¿En qué año?",
        "o": [
          "1993",
          "1996",
          "1999",
          "2004"
        ],
        "a": 2,
        "hint": "La quiebra se declaró en marzo de 1999. Blanquiceleste S.A. se hizo cargo del fútbol de Racing a fines de 2000 y el acuerdo se cayó en 2008.",
        "en": "1999"
      },
      {
        "id": "q_cd078a",
        "q": "El siguiente título de liga de Racing después de 2001 llegó en el Torneo de Transición 2014. ¿Quién era el técnico?",
        "o": [
          "Miguel Ángel Russo",
          "Juan Antonio Pizzi",
          "Diego Cocca",
          "Gustavo Costas"
        ],
        "a": 2,
        "hint": "Diego Cocca cortó una espera de 13 años, con Racing terminando el torneo con 41 puntos. Costas le daría a Racing la Copa Sudamericana 2024 una década después.",
        "en": "Diego Cocca"
      },
      {
        "id": "q_3f29f3",
        "q": "Diego Milito volvió a Racing en junio de 2014, a los 35 años, y salió campeón en su primera temporada de regreso. ¿De qué club se fue para volver a casa?",
        "o": [
          "Genoa",
          "Real Zaragoza",
          "Sampdoria",
          "Inter de Milán"
        ],
        "a": 3,
        "hint": "Milito volvió desde el Inter, donde había hecho los dos goles de la final de la Champions League de 2010. Genoa y Zaragoza fueron escalas anteriores de su década en Europa.",
        "en": "Inter Milan"
      },
      {
        "id": "q_159111",
        "q": "Racing ganó la Superliga 2018-19 con una fecha de anticipación. ¿Quién era el técnico?",
        "o": [
          "Eduardo Coudet",
          "Sebastián Beccacece",
          "Ricardo Zielinski",
          "Diego Cocca"
        ],
        "a": 0,
        "hint": "El equipo de Eduardo «Chacho» Coudet lo selló con un empate en cancha de Tigre el 31 de marzo de 2019, terminando con el mejor ataque y la mejor defensa. Beccacece lo sucedió en Racing más adelante.",
        "en": "Eduardo Coudet"
      },
      {
        "id": "q_bb625d",
        "q": "¿Quién usó la cinta de capitán cuando Racing ganó la Superliga 2018-19?",
        "o": [
          "Marcelo Díaz",
          "Leonardo Sigali",
          "Lisandro López",
          "Iván Pillud"
        ],
        "a": 2,
        "hint": "Lisandro López fue el capitán del equipo y además terminó como goleador del torneo, con 17 goles, y también fue elegido su MVP.",
        "en": "Lisandro López"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabés de Racing?",
      "tasterPh": "Unas preguntas rápidas para medir tu Ball IQ de Racing.",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Jugá el quiz de Racing",
      "playSub": "Tocá una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.",
      "faqH": "Quiz de Racing Club — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz de Racing Club",
      "bandH": "¿Te creés que sabés de Racing? Demostralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz de Racing. La original, en inglés, está acá:",
      "alsoLink": "Racing Club quiz (English)",
      "statsLine": "Gratis · Preguntas de Racing con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "Independiente",
    "slug": "independiente",
    i18n: ES_AR,
    "lang": "es",
    "name": "Independiente",
    "h1": "Quiz de Independiente",
    "title": "Quiz de Independiente con respuestas — El Rojo | Ball IQ",
    "description": "Quiz gratis de Independiente con respuestas explicadas: Bochini, Tokio 84 ante Liverpool, el Rey de Copas y el clásico de Avellaneda.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas de Independiente con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "Independiente nació el 1 de enero de 1905, cuando un grupo de empleados de la tienda porteña «A la Ciudad de Londres» se cansó de no tener lugar en el club que ya existía puertas adentro del negocio y salió a fundar el suyo. De Avellaneda viene todo lo demás: el Estadio Libertadores de América, levantado en el mismo terreno donde estuvo La Doble Visera desde 1928 hasta que cerró en 2006, y un vecino a menos de trescientos metros, El Cilindro, que hace que el clásico de Avellaneda sea, antes que nada, un asunto de barrio.",
      "El apodo El Rey de Copas no es marketing: es una cuenta. En 1964, con la final ganada a Nacional de Montevideo, Independiente fue el primer club argentino en levantar la Copa Libertadores, y entre 1972 y 1975 la ganó cuatro veces seguidas: Universitario de Deportes, Colo-Colo, São Paulo y Unión Española cayeron una atrás de la otra. En 1973, en Roma, un gol de Ricardo Bochini le ganó la Intercontinental a Juventus con Roberto Ferreiro en el banco, y en 1984 llegó la séptima Libertadores, ante Grêmio.",
      "La noche más contada sigue siendo Tokio, diciembre de 1984: José Percudani definió antes de los diez minutos, asistido por Claudio Marangoni, y Liverpool, campeón de Europa, se volvió sin la Intercontinental. El técnico era José Omar Pastoriza. En aquel once había un pibe de 22 años, Jorge Burruchaga, que dos años más tarde haría el gol de la final del Mundial 86; el molde ya venía de antes, porque Daniel Bertoni, titular en la final del 73, convirtió en la del 78 ante Holanda. Y arriba de todos, Bochini, del 72 al 91 en el club, el ídolo de infancia de Diego Maradona.",
      "Después están las Supercopas del 94 y el 95, la Recopa ganada en Tokio a Vélez Sársfield, el Apertura 2002 de Américo Gallego con Andrés Silvera goleador del torneo, la Sudamericana de Antonio Mohamed ante Goiás en 2010 y la de Ariel Holan en el Maracaná ante Flamengo en 2017, y también el descenso de 2013 y la vuelta a Primera al año siguiente. Todo eso entra acá. Las preguntas van de fáciles a bravas de verdad, cada respuesta trae su explicación escrita y se juega en el navegador, sin registro: lo que hay en esta página es una muestra, el quiz completo tiene muchas más. Si te creés que sabés de Independiente, demostralo acá."
    ],
    "faq": [
      {
        "q": "¿El quiz de Independiente es gratis?",
        "a": "Sí. Se juega acá mismo en el navegador, sin registro y sin descargar nada. Todo lo que hay en esta página es gratuito."
      },
      {
        "q": "¿Qué temas cubre?",
        "a": "Historia de Independiente de punta a punta: la fundación de 1905, la Libertadores de 1964, la seguidilla de 1972 a 1975, la Intercontinental de Roma y la de Tokio ante Liverpool, Bochini, Bertoni y Burruchaga, el Apertura 2002, las Sudamericanas de 2010 y 2017, el clásico de Avellaneda y las ventas de Forlán, Agüero, Tagliafico y Barco. Va de fácil a realmente difícil."
      },
      {
        "q": "¿De dónde salen las preguntas?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos controles distintos antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale."
      },
      {
        "q": "¿La aplicación Ball IQ está en español?",
        "a": "Todavía no: esta página está en español, pero la app está en inglés. Estamos midiendo el interés antes de traducirla — si llegaste hasta acá, ya nos estás ayudando a decidirlo."
      }
    ],
    "taster": [
      {
        "id": "q_aff656",
        "q": "¿Contra qué club juega Independiente el clásico de Avellaneda, con una cancha a unos cientos de metros de la suya?",
        "o": [
          "San Lorenzo",
          "Huracán",
          "Racing Club",
          "Vélez Sársfield"
        ],
        "a": 2,
        "hint": "Racing Club es la otra mitad de Avellaneda. El primer enfrentamiento entre los dos fue allá por 1907.",
        "en": "Racing Club"
      },
      {
        "id": "q_a1d8cf",
        "q": "¿A qué club inglés le ganó Independiente la Copa Intercontinental 1984 en Tokio?",
        "o": [
          "Nottingham Forest",
          "Liverpool",
          "Everton",
          "Aston Villa"
        ],
        "a": 1,
        "hint": "Liverpool, campeón de Europa vigente, cayó 1-0 en Tokio en diciembre de 1984.",
        "en": "Liverpool"
      },
      {
        "id": "q_c0132d",
        "q": "El gran número 10 de Independiente pasó prácticamente toda su carrera en el club, de 1972 a 1991. ¿Qué crack argentino lo señaló como su ídolo de la infancia?",
        "o": [
          "Mario Kempes",
          "Diego Maradona",
          "Daniel Passarella",
          "Ubaldo Fillol"
        ],
        "a": 1,
        "hint": "Maradona creció idolatrando al enganche de Independiente y terminó jugando a su lado cuando el veterano entró desde el banco en la semifinal del Mundial 1986.",
        "en": "Diego Maradona"
      },
      {
        "id": "q_8f7ee6",
        "q": "Hasta 2025, ¿en qué torneo consiguió Independiente su último título de liga argentina?",
        "o": [
          "Clausura 1994",
          "Apertura 2002",
          "Clausura 2005",
          "Apertura 2011"
        ],
        "a": 1,
        "hint": "El Apertura 2002 seguía siendo el último campeonato local 23 años después: la sequía de liga más larga en la historia del club.",
        "en": "2002 Apertura"
      },
      {
        "id": "q_125692",
        "q": "¿A qué club le ganó Independiente la final de la Copa Sudamericana 2017?",
        "o": [
          "Chapecoense",
          "Flamengo",
          "Fluminense",
          "Atlético Paranaense"
        ],
        "a": 1,
        "hint": "Independiente ganó 2-1 en Avellaneda y empató 1-1 en el Maracaná para llevárselo 3-2 en el global.",
        "en": "Flamengo"
      },
      {
        "id": "q_7a5ae4",
        "q": "¿Qué club le compró Sergio Agüero a Independiente en 2006, en una operación estimada en unos 23 millones de euros?",
        "o": [
          "Valencia",
          "Sevilla",
          "Atlético Madrid",
          "Villarreal"
        ],
        "a": 2,
        "hint": "Agüero llegó al Atlético Madrid a los 18 y pasó cinco temporadas ahí antes del Manchester City.",
        "en": "Atlético Madrid"
      },
      {
        "id": "q_0fed3e",
        "q": "Independiente fue fundado el 1 de enero de 1905 por un grupo de empleados de «A la Ciudad de Londres». ¿Qué tipo de negocio era?",
        "o": [
          "Una empresa ferroviaria de capitales británicos",
          "Una gran tienda por departamentos de Buenos Aires",
          "Un frigorífico de Avellaneda",
          "Una empresa naviera del Riachuelo"
        ],
        "a": 1,
        "hint": "«A la Ciudad de Londres» era una tienda de moda y artículos varios en el centro de Buenos Aires. Sus empleados más jóvenes, dejados afuera del club que ya tenía la tienda, se separaron para fundar el suyo el día de Año Nuevo de 1905.",
        "en": "A Buenos Aires department store"
      },
      {
        "id": "q_b3ac79",
        "q": "La cancha de Independiente está a menos de 300 metros de la de sus rivales del clásico de Avellaneda. ¿Con qué apodo se conoce al estadio de esos rivales?",
        "o": [
          "El Cilindro",
          "La Bombonera",
          "El Monumental",
          "El Fortín"
        ],
        "a": 0,
        "hint": "El Estadio Presidente Perón de los vecinos, inaugurado en 1950, se conoce como El Cilindro. La Bombonera es de Boca, El Monumental es de River y El Fortín es de Vélez.",
        "en": "El Cilindro"
      },
      {
        "id": "q_ac4e0b",
        "q": "En 1964 Independiente se convirtió en el primer club argentino en ganar la Copa Libertadores. ¿A qué club venció en la final?",
        "o": [
          "Peñarol",
          "Santos",
          "Nacional",
          "Olimpia"
        ],
        "a": 2,
        "hint": "Independiente empató 0-0 de visitante ante Nacional de Montevideo y ganó la revancha 1-0 en Avellaneda. Peñarol y Santos se habían repartido las primeras cuatro ediciones entre ellos.",
        "en": "Nacional"
      },
      {
        "id": "q_31821e",
        "q": "Independiente ganó su séptima Copa Libertadores en 1984. ¿A qué club brasileño venció en la final, a doble partido?",
        "o": [
          "Flamengo",
          "Santos",
          "Palmeiras",
          "Grêmio"
        ],
        "a": 3,
        "hint": "Independiente le ganó a Grêmio la final de 1984 para su séptima Copa Libertadores: la cosecha detrás del apodo El Rey de Copas.",
        "en": "Grêmio"
      }
    ],
    "sample": [
      {
        "id": "q_2365ec",
        "q": "¿Ante qué club europeo perdió Independiente la Copa Intercontinental 1972, a doble partido?",
        "o": [
          "Benfica",
          "Ajax",
          "Bayern Múnich",
          "Feyenoord"
        ],
        "a": 1,
        "hint": "Ajax empató 1-1 en Avellaneda y ganó 3-0 en Ámsterdam. Un año después se bajó del torneo y la Juventus ocupó su lugar, otra vez frente a Independiente.",
        "en": "Ajax"
      },
      {
        "id": "q_f7fbd5",
        "q": "Independiente le ganó 1-0 a la Juventus en la Copa Intercontinental 1973, en un partido único jugado en Roma. ¿Quién hizo el gol?",
        "o": [
          "Agustín Balbuena",
          "Ricardo Pavoni",
          "Ricardo Bochini",
          "Daniel Bertoni"
        ],
        "a": 2,
        "hint": "Bochini la clavó sobre el final en el Stadio Olimpico. La serie fue un solo partido en Italia porque esa fue la condición con la que la Juventus aceptó jugar.",
        "en": "Ricardo Bochini"
      },
      {
        "id": "q_205ec3",
        "q": "¿Qué integrante del once de Independiente campeón de la Copa Intercontinental 1984 terminó haciendo el gol del triunfo en la final del Mundial 1986?",
        "o": [
          "Ricardo Giusti",
          "Néstor Clausen",
          "Claudio Marangoni",
          "Jorge Burruchaga"
        ],
        "a": 3,
        "hint": "Burruchaga tenía 22 años en aquella final de Tokio. Dos años después hizo el gol que venció a Alemania Federal en la final del Mundial.",
        "en": "Jorge Burruchaga"
      },
      {
        "id": "q_e875f6",
        "q": "Daniel Bertoni fue titular en Independiente en la final de la Copa Intercontinental 1973. Cinco años más tarde marcó en una final del Mundial con Argentina. ¿Quién era el rival ese día?",
        "o": [
          "Holanda",
          "Alemania Federal",
          "Brasil",
          "Italia"
        ],
        "a": 0,
        "hint": "Bertoni ganó tres Copas Libertadores en Independiente y después marcó el tercero de Argentina en el alargue, en el 3-1 sobre Holanda en la final de 1978.",
        "en": "Netherlands"
      },
      {
        "id": "q_aa3819",
        "q": "Independiente ganó la Supercopa Libertadores en 1994. ¿A qué otro club argentino venció en la final?",
        "o": [
          "River Plate",
          "Racing Club",
          "Boca Juniors",
          "Vélez Sársfield"
        ],
        "a": 2,
        "hint": "Independiente empató 1-1 en La Bombonera y ganó la revancha 1-0 con gol de Sebastián Rambert, y después retuvo la Supercopa en 1995 ante Flamengo.",
        "en": "Boca Juniors"
      },
      {
        "id": "q_7e34b0",
        "q": "¿Quién era el técnico de Independiente cuando ganó el título de liga argentina en diciembre de 2002?",
        "o": [
          "Carlos Bianchi",
          "Alfio Basile",
          "Américo Gallego",
          "Miguel Ángel Russo"
        ],
        "a": 2,
        "hint": "Américo Rubén Gallego, «El Tolo», dirigía al equipo de Silvera, Milito, Montenegro e Insúa que lo selló con un 3-0 en cancha de San Lorenzo el 1 de diciembre de 2002.",
        "en": "Américo Gallego"
      },
      {
        "id": "q_bb0109",
        "q": "¿Ante qué club brasileño ganó Independiente por penales la final de la Copa Sudamericana 2010?",
        "o": [
          "Internacional",
          "São Paulo",
          "Goiás",
          "Vasco da Gama"
        ],
        "a": 2,
        "hint": "Goiás ganó la ida en el Serra Dourada; Independiente se quedó con la vuelta en Avellaneda y con la definición por penales 5-3 para su primera Sudamericana.",
        "en": "Goiás"
      },
      {
        "id": "q_3360c1",
        "q": "¿Quién era el técnico de Independiente en la consagración en la Copa Sudamericana 2010?",
        "o": [
          "Américo Gallego",
          "Jorge Burruchaga",
          "Miguel Ángel Brindisi",
          "Antonio Mohamed"
        ],
        "a": 3,
        "hint": "Antonio «El Turco» Mohamed estaba a cargo en la remontada de diciembre de 2010 ante Goiás.",
        "en": "Antonio Mohamed"
      },
      {
        "id": "q_87fb5b",
        "q": "¿Qué técnico dirigió a Independiente en el título de la Copa Sudamericana 2017?",
        "o": [
          "Ariel Holan",
          "Sebastián Beccacece",
          "Lucas Pusineri",
          "Gabriel Milito"
        ],
        "a": 0,
        "hint": "El equipo de Ariel Holan cerró la serie en el Maracaná el 13 de diciembre de 2017; los otros tres también dirigieron al club en otras etapas.",
        "en": "Ariel Holan"
      },
      {
        "id": "q_474f86",
        "q": "El debut de Agüero en Independiente, en julio de 2003 y con 15 años, ¿a quién le rompió el récord de jugador más joven en jugar en la primera división argentina?",
        "o": [
          "Javier Saviola",
          "Diego Maradona",
          "Ariel Ortega",
          "Carlos Tevez"
        ],
        "a": 1,
        "hint": "El debut de Maradona en Argentinos Juniors en 1976, con 15 años y 11 meses, se había mantenido durante 27 años.",
        "en": "Diego Maradona"
      },
      {
        "id": "q_06b51b",
        "q": "¿Qué club inglés se llevó a Diego Forlán desde Independiente en enero de 2002?",
        "o": [
          "Middlesbrough",
          "Sunderland",
          "Manchester United",
          "Leeds United"
        ],
        "a": 2,
        "hint": "El United pagó alrededor de 7 millones de libras. Middlesbrough había arreglado un monto primero, pero quería pagarlo en cuotas e Independiente lo quería de una sola vez.",
        "en": "Manchester United"
      },
      {
        "id": "q_d7cf00",
        "q": "¿A qué club se fue Nicolás Tagliafico, capitán de Independiente, pocas semanas después de la final de la Copa Sudamericana 2017?",
        "o": [
          "PSV Eindhoven",
          "Feyenoord",
          "AZ Alkmaar",
          "Ajax"
        ],
        "a": 3,
        "hint": "El lateral izquierdo llegó a Ajax en enero de 2018 y después fue parte del recorrido hasta las semifinales de la Champions League 2019.",
        "en": "Ajax"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabés de Independiente?",
      "tasterPh": "Unas preguntas rápidas para medir tu Ball IQ rojo — tocá una opción y arrancá.",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Jugá el quiz de Independiente",
      "playSub": "Tocá una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.",
      "faqH": "Quiz de Independiente — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz de Independiente",
      "bandH": "¿Te creés que sabés de Independiente? Demostralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz de Independiente. La original, en inglés, está acá:",
      "alsoLink": "Independiente quiz (English)",
      "statsLine": "Gratis · Preguntas de Independiente con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "San Lorenzo",
    "slug": "san-lorenzo",
    i18n: ES_AR,
    "lang": "es",
    "name": "San Lorenzo",
    "h1": "Quiz de San Lorenzo",
    "title": "Quiz de San Lorenzo con respuestas — El Ciclón | Ball IQ",
    "description": "Quiz gratis de San Lorenzo con respuestas explicadas: el Gasómetro, Los Matadores, los goles de Scotta y la Libertadores 2014 de Bauza.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas de San Lorenzo con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "San Lorenzo no nació en una cancha: nació en el patio de una parroquia de Almagro. El cura Lorenzo Massa vio cómo un tranvía casi se lleva puesto a uno de los pibes que jugaban en la calle México y les ofreció el patio salesiano para que patearan tranquilos. El 1 de abril de 1908 esos mismos pibes, que hasta entonces andaban por la calle bajo el nombre de Los Forzosos de Almagro, fundaron el club. Querían ponerle el nombre del cura; Massa aceptó solamente cuando se entendió que San Lorenzo honraba al mártir romano y al Combate de San Lorenzo de 1813, el de los granaderos de San Martín. De ahí también salió lo de Cuervos: cuervo es como se le dice al cura por la sotana negra, y lo que empezó como cargada de las tribunas rivales terminó siendo bandera propia. Si te creés que sabés de San Lorenzo, el quiz arranca justo ahí.",
      "Almagro quedó en el nombre, pero el alma se mudó unas cuadras al sur, a Boedo. Ahí estuvo el viejo Gasómetro de Avenida La Plata, bautizado así porque el bulto de sus tribunas de madera parecía los tanques del gas que había al lado. El último partido que se jugó ahí fue un 0-0 con Boca en diciembre de 1979, con Gatti atajando un penal, y después no quedó nada: durante décadas el terreno de Boedo lo ocupó un hipermercado de Carrefour. Sin cancha propia, en agosto de 1981 San Lorenzo perdió 1-0 con Argentinos Juniors — en cancha de Ferro — y se convirtió en el primero de los cinco grandes en irse al descenso. Volvió en una sola temporada, campeón de la Primera B en noviembre de 1982 y rompiendo récords de público en el ascenso.",
      "Catorce años sin estadio propio terminaron en diciembre de 1993, cuando se inauguró el Nuevo Gasómetro en el Bajo Flores — el Pedro Bidegain, por aquel presidente de los años veinte y treinta — con un 2-1 ante Universidad Católica de Chile y unas cuarenta mil personas adentro. Lo de adentro de la cancha ya venía de antes: el Terceto de Oro con René Pontoni en la gira europea de 1947 que incluyó el 6-1 a España en Madrid, José Sanfilippo goleador del campeonato cuatro años seguidos entre 1958 y 1961, Los Matadores del Metropolitano 1968 que pasaron el torneo invictos y le ganaron la final 2-1 a Estudiantes en tiempo suplementario, y los 60 goles que el Gringo Scotta metió en 1975, marca que en el fútbol argentino nadie igualó en cincuenta años.",
      "Después llegaron el Clausura 1995 del Bambino Veira, que cortó veintiún años sin vuelta olímpica, el doblete de Manuel Pellegrini en 2001 con el Clausura y la Copa Mercosur ante Flamengo por penales, la primera Copa Sudamericana de la historia en 2002 con el 4-0 a Atlético Nacional en Medellín y el Clausura 2007 de Ramón Díaz. Y llegó lo más grande: dos años después de salvarse en la promoción con Instituto, San Lorenzo levantó la Copa Libertadores 2014 con Edgardo Bauza, penal de Néstor Ortigoza y todo, y jugó la final del Mundial de Clubes en Marruecos. De ese Boedo salieron también Lavezzi, Zabaleta, Ángel Correa, Senesi y Gaich. Cada respuesta viene con la explicación escrita, así que si errás una igual te llevás algo: jugá, fijate dónde te caés y volvé a intentarlo."
    ],
    "faq": [
      {
        "q": "¿El quiz de San Lorenzo es gratis?",
        "a": "Sí. Se juega acá mismo en el navegador, sin registro y sin descargar nada. Todas las preguntas de esta página son gratuitas."
      },
      {
        "q": "¿Qué temas cubre?",
        "a": "La fundación de 1908 y el patio de Massa, Boedo y los dos Gasómetros, el descenso del 81 y la vuelta del 82, Los Matadores del 68, Sanfilippo y Scotta, el Mercosur y la Sudamericana, la Libertadores 2014 con Bauza y el Mundial de Clubes, el clásico con Huracán y los jugadores que se fueron a Europa. Va de fácil a realmente difícil."
      },
      {
        "q": "¿De dónde salen las preguntas?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale."
      },
      {
        "q": "¿La aplicación Ball IQ está en español?",
        "a": "Todavía no: esta página está en español, pero la app está en inglés. Estamos midiendo el interés antes de traducirla — si llegaste hasta acá, ya nos estás ayudando a decidirlo."
      }
    ],
    "taster": [
      {
        "id": "q_47249c",
        "q": "La historia de San Lorenzo arranca con un cura, Lorenzo Massa, que les ofreció a unos pibes la seguridad del patio de su parroquia en Almagro. ¿Qué acababa de ver que casi atropella a uno de ellos en la calle?",
        "o": [
          "Un carro de pan",
          "Un tranvía",
          "Un tren a vapor",
          "Un caballo desbocado"
        ],
        "a": 1,
        "hint": "Un tranvía casi atropella a uno de los chicos que jugaban en la esquina de calle México. Massa les abrió el patio de la parroquia salesiana y el club se fundó el 1 de abril de 1908.",
        "en": "A tram"
      },
      {
        "id": "q_c90293",
        "q": "El viejo Gasómetro estaba en la avenida La Plata, en el barrio con el que el club quedó identificado desde entonces. ¿Cuál?",
        "o": [
          "Núñez",
          "La Boca",
          "Parque Patricios",
          "Boedo"
        ],
        "a": 3,
        "hint": "Boedo. El nombre del club dice Almagro, pero la cancha y el alma del club se asentaron unas cuadras más al sur, en Boedo.",
        "en": "Boedo"
      },
      {
        "id": "q_03f495",
        "q": "El clásico más picante de San Lorenzo, presentado muchas veces como el clásico de barrio más grande del mundo, es contra un club apodado El Globo. ¿Cuál?",
        "o": [
          "Vélez Sarsfield",
          "Nueva Chicago",
          "Ferro Carril Oeste",
          "Huracán"
        ],
        "a": 3,
        "hint": "Huracán, del vecino Parque Patricios. El globo contra el ciclón: El Globo versus El Ciclón.",
        "en": "Huracan"
      },
      {
        "id": "q_a491c1",
        "q": "¿En qué año inauguró por fin San Lorenzo el Nuevo Gasómetro, y terminó con 14 años sin cancha propia?",
        "o": [
          "1986",
          "1989",
          "1993",
          "1997"
        ],
        "a": 2,
        "hint": "Diciembre de 1993. El Estadio Pedro Bidegain, bautizado en honor a un presidente del club de los años 20 y 30, se levantó en el Bajo Flores, bien lejos de Boedo.",
        "en": "1993"
      },
      {
        "id": "q_1e814f",
        "q": "San Lorenzo ganó su primera Copa Libertadores en 2014 al vencer a un club paraguayo en una final a dos partidos. ¿Cuál?",
        "o": [
          "Olimpia",
          "Cerro Porteño",
          "Nacional",
          "Libertad"
        ],
        "a": 2,
        "hint": "Nacional de Asunción, en la única final de Libertadores que San Lorenzo jugó en su historia. Terminó 1-1 en Asunción y 1-0 en Buenos Aires.",
        "en": "Nacional"
      },
      {
        "id": "q_8bb6a3",
        "q": "San Lorenzo llegó a la final del Mundial de Clubes de la FIFA 2014 en Marruecos. ¿Qué club europeo le ganó 2-0 y se quedó con el título?",
        "o": [
          "Real Madrid",
          "Barcelona",
          "Bayern Múnich",
          "Atlético Madrid"
        ],
        "a": 0,
        "hint": "Real Madrid, con goles de Sergio Ramos y Gareth Bale en Marrakech.",
        "en": "Real Madrid"
      },
      {
        "id": "q_6336b3",
        "q": "¿Qué club italiano le compró Ezequiel Lavezzi a San Lorenzo en 2007?",
        "o": [
          "Palermo",
          "Udinese",
          "Napoli",
          "Fiorentina"
        ],
        "a": 2,
        "hint": "Napoli pagó una cifra informada de 5,6 millones de euros y Lavezzi se volvió ídolo ahí durante cinco temporadas, antes de pasar al Paris Saint-Germain.",
        "en": "Napoli"
      },
      {
        "id": "q_1081dc",
        "q": "El padre Massa aceptó el nombre San Lorenzo con la condición de que honrara al mártir romano San Lorenzo y a una cosa más. ¿Cuál?",
        "o": [
          "Un combate librado en 1813 por los Granaderos a Caballo de San Martín",
          "El pueblo italiano del que venía la familia del cura",
          "Una escuela salesiana de Turín",
          "La esquina donde jugaban los pibes"
        ],
        "a": 0,
        "hint": "Los chicos querían ponerle el nombre del propio cura. Él aceptó recién cuando quedó entendido que honraba al santo y al Combate de San Lorenzo de 1813, librado en la provincia de Santa Fe por los granaderos de San Martín.",
        "en": "A battle fought in 1813 by San Martin's mounted grenadiers"
      },
      {
        "id": "q_23fe39",
        "q": "¿Por qué a la vieja cancha de la avenida La Plata le decían El Gasómetro?",
        "o": [
          "Una compañía de gas pagó para ponerle su nombre",
          "Su mole se parecía a los tanques gasómetros de la usina de gas vecina",
          "Sus reflectores funcionaban a gas",
          "Se construyó en el terreno de una explosión de gas"
        ],
        "a": 1,
        "hint": "Las enormes tribunas de madera parecían los tanques de almacenamiento de gas que había al lado, así que la hinchada la bautizó el Gasómetro.",
        "en": "Its bulk resembled the gas-holder tanks of the neighbouring gasworks"
      },
      {
        "id": "q_9acd14",
        "q": "San Lorenzo perdió el viejo Gasómetro en 1979 y, durante décadas, el terreno de Boedo quedó ocupado por un hipermercado. ¿De qué cadena?",
        "o": [
          "Coto",
          "Jumbo",
          "Walmart",
          "Carrefour"
        ],
        "a": 3,
        "hint": "Un hipermercado de Carrefour ocupó el terreno durante décadas. El club recuperó el predio mucho después, tras una larga campaña por la vuelta a Boedo.",
        "en": "Carrefour"
      }
    ],
    "sample": [
      {
        "id": "q_3e1f52",
        "q": "¿De dónde viene el apodo Los Cuervos?",
        "o": [
          "De un cuervo pintado en el primer escudo del club",
          "De una camiseta blanquinegra usada en los años 30",
          "De las sotanas negras de los curas que estuvieron detrás de la fundación del club",
          "De un tango escrito en Boedo sobre un cuervo"
        ],
        "a": 2,
        "hint": "Cuervo es, en el habla argentina, una manera de decirle cura, por la sotana negra. Las hinchadas rivales lo usaban para burlarse del origen clerical del club, y los hinchas de San Lorenzo lo hicieron propio.",
        "en": "The black cassocks of the priests behind the club's founding"
      },
      {
        "id": "q_eebf4b",
        "q": "San Lorenzo ganó el Metropolitano 1968 al vencer 2-1 en el alargue en la final. ¿A qué equipo?",
        "o": [
          "Racing Club",
          "Estudiantes de La Plata",
          "Rosario Central",
          "Vélez Sarsfield"
        ],
        "a": 1,
        "hint": "Estudiantes de La Plata se puso en ventaja en la cancha de River hasta que Veglio empató y Fischer lo ganó en el tiempo suplementario. Ese equipo pasó todo el torneo invicto y se lo recuerda como Los Matadores.",
        "en": "Estudiantes de La Plata"
      },
      {
        "id": "q_506e07",
        "q": "¿Cuánto tiempo pasó realmente San Lorenzo en el ascenso después del descenso de 1981?",
        "o": [
          "Una temporada",
          "Dos temporadas",
          "Cuatro temporadas",
          "Seis temporadas"
        ],
        "a": 0,
        "hint": "Una temporada. Llenó canchas por todo Buenos Aires, rompió récords de público en la categoría y selló el ascenso como campeón de la Primera B en noviembre de 1982.",
        "en": "One season"
      },
      {
        "id": "q_ddba8c",
        "q": "En 1975 Héctor «Gringo» Scotta convirtió una cantidad extraordinaria de goles en el año calendario, una marca que sigue sin igualar en el fútbol argentino cincuenta años después. ¿Cuántos?",
        "o": [
          "44",
          "51",
          "60",
          "72"
        ],
        "a": 2,
        "hint": "60: treinta y dos en el Metropolitano y veintiocho en el Nacional, superando la marca de 47 que Arsenio Erico había puesto en 1937. Adidas le mandó una bota de oro por eso.",
        "en": "60"
      },
      {
        "id": "q_54dfe2",
        "q": "El Clausura 1995 cortó una espera de 21 años sin título de liga en San Lorenzo. ¿Qué técnico lo consiguió?",
        "o": [
          "Alfio Basile",
          "Héctor 'Bambino' Veira",
          "Carlos Bianchi",
          "Miguel Ángel Russo"
        ],
        "a": 1,
        "hint": "Héctor «Bambino» Veira, él mismo jugador de San Lorenzo en los años 60. Fue el primer campeonato del club desde el Nacional 1974, sellado en junio de 1995.",
        "en": "Hector 'Bambino' Veira"
      },
      {
        "id": "q_7244e4",
        "q": "¿Quién convirtió el penal que definió la revancha de la final de la Copa Libertadores 2014 en el Nuevo Gasómetro?",
        "o": [
          "Mauro Matos",
          "Néstor Ortigoza",
          "Ángel Correa",
          "Leandro Romagnoli"
        ],
        "a": 1,
        "hint": "Néstor Ortigoza lo cambió por gol desde los doce pasos a los 35 minutos, tras una mano, y ese único gol ganó la serie. Mauro Matos había marcado en la ida en Asunción.",
        "en": "Néstor Ortigoza"
      },
      {
        "id": "q_4affb3",
        "q": "¿Qué DT dirigía a San Lorenzo cuando el club ganó la Copa Libertadores en 2014?",
        "o": [
          "Juan Antonio Pizzi",
          "Diego Simeone",
          "Leonardo Madelón",
          "Edgardo Bauza"
        ],
        "a": 3,
        "hint": "Edgardo Bauza asumió a comienzos de 2014 y levantó el trofeo en ocho meses. Pizzi había ganado el título de liga que los clasificó, pero se fue a España antes de que arrancara la campaña.",
        "en": "Edgardo Bauza"
      },
      {
        "id": "q_73c4bd",
        "q": "¿A qué club le ganó San Lorenzo en la semifinal del Mundial de Clubes 2014?",
        "o": [
          "Cruz Azul",
          "ES Sétif",
          "Auckland City",
          "Western Sydney Wanderers"
        ],
        "a": 2,
        "hint": "Auckland City, el campeón de Oceanía, que llevó a San Lorenzo al alargue antes de caer 2-1 con goles de Pablo Barrientos y Mauro Matos.",
        "en": "Auckland City"
      },
      {
        "id": "q_686ac9",
        "q": "San Lorenzo ganó la Copa Mercosur 2001, su primer título en un torneo de la CONMEBOL. ¿A qué club brasileño venció en la final?",
        "o": [
          "Flamengo",
          "Vasco da Gama",
          "Palmeiras",
          "Corinthians"
        ],
        "a": 0,
        "hint": "Flamengo. Fue 0-0 en el Maracanã y 1-1 en Buenos Aires, y San Lorenzo ganó 4-3 por penales, con el arquero Sebastián Saja atajando dos y convirtiendo uno.",
        "en": "Flamengo"
      },
      {
        "id": "q_d2754b",
        "q": "San Lorenzo ganó la primera edición de la Copa Sudamericana en 2002. ¿A qué club colombiano goleó 4-0 en el global en la final?",
        "o": [
          "América de Cali",
          "Atlético Nacional",
          "Millonarios",
          "Deportivo Cali"
        ],
        "a": 1,
        "hint": "Atlético Nacional. San Lorenzo ganó 4-0 de visitante en Medellín y después empató 0-0 la revancha de local.",
        "en": "Atlético Nacional"
      },
      {
        "id": "q_32fc90",
        "q": "¿Qué técnico ganó el Clausura 2007 con San Lorenzo, el primer título de liga del club en seis años?",
        "o": [
          "Héctor Veira",
          "Gustavo Alfaro",
          "Miguel Ángel Russo",
          "Ramón Díaz"
        ],
        "a": 3,
        "hint": "Ramón Díaz, en el primero de sus dos ciclos en el club. El título de liga anterior había llegado con Pellegrini en el Clausura 2001.",
        "en": "Ramón Díaz"
      },
      {
        "id": "q_b87419",
        "q": "¿A qué club le vendió San Lorenzo en 2014 al delantero de 19 años Ángel Correa, por una cifra estimada en unos 7 millones de euros?",
        "o": [
          "Benfica",
          "Sevilla",
          "Porto",
          "Atlético Madrid"
        ],
        "a": 3,
        "hint": "Atlético Madrid. El pase se acordó en mayo de 2014, pero Correa siguió siendo jugador de San Lorenzo hasta diciembre: una operación para extirparle un tumor en el corazón, en junio de ese año, lo dejó afuera seis meses y su debut en el Atlético recién llegó en agosto de 2015.",
        "en": "Atlético Madrid"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabés de San Lorenzo?",
      "tasterPh": "Preguntas rápidas para medir tu Ball IQ cuervo — el quiz completo tiene muchas más.",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Jugá el quiz de San Lorenzo",
      "playSub": "Tocá una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.",
      "faqH": "Quiz de San Lorenzo — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz de San Lorenzo",
      "bandH": "¿Te creés que sabés de San Lorenzo? Demostralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz de San Lorenzo. La original, en inglés, está acá:",
      "alsoLink": "San Lorenzo quiz (English)",
      "statsLine": "Gratis · Preguntas de San Lorenzo con respuestas explicadas · sin registro"
    }
  },

  // ── MEXICO WAVE, 2026-09-16 ──────────────────────────────────────────────
  // Club América, Chivas, Cruz Azul. Their English packs went live the same
  // week; every entry carries the English question's id and its `en` answer, so
  // this layer asserts no new football facts.
  //
  // ⚠️ MEXICAN REGISTER — the third on this page, after peninsular and
  // Rioplatense. Tuteo ("¿Cuánto sabes…?", "Juega"), portero/técnico/afición,
  // "futbol" without the accent, "en vivo", and the article where the club takes
  // one: "del América" — "de América" reads as the continent. Assembled by
  // build-es-entries-latam.mjs, which checks the register rather than trusting it.
  //
  // The review stage found and removed, before this shipped: an invented origin
  // for Cruz Azul's "La Máquina" nickname, "Fuera de México" attached to finals
  // played in Mexico, "radio" added to a TV business, and a goalkeeper placed in
  // a final the source never puts him in.
  {
    "club": "Club América",
    "slug": "club-america",
    i18n: ES_MX,
    "lang": "es",
    "name": "Club América",
    "h1": "Quiz del Club América",
    "title": "Quiz del América con respuestas — Las Águilas | Ball IQ",
    "description": "Quiz gratis del América con respuestas: el gol de oro de 2002, el cabezazo de Moisés Muñoz, el tricampeonato, el Azteca, Zamorano y el Clásico Nacional.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas del América con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "El América nació en la Ciudad de México el 12 de octubre de 1916, y el nombre no fue casualidad: esa fecha, la de la llegada de Colón a América, se celebra en México como Día de la Raza, y de ahí salió «América». En 1959 compró el club Emilio Azcárraga Milmo, cuya familia tenía el negocio de televisión Telesistema Mexicano, que en 1973 se fusionó en Televisa; durante décadas el club se manejó como parte de ese imperio. Siete años después de aquella compra se inauguró el Estadio Azteca, el 29 de mayo de 1966, con un empate 2-2 entre el América y el Torino de Italia. Este quiz empieza ahí y no se detiene.",
      "La vitrina se cuenta final por final. En la 1983-84 el América le ganó la final al Guadalajara, uno de los capítulos más recordados del Clásico Nacional, y al año siguiente repitió ante Pumas UNAM después de dos empates y un partido de desempate. En el Verano 2002, con Manuel Lapuente como técnico, Hugo Norberto Castillo metió de cabeza el gol de oro contra Necaxa y cortó una espera de trece años. En el Clausura 2005 llegó el 6-3 a Tecos en el Azteca. En el Clausura 2013 el portero Moisés Muñoz subió a un tiro de esquina en tiempo de compensación, su cabezazo mandó la final a tiempo extra y el título se ganó en penales con el Piojo Herrera, que en su segunda etapa también levantó el Apertura 2018 ante el Cruz Azul en el Clásico Joven. Y con el 3-2 global a Monterrey en el Apertura 2024, el América fue el primer club de la era de torneos cortos en ganar tres títulos seguidos.",
      "No todo es festejo, y el quiz tampoco lo esconde. En la final del Apertura 2013, el León de Gustavo Matosas ganó 2-0 en casa y 3-1 en el Estadio Azteca. En la liguilla del Clausura 2023, Chivas le dio la vuelta a un 1-0 de la ida y ganó 3-1 en el Azteca la semifinal del Clásico Nacional. Pero también está la remontada del Apertura 2014: tras perder la ida 1-0, el América de Antonio Mohamed le metió 3-0 a Tigres en la vuelta, con tres expulsados en el rival. En torneos internacionales llegaron la Copa de Campeones de la CONCACAF 2006 ante Toluca y la Liga de Campeones 2014-15 ante el Montreal Impact, pero también la final de la Copa Sudamericana 2007 perdida por gol de visitante con Arsenal de Sarandí, las semifinales del Mundial de Clubes ante el Barcelona en 2006 y el Real Madrid en 2016, y el repechaje de mayo de 2025 que LAFC ganó 2-1 en tiempo extra.",
      "Y luego están los nombres. Kalusha Bwalya llegó del PSV en 1994 y se volvió figura de culto; era capitán de Zambia y había sido Futbolista Africano del Año en 1988. Cuauhtémoc Blanco se fue a préstamo al Real Valladolid en 2000, pero una lesión de rodilla con la Selección Mexicana ante Trinidad y Tobago, ese mismo octubre, le recortó la aventura. Iván Zamorano llegó del Inter en 2001, Salvador Cabañas venía de hacer goles en Jaguares de Chiapas cuando firmó en 2006, y Guillermo Ochoa, surgido de la cantera, se fue en 2011 al AC Ajaccio de Córcega. En 2019 Edson Álvarez se fue al Ajax y Oribe Peralta cruzó a Chivas tras cinco años en el club, una de las transferencias más discutidas de la época. ¿Cuánto sabes de verdad del América? Juega y demuéstralo."
    ],
    "faq": [
      {
        "q": "¿El quiz del América es gratis?",
        "a": "Sí. Se juega aquí mismo en el navegador, sin registro y sin descargar nada. Eliges una respuesta y cada pregunta trae su explicación, aciertes o no, así que hasta un error te deja algo."
      },
      {
        "q": "¿Qué temas cubre?",
        "a": "La fundación de 1916 y el origen del nombre, la llegada de Azcárraga y Televisa, la inauguración del Estadio Azteca, las finales de liga desde la 1983-84 hasta el tricampeonato del Apertura 2024, el gol de oro de 2002, el cabezazo de Moisés Muñoz, el Clásico Nacional con Chivas y el Clásico Joven con el Cruz Azul, la CONCACAF, la Sudamericana, la Libertadores y el Mundial de Clubes, y jugadores como Bwalya, Blanco, Zamorano, Cabañas, Ochoa, Edson Álvarez y Oribe Peralta."
      },
      {
        "q": "¿De dónde salen las preguntas?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale."
      },
      {
        "q": "¿Qué tan difícil es?",
        "a": "Va de fácil a realmente difícil. Cualquier aficionado del América sabe quién dirigió los títulos de 2013 y 2018, pero pocos recuerdan contra quién se inauguró el Azteca o quién eliminó a las Águilas en las semifinales de la Libertadores 2008. Lo que ves en esta página es solo una muestra: el quiz completo tiene muchas más."
      }
    ],
    "taster": [
      {
        "id": "q_1b339c",
        "q": "En 1959 el Club América fue comprado por Emilio Azcárraga Milmo. ¿En qué empresa de medios se convirtió después el negocio de televisión de su familia?",
        "o": [
          "TV Azteca",
          "Multimedios",
          "Televisa",
          "Grupo Imagen"
        ],
        "a": 2,
        "hint": "El Telesistema Mexicano de la familia Azcárraga se fusionó en Televisa en 1973, y el club se manejó durante décadas como parte de ese imperio.",
        "en": "Televisa"
      },
      {
        "id": "q_652c94",
        "q": "Kalusha Bwalya se volvió un ídolo de culto en el América tras llegar del PSV en 1994. ¿De qué selección fue capitán?",
        "o": [
          "Nigeria",
          "Camerún",
          "Ghana",
          "Zambia"
        ],
        "a": 3,
        "hint": "Bwalya es uno de los mejores futbolistas en la historia de Zambia y fue nombrado Futbolista Africano del Año en 1988.",
        "en": "Zambia"
      },
      {
        "id": "q_ffb630",
        "q": "¿Qué director técnico llevó al América a los títulos de liga del Clausura 2013 y del Apertura 2018?",
        "o": [
          "Miguel Herrera",
          "Antonio Mohamed",
          "Ricardo La Volpe",
          "Ignacio Ambriz"
        ],
        "a": 0,
        "hint": "El «Piojo» Herrera fue campeón en 2013, se fue a dirigir a la Selección Mexicana y volvió a ganar el título en su segunda etapa en el club.",
        "en": "Miguel Herrera"
      },
      {
        "id": "q_62f84d",
        "q": "En 2019, Edson Álvarez dejó el América. ¿A qué club holandés se fue?",
        "o": [
          "Ajax",
          "PSV Eindhoven",
          "Feyenoord",
          "AZ Alkmaar"
        ],
        "a": 0,
        "hint": "El Ajax lo fichó en julio de 2019 con un contrato por cinco años, y más tarde pasó al West Ham en 2023.",
        "en": "Ajax"
      },
      {
        "id": "q_a341c4",
        "q": "En junio de 2019, el delantero Oribe Peralta dejó el América. ¿A qué club de la Liga MX se fue?",
        "o": [
          "Guadalajara",
          "Santos Laguna",
          "Cruz Azul",
          "Toluca"
        ],
        "a": 0,
        "hint": "Su pase a Chivas, el rival más acérrimo del América, después de cinco años y dos títulos de liga en el club, lo convirtió en uno de los traspasos más polémicos de la época.",
        "en": "Guadalajara"
      },
      {
        "id": "q_b5d977",
        "q": "El Club América se fundó en la Ciudad de México en 1916, y su nombre se eligió por la fecha de su fundación. ¿Qué día fue?",
        "o": [
          "Día de la Raza",
          "Día de la Independencia",
          "Día de la Revolución",
          "Cinco de Mayo"
        ],
        "a": 0,
        "hint": "El club se fundó el 12 de octubre de 1916, el día que recuerda la llegada de Colón a América y que en México se celebra como Día de la Raza; de ahí viene el nombre «América».",
        "en": "Columbus Day"
      },
      {
        "id": "q_e13fd1",
        "q": "El Club América ganó el título de liga de la temporada 1983-84. ¿A qué club venció en la final?",
        "o": [
          "Toluca",
          "Pumas UNAM",
          "Cruz Azul",
          "Guadalajara"
        ],
        "a": 3,
        "hint": "El América venció a Chivas, su rival del Clásico Nacional, en la final de 1983-84, una de las finales más famosas en la historia de esa rivalidad.",
        "en": "Guadalajara"
      },
      {
        "id": "q_6edd39",
        "q": "El Club América ganó la Liga de Campeones de la CONCACAF 2014-15. ¿A qué club venció en la final?",
        "o": [
          "Real Salt Lake",
          "Tigres UANL",
          "Montreal Impact",
          "LA Galaxy"
        ],
        "a": 2,
        "hint": "El América venció al Montreal Impact en la final y ganó el partido de vuelta en Montreal.",
        "en": "Montreal Impact"
      },
      {
        "id": "q_8d1512",
        "q": "En el Mundial de Clubes de la FIFA 2006 en Japón, ¿qué club eliminó al América en la semifinal?",
        "o": [
          "Internacional",
          "Al Ahly",
          "Barcelona",
          "Real Madrid"
        ],
        "a": 2,
        "hint": "El Barcelona le ganó 4-0 al América en la semifinal. Después, el América perdió el partido por el tercer lugar contra el Al Ahly.",
        "en": "Barcelona"
      },
      {
        "id": "q_ed3bc8",
        "q": "¿Qué portero anotó de cabeza en tiempo de compensación para el América en la final del Clausura 2013, forzando los tiempos extra antes de que el América ganara en penales?",
        "o": [
          "Jesús Corona",
          "Moisés Muñoz",
          "Guillermo Ochoa",
          "Oswaldo Sánchez"
        ],
        "a": 1,
        "hint": "Moisés Muñoz subió a rematar un tiro de esquina al final y su cabezazo forzó los tiempos extra. El América terminó ganando el título en penales.",
        "en": "Moisés Muñoz"
      }
    ],
    "sample": [
      {
        "id": "q_8ed040",
        "q": "El Club América ganó el título de liga del Apertura 2018. ¿A qué club venció en la final?",
        "o": [
          "Santos Laguna",
          "Monterrey",
          "Tigres UANL",
          "Cruz Azul"
        ],
        "a": 3,
        "hint": "El América venció 2-0 en el global al Cruz Azul en la final del Clásico Joven del Apertura 2018.",
        "en": "Cruz Azul"
      },
      {
        "id": "q_c911f6",
        "q": "A principios de los 2000, Cuauhtémoc Blanco salió del América cedido a préstamo a España. ¿En qué club jugó?",
        "o": [
          "Real Betis",
          "Real Valladolid",
          "Celta de Vigo",
          "Espanyol"
        ],
        "a": 1,
        "hint": "Blanco fue cedido al Real Valladolid en 2000, pero una grave lesión de rodilla que sufrió jugando con México contra Trinidad y Tobago en octubre de ese año limitó su etapa allá.",
        "en": "Real Valladolid"
      },
      {
        "id": "q_570f98",
        "q": "Iván Zamorano llegó al América en 2001. ¿De qué club venía?",
        "o": [
          "Real Madrid",
          "Inter de Milán",
          "Colo-Colo",
          "Sevilla"
        ],
        "a": 1,
        "hint": "Zamorano llegó a México procedente del Inter de Milán. Antes había jugado en el Sevilla y el Real Madrid, y terminó su carrera en el Colo-Colo tras salir del América.",
        "en": "Inter Milan"
      },
      {
        "id": "q_356717",
        "q": "Con un gol de oro de Hugo Norberto Castillo, el América ganó el título del Verano 2002. ¿Contra qué club fue la final?",
        "o": [
          "Morelia",
          "Toluca",
          "Necaxa",
          "Pachuca"
        ],
        "a": 2,
        "hint": "Castillo marcó de cabeza el gol de oro en tiempos extra contra el Necaxa, y así terminó la espera de 13 años del América por un título de liga.",
        "en": "Necaxa"
      },
      {
        "id": "q_6596b6",
        "q": "¿Qué club le ganó 5-1 en el global al América en la final del Apertura 2013?",
        "o": [
          "Tigres",
          "León",
          "Santos Laguna",
          "Toluca"
        ],
        "a": 1,
        "hint": "El León de Gustavo Matosas ganó 2-0 en casa y luego 3-1 en el Estadio Azteca.",
        "en": "León"
      },
      {
        "id": "q_27f99e",
        "q": "El América ganó la final del Apertura 2014. ¿Contra qué club, que se quedó con tres jugadores expulsados en el partido de vuelta?",
        "o": [
          "Monterrey",
          "Pachuca",
          "Tigres",
          "Cruz Azul"
        ],
        "a": 2,
        "hint": "El América perdió 1-0 la ida y luego le ganó 3-0 a Tigres en el Azteca para imponerse 3-1 en el global con Antonio Mohamed.",
        "en": "Tigres"
      },
      {
        "id": "q_30dcff",
        "q": "¿Qué club ganó 3-1 en el Estadio Azteca para eliminar al América en las semifinales del Clausura 2023?",
        "o": [
          "Tigres",
          "Monterrey",
          "Guadalajara",
          "Toluca"
        ],
        "a": 2,
        "hint": "Chivas le dio la vuelta a una derrota de 1-0 en la ida para ganar la semifinal del Clásico Nacional, y después perdió la final ante Tigres.",
        "en": "Guadalajara"
      },
      {
        "id": "q_e47825",
        "q": "¿A qué club venció el América en la final del Apertura 2024 para convertirse en el primer club de la era de torneos cortos de la Liga MX en ganar tres títulos seguidos?",
        "o": [
          "Cruz Azul",
          "Monterrey",
          "Toluca",
          "Tigres"
        ],
        "a": 1,
        "hint": "El América venció al Monterrey 3-2 en el global. Ese título llegó después de los que ganó ante Tigres en el Apertura 2023 y ante el Cruz Azul en el Clausura 2024.",
        "en": "Monterrey"
      },
      {
        "id": "q_ad240a",
        "q": "¿De qué club de la Liga MX era director técnico André Jardine antes de llegar al América en 2023?",
        "o": [
          "Tijuana",
          "Atlético San Luis",
          "Querétaro",
          "Santos Laguna"
        ],
        "a": 1,
        "hint": "El América llegó a un acuerdo con el Atlético San Luis por el brasileño, que había ganado la medalla de oro olímpica con Brasil en Tokio 2020.",
        "en": "Atlético San Luis"
      },
      {
        "id": "q_0c1f26",
        "q": "¿Qué club le ganó 2-0 al América en las semifinales del Mundial de Clubes de la FIFA 2016?",
        "o": [
          "Mamelodi Sundowns",
          "Kashima Antlers",
          "Atlético Nacional",
          "Real Madrid"
        ],
        "a": 3,
        "hint": "El Real Madrid venció al América en la semifinal y terminó ganando el torneo. Después, el América perdió el partido por el tercer lugar ante el Atlético Nacional en penales.",
        "en": "Real Madrid"
      },
      {
        "id": "q_91d95d",
        "q": "¿Ante qué club de la MLS perdió el América, en mayo de 2025, un repechaje a partido único por un lugar en el Mundial de Clubes de la FIFA 2025?",
        "o": [
          "Los Angeles FC",
          "Inter Miami",
          "Columbus Crew",
          "Seattle Sounders"
        ],
        "a": 0,
        "hint": "LAFC ganó 2-1 en tiempo extra en el BMO Stadium, con el gol del triunfo de Denis Bouanga.",
        "en": "Los Angeles FC"
      },
      {
        "id": "q_7cac65",
        "q": "¿Contra qué club europeo empató 2-2 el Club América en la inauguración del Estadio Azteca, el 29 de mayo de 1966?",
        "o": [
          "Torino",
          "Real Madrid",
          "Benfica",
          "Valencia"
        ],
        "a": 0,
        "hint": "El Torino de Italia fue el visitante en el partido inaugural del Azteca, que terminó 2-2.",
        "en": "Torino"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del América?",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del América",
      "playSub": "Toca una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.",
      "bandH": "¿Crees que sabes del América? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del América. La original, en inglés, está aquí:",
      "alsoLink": "Club América quiz (English)",
      "tasterPh": "Toca una opción y demuestra cuánto sabes del América",
      "faqH": "Quiz del América — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz del América",
      "statsLine": "Gratis · Preguntas del América con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "Guadalajara",
    "slug": "chivas",
    i18n: ES_MX,
    "lang": "es",
    "name": "Chivas",
    "h1": "Quiz de Chivas: ¿cuánto sabes del Rebaño Sagrado?",
    "title": "Quiz de Chivas con respuestas — El Rebaño Sagrado | Ball IQ",
    "description": "Quiz de Chivas con respuestas: el Campeonísimo, el Clásico Tapatío, la final de la Libertadores 2010 y el Clausura 2017. Juega gratis, sin registro.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas de Chivas con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "Hay aficionados que se saben la alineación de memoria y hay aficionados que se saben la historia. Este quiz de Chivas es para los segundos. El Rebaño Sagrado nació en Guadalajara en 1906 como Club Unión, fundado por el belga Edgar Everaert, y dos años después tomó el nombre de su ciudad. Luego vino el Campeonísimo: siete títulos de liga en nueve temporadas, entre la 1956-57 y la 1964-65. Solo se escaparon dos, y una de ellas, la 1962-63, se la quedó el Oro, el vecino tapatío que ganó ahí su único título de Primera División. En esa misma época Chivas ganó la primera Copa de Campeones de la CONCACAF, en 1962, y un defensa, José «Jamaicón» Villegas, le dio nombre al síndrome del Jamaicón, la forma en que el futbol mexicano llama a la nostalgia del jugador que extraña su casa en el extranjero.",
      "Las preguntas recorren las finales que la afición de Chivas no olvida. Está la Final del Siglo de 1983-84, perdida contra el América y convertida en más leña para el Clásico Nacional. Está el Verano 1997 de Ricardo Ferretti, cerrado con un 6-1 al Toros Neza en la vuelta. Está el Clausura 2004, con los dos partidos empatados y los penales 5-4 para Pumas en la Ciudad de México. Y está el Apertura 2006 de José Manuel «Chepo» de la Torre: 1-1 en la ida en el Estadio Jalisco y 2-1 en la cancha del Toluca, con el gol de Adolfo «Bofo» Bautista, para el título de liga número 11. Después llegaron el Clausura 2017 ante Tigres con Matías Almeyda y la herida del Clausura 2023, cuando el equipo de Veljko Paunović llegó a ir 2-0 arriba en el Estadio Akron y Tigres se llevó el título con un gol de Guido Pizarro en tiempo extra.",
      "En el plano internacional, el Rebaño también tiene su archivo. En la Copa Libertadores 2010, con José Luis «Güero» Real en la banca, Chivas dejó en el camino a Vélez Sarsfield, Libertad y Universidad de Chile y llegó a la final, donde el Internacional de Porto Alegre le ganó los dos partidos; la ida se jugó en Zapopan, en el estadio que abrió como Estadio Omnilife y hoy es el Estadio Akron. Ahí mismo, en 2018, el equipo de Almeyda levantó la Liga de Campeones de la CONCACAF en penales contra Toronto FC. Ese año, en el Mundial de Clubes de Emiratos Árabes Unidos, Kashima Antlers le remontó para ganar 3-2, y el partido por el quinto lugar se fue en penales ante Espérance. También hay preguntas sobre Chivas USA, el club hermano que fundó el dueño Jorge Vergara y que jugó en la MLS de 2005 a 2014.",
      "Y luego está la gente. Tomás Balcázar, jugador de Chivas y abuelo materno de Javier «Chicharito» Hernández, le anotó a Francia en el Mundial de 1954. Su nieto jugó con los dos equipos la noche en que se inauguró el Estadio Omnilife, en julio de 2010, contra el Manchester United, y en enero de 2024 volvió a su club de toda la vida después de cuatro años en el LA Galaxy. De la cantera salió Carlos Vela rumbo al Arsenal en 2005; Carlos Salcido se fue al PSV después del Mundial 2006, Omar Bravo al Deportivo La Coruña en 2008 y Marco Fabián al Eintracht Frankfurt en 2015. Hasta Johan Cruyff pasó por el club como asesor y recomendó a John van 't Schip como técnico. Cada respuesta trae su explicación, así que aunque falles te llevas algo. Juega gratis, sin registro, y demuestra cuánto sabes del Rebaño."
    ],
    "faq": [
      {
        "q": "¿Contra quién juega Chivas el Clásico Tapatío?",
        "a": "Contra el Atlas. El Clásico Tapatío es el clásico de la ciudad de Guadalajara entre Chivas y Atlas. El otro gran clásico de Chivas es el Clásico Nacional contra el América, que ganó la Final del Siglo de 1983-84 y le echó todavía más leña a esa rivalidad."
      },
      {
        "q": "¿Dónde juega Chivas de local?",
        "a": "En el Estadio Akron, en Zapopan, desde 2010. Se inauguró en julio de ese año como Estadio Omnilife, con un amistoso contra el Manchester United. Antes de mudarse a Zapopan, Chivas jugaba sus partidos de local en el Estadio Jalisco, donde se disputó la ida de la final del Apertura 2006."
      },
      {
        "q": "¿Qué tan difícil es el quiz de Chivas?",
        "a": "Hay de todo. Algunas preguntas son para cualquier aficionado, como el rival del Clásico Tapatío o el título de la Liga de Campeones de la CONCACAF 2018, y otras van al fondo del archivo, como el nombre con el que se fundó el club en 1906. Aquí ves una muestra; el quiz completo tiene muchas más. Es gratis y no necesitas registrarte."
      },
      {
        "q": "¿De dónde salen las preguntas y cómo se revisan?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale."
      }
    ],
    "taster": [
      {
        "id": "q_f700ee",
        "q": "¿Contra quién juega Chivas el Clásico Tapatío?",
        "o": [
          "Tecos",
          "Atlas",
          "Leones Negros",
          "Oro"
        ],
        "a": 1,
        "hint": "El Clásico Tapatío es el clásico de la ciudad de Guadalajara entre Chivas y el Atlas.",
        "en": "Atlas"
      },
      {
        "id": "q_bf9a1b",
        "q": "¿Contra qué club brasileño perdió Chivas la final de la Copa Libertadores 2010?",
        "o": [
          "São Paulo",
          "Santos",
          "Cruzeiro",
          "Internacional"
        ],
        "a": 3,
        "hint": "El Internacional de Porto Alegre le ganó a Chivas tanto en la ida como en la vuelta de la final de 2010.",
        "en": "Internacional"
      },
      {
        "id": "q_64a640",
        "q": "¿Contra qué club de la MLS ganó Chivas en penales la Liga de Campeones de la CONCACAF 2018?",
        "o": [
          "Toronto FC",
          "Seattle Sounders",
          "LA Galaxy",
          "New York Red Bulls"
        ],
        "a": 0,
        "hint": "La final contra el Toronto FC se definió en tanda de penales en el Estadio Akron, y Chivas la ganó.",
        "en": "Toronto FC"
      },
      {
        "id": "q_303bf5",
        "q": "¿En qué liga jugó de 2005 a 2014 Chivas USA, el club hermano fundado por Jorge Vergara, dueño de Chivas?",
        "o": [
          "USL First Division",
          "NASL",
          "Major League Soccer",
          "USL Second Division"
        ],
        "a": 2,
        "hint": "Chivas USA jugó en la MLS desde 2005 hasta que el club desapareció tras la temporada 2014.",
        "en": "Major League Soccer"
      },
      {
        "id": "q_aca7ef",
        "q": "¿Qué técnico llevó a Chivas tanto al título de liga del Clausura 2017 como a la Liga de Campeones de la CONCACAF 2018?",
        "o": [
          "Matías Almeyda",
          "Tomás Boy",
          "José Cardozo",
          "Luis Fernando Tena"
        ],
        "a": 0,
        "hint": "Matías Almeyda ganó ambos y luego dejó Chivas en 2018. Cardozo, Boy y Tena dirigieron al club después de él.",
        "en": "Matías Almeyda"
      },
      {
        "id": "q_27198b",
        "q": "¿Cuántos títulos de liga ganó Chivas en la racha del Campeonísimo, de 1956–57 a 1964–65?",
        "o": [
          "5",
          "6",
          "7",
          "8"
        ],
        "a": 2,
        "hint": "Siete títulos en nueve temporadas. Solo se le escaparon 1957–58 y 1962–63.",
        "en": "7"
      },
      {
        "id": "q_ea693b",
        "q": "¿En qué jugador de Chivas de la época del Campeonísimo se inspira el «síndrome del Jamaicón», la expresión mexicana para la nostalgia de un futbolista en el extranjero?",
        "o": [
          "Salvador Reyes",
          "Guillermo Sepúlveda",
          "Jaime Gómez",
          "José Villegas"
        ],
        "a": 3,
        "hint": "El defensa José «Jamaicón» Villegas sufrió famosamente de nostalgia por su tierra en un viaje a Europa.",
        "en": "José Villegas"
      },
      {
        "id": "q_3d8e6f",
        "q": "¿En qué año ganó Chivas la primera Copa de Campeones de la CONCACAF de la historia?",
        "o": [
          "1959",
          "1962",
          "1967",
          "1971"
        ],
        "a": 1,
        "hint": "Chivas ganó la primera edición de la Copa de Campeones de la CONCACAF en 1962.",
        "en": "1962"
      },
      {
        "id": "q_6cbef3",
        "q": "¿Contra qué club perdió Chivas la final de liga 1983–84, apodada la «Final del Siglo»?",
        "o": [
          "América",
          "Cruz Azul",
          "Atlas",
          "Pumas UNAM"
        ],
        "a": 0,
        "hint": "El América le ganó a Chivas esa final, que le echó más leña al Clásico Nacional.",
        "en": "América"
      },
      {
        "id": "q_732563",
        "q": "¿A qué club le ganó la final el Guadalajara de Ricardo Ferretti para conquistar el título del Verano 1997?",
        "o": [
          "Toluca",
          "Cruz Azul",
          "Toros Neza",
          "Santos Laguna"
        ],
        "a": 2,
        "hint": "Chivas goleó 6–1 a Toros Neza en el partido de vuelta para ganar el título del Verano 1997.",
        "en": "Toros Neza"
      }
    ],
    "sample": [
      {
        "id": "q_02e446",
        "q": "¿Quién dirigió a Chivas al título de liga del Apertura 2006?",
        "o": [
          "Ricardo Ferretti",
          "Efraín Flores",
          "José Manuel de la Torre",
          "Matías Almeyda"
        ],
        "a": 2,
        "hint": "José Manuel «Chepo» de la Torre llevó a Chivas al título del Apertura 2006 y después fue técnico de la Selección Mexicana.",
        "en": "José Manuel de la Torre"
      },
      {
        "id": "q_ffc0a3",
        "q": "¿A qué club venció Chivas en la final para ganar el título del Clausura 2017?",
        "o": [
          "Monterrey",
          "Tigres UANL",
          "Santos Laguna",
          "América"
        ],
        "a": 1,
        "hint": "Chivas le ganó a Tigres en la serie de ida y vuelta para ganar el título del Clausura 2017.",
        "en": "Tigres UANL"
      },
      {
        "id": "q_f05564",
        "q": "¿Contra qué club europeo se inauguró en julio de 2010 el nuevo Estadio Omnilife de Chivas, con un partido amistoso?",
        "o": [
          "Real Madrid",
          "Chelsea",
          "Barcelona",
          "Manchester United"
        ],
        "a": 3,
        "hint": "El Manchester United fue el rival de la inauguración. Chicharito, que acababa de llegar al United, jugó con los dos equipos esa noche.",
        "en": "Manchester United"
      },
      {
        "id": "q_0a58c9",
        "q": "¿Qué club europeo fichó en 2005 a Carlos Vela, surgido de las fuerzas básicas de Chivas?",
        "o": [
          "Real Madrid",
          "Barcelona",
          "Arsenal",
          "Manchester United"
        ],
        "a": 2,
        "hint": "El Arsenal fichó a Vela en 2005, el año en que ganó el Mundial Sub-17 con México.",
        "en": "Arsenal"
      },
      {
        "id": "q_e512d4",
        "q": "¿En qué club se le terminó el contrato a Javier «Chicharito» Hernández antes de volver a Chivas en enero de 2024?",
        "o": [
          "Sevilla",
          "Inter Miami",
          "West Ham United",
          "LA Galaxy"
        ],
        "a": 3,
        "hint": "Volvió al club de su infancia después de cuatro años en el LA Galaxy. Antes había jugado en el Sevilla y el West Ham.",
        "en": "LA Galaxy"
      },
      {
        "id": "q_fbeb41",
        "q": "¿En qué estadio fue local Chivas en la final de ida del Apertura 2006?",
        "o": [
          "Estadio Jalisco",
          "Estadio Azteca",
          "Estadio 3 de Marzo",
          "Estadio Nemesio Díez"
        ],
        "a": 0,
        "hint": "Antes de mudarse a Zapopan en 2010, Chivas jugaba de local en el Estadio Jalisco. La ida ahí terminó 1-1.",
        "en": "Estadio Jalisco"
      },
      {
        "id": "q_f87c49",
        "q": "¿Contra quién jugó Chivas la final del Apertura 2006, que ganó 3-2 en el global con el gol del triunfo de Adolfo «Bofo» Bautista como visitante?",
        "o": [
          "Pachuca",
          "América",
          "Toluca",
          "Monterrey"
        ],
        "a": 2,
        "hint": "Chivas ganó 2-1 en la cancha del Toluca tras el 1-1 del partido de ida, y así conquistó su título de liga número 11.",
        "en": "Toluca"
      },
      {
        "id": "q_e918d3",
        "q": "¿Contra qué club perdió Chivas en penales la final del Clausura 2004?",
        "o": [
          "Pachuca",
          "Monterrey",
          "Pumas UNAM",
          "UAG Tecos"
        ],
        "a": 2,
        "hint": "Los dos partidos terminaron empatados y Pumas ganó la tanda 5-4 en la Ciudad de México. Fue el primero de sus dos títulos seguidos de 2004.",
        "en": "Pumas UNAM"
      },
      {
        "id": "q_8d34d2",
        "q": "¿Contra qué club perdió Chivas 3-2 en su primer partido del Mundial de Clubes de la FIFA 2018, en los Emiratos Árabes Unidos?",
        "o": [
          "Espérance de Tunis",
          "Al Ain",
          "River Plate",
          "Kashima Antlers"
        ],
        "a": 3,
        "hint": "Kashima Antlers remontó después de ir abajo por un gol y ganó 3-2. Luego, Chivas perdió en penales el partido por el quinto lugar ante el Espérance.",
        "en": "Kashima Antlers"
      },
      {
        "id": "q_a33685",
        "q": "¿Quién era el técnico de Chivas en la final del Clausura 2023, que Tigres ganó 3-2 en el tiempo extra del partido de vuelta?",
        "o": [
          "Ricardo Cadena",
          "Veljko Paunović",
          "Víctor Manuel Vucetich",
          "Fernando Gago"
        ],
        "a": 1,
        "hint": "Veljko Paunović llevó a Chivas a la final en su primera temporada. Iban ganando 2-0 en el Estadio Akron, pero perdieron con un gol de Guido Pizarro en el tiempo extra.",
        "en": "Veljko Paunović"
      },
      {
        "id": "q_953ca1",
        "q": "¿Qué club fue a dirigir Fernando Gago cuando dejó Chivas durante el Apertura 2024?",
        "o": [
          "River Plate",
          "Boca Juniors",
          "Racing Club",
          "Independiente"
        ],
        "a": 1,
        "hint": "Gago regresó a Boca Juniors, el club donde empezó como jugador, y tomó el cargo en octubre de 2024.",
        "en": "Boca Juniors"
      },
      {
        "id": "q_52ebc6",
        "q": "¿Qué club holandés fichó al defensa de Chivas Carlos Salcido después del Mundial de 2006?",
        "o": [
          "PSV",
          "Feyenoord",
          "Ajax",
          "AZ"
        ],
        "a": 0,
        "hint": "Salcido llegó al PSV Eindhoven en julio de 2006 y ganó dos títulos de la Eredivisie antes de pasar al Fulham en 2010.",
        "en": "PSV"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes de Chivas?",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz de Chivas",
      "playSub": "Toca una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.",
      "bandH": "¿Crees que sabes de Chivas? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz de Chivas. La original, en inglés, está aquí:",
      "alsoLink": "Chivas quiz (English)",
      "tasterPh": "Preguntas rápidas para medir tu Ball IQ del Rebaño.",
      "faqH": "Quiz de Chivas — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz de Chivas",
      "statsLine": "Gratis · Preguntas de Chivas con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "Cruz Azul",
    "slug": "cruz-azul",
    i18n: ES_MX,
    "lang": "es",
    "name": "Cruz Azul",
    "h1": "Quiz del Cruz Azul",
    "title": "Quiz del Cruz Azul con respuestas — La Máquina | Ball IQ",
    "description": "Quiz gratis del Cruz Azul con respuestas explicadas: La Máquina de los 70, la final de Libertadores 2001, el Invierno 97 y el Guardianes 2021.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas del Cruz Azul con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "Raúl Cárdenas le dio al Cruz Azul su primer título de liga en la temporada 1968-69 y después armó La Máquina de los años setenta. Pero este quiz gratuito empieza mucho antes, el 22 de mayo de 1927, cuando trabajadores de una cooperativa cementera fundaron el club en Jasso, Hidalgo, el pueblo que hoy se llama Ciudad Cooperativa Cruz Azul. Ahí jugaba de local, en el Estadio 10 de Diciembre, y ahí aparece Guillermo Álvarez Macías, trabajador de la cooperativa desde niño y su gerente general desde diciembre de 1953, que apostó por la vida deportiva del club: el Cruz Azul se hizo profesional en 1961 y llegó a la máxima categoría en 1964.",
      "En 1971 el equipo dejó Jasso por el Estadio Azteca. Con Cárdenas como técnico, el club sumó cinco títulos de liga entre 1968-69 y 1973-74, y ganó tres seguidos de 1971-72 a 1973-74, con el chileno Alberto «El Mariscal» Quintano en la defensa y bajo los tres palos Miguel Marín, el portero argentino conocido como «Superman», que había llegado de Vélez Sarsfield apodado «El Gato». La final a partido único de 1971-72, el 4-1 al América del 9 de julio de 1972, se considera el arranque del Clásico Joven. Ignacio «Nacho» Trelles cerró la época dorada con dos títulos seguidos, y el de 1979-80 abrió una espera de 17 años. También hay preguntas de casa: el Azteca fue su estadio de 1971 a 1996, luego llegó el Estadio Azul, en Ciudad de los Deportes y junto a la Plaza México, la plaza de toros más grande del mundo, y en 2018 el equipo regresó al Azteca.",
      "Los noventa son de Carlos Hermosillo, campeón de goleo tres temporadas seguidas, de 1993-94 a 1995-96. En agosto de 1997 metió dos goles en la remontada de 2-0 abajo a 5-3 ante el LA Galaxy, en la final de la Copa de Campeones de la CONCACAF jugada en el RFK Stadium de Washington, y el 7 de diciembre, ensangrentado, anotó de penal el gol de oro en tiempo extra ante el León, en el Nou Camp, para ganar el Invierno 1997 con Luis Fernando Tena como técnico y Juan Reynoso en la cancha. Óscar «Conejo» Pérez, campeón de ese Invierno 1997 y en el club de 1993 a 2008, estuvo en la portería en 2001, cuando el Cruz Azul se convirtió en el primer club mexicano en llegar a una final de Copa Libertadores: Boca Juniors ganó 1-0 en el Azteca, Paco Palencia devolvió el 1-0 en La Bombonera y Boca se llevó los penales 3-1. El quiz tampoco esquiva lo que duele, como el Clausura 2013: un 2-0 global que el América empató en los últimos minutos, con un cabezazo de Aquivaldo Mosquera y otro del portero Moisés Muñoz en tiempo de compensación, antes de ganar la tanda 4-2.",
      "Lo reciente se contesta con el corazón en la mano. En 2014, otra vez con Tena, el Cruz Azul ganó la Liga de Campeones de la CONCACAF ante el Toluca por gol de visitante: 0-0 en el Estadio Azul y 1-1 en el Nemesio Díez, con gol de Mariano Pavone. Después vinieron los golpes, como la final del Apertura 2018 de Pedro Caixinha, perdida 2-0 en la vuelta con dos goles de Edson Álvarez para el América, o la semifinal del Guardianes 2020, un 4-0 en la ida que los Pumas remontaron con otro 4-0 para avanzar por posición en la tabla. Con Juan Reynoso, que llegó en lugar del uruguayo Robert Dante Siboldi, la espera terminó en el Guardianes 2021: 1-0 en Torreón con gol de Luis Romo al minuto 71 y 1-1 en el Azteca ante Santos Laguna, la novena liga del club. Luego, la final del Clausura 2024 de Martín Anselmi, decidida por el penal de Henry Martín para el América al minuto 78, y el 5-0 al Vancouver Whitecaps en la final de la Copa de Campeones de la CONCACAF 2025, en el Estadio Olímpico Universitario, con doblete de Ángel Sepúlveda. Cada respuesta trae su explicación, así que fallar también enseña algo."
    ],
    "faq": [
      {
        "q": "¿El quiz del Cruz Azul es gratis?",
        "a": "Sí. Se juega aquí mismo en el navegador, sin registro y sin descargar nada. Todas las preguntas de esta página son gratuitas, y el quiz completo tiene muchas más."
      },
      {
        "q": "¿Qué temas cubre?",
        "a": "La fundación en Jasso en 1927 y la cooperativa cementera, Guillermo Álvarez Macías, La Máquina de Raúl Cárdenas y los títulos de Ignacio Trelles, el 4-1 al América considerado el arranque del Clásico Joven, el Azteca y el Estadio Azul, los goles de Carlos Hermosillo, el Invierno 1997, la final de Copa Libertadores 2001 ante Boca Juniors, las finales perdidas del Clausura 2013, el Apertura 2018 y el Clausura 2024, el Guardianes 2021 y los títulos de la CONCACAF de 1997, 2014 y 2025. También los fichajes y las salidas: César «Chelito» Delgado al Lyon, Santiago Giménez al Feyenoord, Martín Anselmi al Porto y Giorgos Giakoumakis desde Atlanta United."
      },
      {
        "q": "¿De dónde salen las preguntas?",
        "a": "Se contrastan con fuentes y se verifican una por una. Cada dato pasa por dos revisiones independientes antes de publicarse, y cuando algo no se puede verificar, la pregunta no sale."
      },
      {
        "q": "¿Qué tan difícil es?",
        "a": "Va de fácil a realmente difícil. Las primeras preguntas son para cualquier aficionado del Cruz Azul que recuerde el Guardianes 2021 o la final de Libertadores; las más duras piden datos como el estadio de Jasso o de qué club llegó Miguel Marín. Cada respuesta viene con su explicación, así que aunque falles, sales sabiendo más del Cruz Azul."
      }
    ],
    "taster": [
      {
        "id": "q_f53efb",
        "q": "En 2001, el Cruz Azul se convirtió en el primer club mexicano en llegar a una final de Copa Libertadores. ¿Ante qué club la perdió en penales?",
        "o": [
          "River Plate",
          "Boca Juniors",
          "Palmeiras",
          "São Caetano"
        ],
        "a": 1,
        "hint": "Boca Juniors ganó 1-0 en el Azteca, el Cruz Azul ganó 1-0 en La Bombonera y Boca se llevó la tanda de penales 3-1.",
        "en": "Boca Juniors"
      },
      {
        "id": "q_58896c",
        "q": "¿Qué portero, apodado «El Conejo», jugó en el Cruz Azul de 1993 a 2008 y defendió la portería en la final de la Copa Libertadores 2001?",
        "o": [
          "Jorge Campos",
          "Óscar Pérez",
          "Oswaldo Sánchez",
          "Adolfo Ríos"
        ],
        "a": 1,
        "hint": "Óscar «Conejo» Pérez se formó en el Cruz Azul, ganó el Invierno 1997 con el club y después jugó dos Mundiales con México.",
        "en": "Óscar Pérez"
      },
      {
        "id": "q_0fe072",
        "q": "El Cruz Azul terminó con su larga espera por un título de liga en la final del Guardianes 2021. ¿A qué club venció 2-1 en el marcador global?",
        "o": [
          "Santos Laguna",
          "Puebla",
          "León",
          "Pumas UNAM"
        ],
        "a": 0,
        "hint": "El Cruz Azul ganó 1-0 en Torreón y empató 1-1 en el Estadio Azteca ante Santos Laguna.",
        "en": "Santos Laguna"
      },
      {
        "id": "q_223724",
        "q": "En la final del Clausura 2013, el Cruz Azul ganaba 2-0 en el global al entrar a los últimos minutos del partido de vuelta. El rival anotó dos goles, el segundo de su portero en tiempo de compensación, y ganó en penales. ¿Qué club fue?",
        "o": [
          "Toluca",
          "Monterrey",
          "Tigres UANL",
          "América"
        ],
        "a": 3,
        "hint": "Aquivaldo Mosquera, del América, anotó de cabeza en los minutos finales, y luego el portero Moisés Muñoz marcó de cabeza en tiempo de compensación. El América ganó la tanda de penales 4-2.",
        "en": "América"
      },
      {
        "id": "q_0cc32f",
        "q": "En las semifinales del Guardianes 2020, el Cruz Azul ganó la ida 4-0, luego perdió la vuelta 4-0 y quedó eliminado por posición en la tabla. ¿Qué club lo eliminó?",
        "o": [
          "León",
          "Pumas UNAM",
          "América",
          "Tigres UANL"
        ],
        "a": 1,
        "hint": "Pumas remontó con dos goles de Juan Ignacio Dinenno más los de Carlos González y Juan Pablo Vigón, y después perdió la final ante el León.",
        "en": "Pumas UNAM"
      },
      {
        "id": "q_1d4536",
        "q": "El Cruz Azul ganó 5-0 la final de la Copa de Campeones de la CONCACAF 2025 en el Estadio Olímpico Universitario. ¿A qué club venció?",
        "o": [
          "LAFC",
          "Vancouver Whitecaps",
          "Inter Miami",
          "Tigres UANL"
        ],
        "a": 1,
        "hint": "El Cruz Azul se fue al medio tiempo ganándole 4-0 al Vancouver, y Ángel Sepúlveda anotó dos goles en la final del 1 de junio de 2025.",
        "en": "Vancouver Whitecaps"
      },
      {
        "id": "q_c623d0",
        "q": "Christian «Chaco» Giménez, padre de Santiago Giménez, también jugó en el Cruz Azul. ¿A qué club holandés se fue Santiago desde el Cruz Azul en 2022?",
        "o": [
          "Feyenoord",
          "Ajax",
          "AZ Alkmaar",
          "PSV Eindhoven"
        ],
        "a": 0,
        "hint": "El Feyenoord cerró un acuerdo con el Cruz Azul en julio de 2022, y Giménez llegó a Róterdam a finales de ese mes.",
        "en": "Feyenoord"
      },
      {
        "id": "q_bfbf1f",
        "q": "¿En qué estado de México está Jasso, donde trabajadores de una cooperativa cementera fundaron el Cruz Azul en 1927?",
        "o": [
          "Puebla",
          "Tlaxcala",
          "Querétaro",
          "Hidalgo"
        ],
        "a": 3,
        "hint": "El club nació el 22 de mayo de 1927 en Jasso, Hidalgo, el pueblo que hoy se llama Ciudad Cooperativa Cruz Azul.",
        "en": "Hidalgo"
      },
      {
        "id": "q_2a6884",
        "q": "¿Qué técnico llevó al Cruz Azul a su primer título de liga, en 1968-69?",
        "o": [
          "Ignacio Trelles",
          "Javier de la Torre",
          "Raúl Cárdenas",
          "José Antonio Roca"
        ],
        "a": 2,
        "hint": "Raúl Cárdenas ganó el título de 1968-69 y después armó al equipo de «La Máquina» de los años setenta.",
        "en": "Raúl Cárdenas"
      },
      {
        "id": "q_b96078",
        "q": "¿Qué técnico llevó al Cruz Azul a ganar dos títulos de liga consecutivos para cerrar los años setenta?",
        "o": [
          "Raúl Cárdenas",
          "Ignacio Trelles",
          "Carlos Miloc",
          "José Antonio Roca"
        ],
        "a": 1,
        "hint": "Ignacio «Nacho» Trelles consiguió los dos últimos títulos de la década dorada del Cruz Azul; Raúl Cárdenas había ganado cinco entre 1968-69 y 1973-74.",
        "en": "Ignacio Trelles"
      }
    ],
    "sample": [
      {
        "id": "q_c90378",
        "q": "¿De qué país fue seleccionado el defensa Alberto Quintano, pilar del Cruz Azul que ganó tres títulos seguidos de 1971-72 a 1973-74?",
        "o": [
          "Chile",
          "Uruguay",
          "Paraguay",
          "Perú"
        ],
        "a": 0,
        "hint": "Alberto «El Mariscal» Quintano fue un defensa central chileno que jugó en el Cruz Azul de 1971 a 1977.",
        "en": "Chile"
      },
      {
        "id": "q_c766f1",
        "q": "El Cruz Azul ganó 4-1 la final de liga 1971-72, disputada a partido único. ¿Quién fue su rival?",
        "o": [
          "Toluca",
          "Guadalajara",
          "Pumas UNAM",
          "América"
        ],
        "a": 3,
        "hint": "El Cruz Azul goleó 4-1 al América el 9 de julio de 1972, en una final que muchos consideran el inicio de la rivalidad del Clásico Joven.",
        "en": "América"
      },
      {
        "id": "q_f1125d",
        "q": "¿Justo al lado de qué famoso recinto de la Ciudad de México está el Estadio Azul, casa del Cruz Azul de 1996 a 2018?",
        "o": [
          "Plaza de toros México",
          "Estadio Azteca",
          "Palacio de los Deportes",
          "Arena México"
        ],
        "a": 0,
        "hint": "El Estadio Azul, en la Ciudad de los Deportes, está al lado de la Plaza México, la plaza de toros más grande del mundo.",
        "en": "Plaza México bullring"
      },
      {
        "id": "q_0ce14a",
        "q": "El Cruz Azul ganó el título del Invierno 1997 con un penal de gol de oro en tiempos extra. ¿Quién fue su rival en esa final?",
        "o": [
          "León",
          "Necaxa",
          "Toros Neza",
          "Atlante"
        ],
        "a": 0,
        "hint": "El Cruz Azul venció al León el 7 de diciembre de 1997; un ensangrentado Carlos Hermosillo anotó el penal de gol de oro en el Nou Camp de León.",
        "en": "León"
      },
      {
        "id": "q_59ce63",
        "q": "¿Qué técnico llevó al Cruz Azul a ganar tanto el título del Invierno 1997 como la Liga de Campeones de la CONCACAF 2014?",
        "o": [
          "Enrique Meza",
          "José Luis Trejo",
          "Luis Fernando Tena",
          "Víctor Manuel Vucetich"
        ],
        "a": 2,
        "hint": "Luis Fernando Tena ganó la final del Invierno 1997 ante el León y la Liga de Campeones de la CONCACAF 2014 ante el Toluca.",
        "en": "Luis Fernando Tena"
      },
      {
        "id": "q_f3f3cf",
        "q": "El Cruz Azul remontó un 2-0 en contra para ganar 5-3 la final de la Copa de Campeones de la CONCACAF 1997 en Washington, D.C. ¿A quién venció?",
        "o": [
          "D.C. United",
          "LA Galaxy",
          "Alajuelense",
          "Saprissa"
        ],
        "a": 1,
        "hint": "El 24 de agosto de 1997, en el RFK Stadium, el Cruz Azul venció 5-3 al LA Galaxy, con dos goles de Carlos Hermosillo.",
        "en": "LA Galaxy"
      },
      {
        "id": "q_6e550f",
        "q": "¿Qué delantero del Cruz Azul fue campeón de goleo de la liga mexicana en tres temporadas consecutivas, de 1993-94 a 1995-96?",
        "o": [
          "Cuauhtémoc Blanco",
          "Jared Borgetti",
          "Luis Hernández",
          "Carlos Hermosillo"
        ],
        "a": 3,
        "hint": "Carlos Hermosillo ganó tres títulos de goleo seguidos con el Cruz Azul a mediados de los noventa, antes de su gol del triunfo en el Invierno 1997.",
        "en": "Carlos Hermosillo"
      },
      {
        "id": "q_d9ab9c",
        "q": "¿A quién venció el Cruz Azul en la final de la Liga de Campeones de la CONCACAF 2014, que ganó por goles de visitante tras empates 0-0 y 1-1?",
        "o": [
          "Monterrey",
          "Pachuca",
          "Toluca",
          "Tijuana"
        ],
        "a": 2,
        "hint": "El Cruz Azul empató 0-0 con el Toluca en el Estadio Azul y luego 1-1 en el Nemesio Díez, donde anotó Mariano Pavone.",
        "en": "Toluca"
      },
      {
        "id": "q_c82885",
        "q": "¿Quién anotó el único gol de la final de ida del Guardianes 2021, que le dio al Cruz Azul un triunfo 1-0 en Torreón?",
        "o": [
          "Julio César Domínguez",
          "Jonathan Rodríguez",
          "Roberto Alvarado",
          "Luis Romo"
        ],
        "a": 3,
        "hint": "Luis Romo anotó al minuto 71 en Torreón. Jonathan Rodríguez hizo el gol del Cruz Azul en el 1-1 de la vuelta.",
        "en": "Luis Romo"
      },
      {
        "id": "q_be15fa",
        "q": "¿A qué país representó a nivel internacional Juan Reynoso, campeón con el Cruz Azul del Invierno 1997 como jugador y del Guardianes 2021 como técnico?",
        "o": [
          "Uruguay",
          "Argentina",
          "Perú",
          "Chile"
        ],
        "a": 2,
        "hint": "Reynoso es peruano. Relevó al técnico uruguayo Robert Dante Siboldi antes del Guardianes 2021.",
        "en": "Peru"
      },
      {
        "id": "q_db8652",
        "q": "¿Quién anotó el penal al minuto 78 que decidió la final de vuelta del Clausura 2024 y les dio a los rivales del Cruz Azul un triunfo 1-0 y la victoria 2-1 en el global?",
        "o": [
          "Henry Martín",
          "Diego Valdés",
          "Julián Quiñones",
          "Alejandro Zendejas"
        ],
        "a": 0,
        "hint": "Henry Martín, del América, anotó desde el punto penal después de que Carlos Rotondi le cometiera falta a Israel Reyes.",
        "en": "Henry Martín"
      },
      {
        "id": "q_a25904",
        "q": "¿A qué estadio se mudó el Cruz Azul para jugar como local cuando dejó el Estadio Azul en 2018?",
        "o": [
          "Estadio Azteca",
          "Estadio Nemesio Díez",
          "Estadio Hidalgo",
          "Estadio Olímpico Universitario"
        ],
        "a": 0,
        "hint": "El Cruz Azul volvió al Estadio Azteca, su casa de 1971 a 1996, y ahí ganó su noveno título de liga en 2021.",
        "en": "Estadio Azteca"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del Cruz Azul?",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del Cruz Azul",
      "playSub": "Toca una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.",
      "bandH": "¿Crees que sabes del Cruz Azul? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del Cruz Azul. La original, en inglés, está aquí:",
      "alsoLink": "Cruz Azul quiz (English)",
      "tasterPh": "Preguntas rápidas para medir tu Ball IQ del Cruz Azul.",
      "faqH": "Quiz del Cruz Azul — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz del Cruz Azul",
      "statsLine": "Gratis · Preguntas del Cruz Azul con respuestas explicadas · sin registro"
    }
  },

  // ── MEXICO WAVE 2, 2026-10-04 ────────────────────────────────────────────
  // Pumas UNAM, Monterrey, Tigres UANL, in the same Mexican register as the first
  // wave and assembled by build-es-entries-latam.mjs. Every entry carries the
  // English question's id and its `en` answer, so this layer asserts no new facts.
  {
    "club": "Pumas UNAM",
    "slug": "pumas-unam",
    i18n: ES_MX,
    "lang": "es",
    "name": "Pumas UNAM",
    "h1": "Quiz de Pumas",
    "title": "Quiz de Pumas con respuestas — Auriazules | Ball IQ",
    "description": "Quiz gratis de Pumas con respuestas explicadas: Hugo Sánchez dentista, el tiro libre del Tuca al América, el bicampeonato de 2004 y Campos de delantero.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas de Pumas con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "El Club Universidad se fundó el 2 de agosto de 1954 para representar a la Universidad Nacional Autónoma de México, y en septiembre de ese año jugó su primer partido profesional, de visita en Monterrey, en la Segunda División. El ascenso llegó con el título de segunda en la 1961-62, y la primera temporada en Primera División, la 1962-63, casi termina en descenso inmediato: Renato Cesarini tomó a un equipo en último lugar, lo salvó y después armó el sistema integral de fuerzas básicas que se conoció como la cantera. El nombre Pumas viene de Roberto «Tapatío» Méndez, técnico de la universidad de 1946 a 1964, que en sus charlas comparaba a sus jugadores con el felino; el azul y oro fue un homenaje a Notre Dame. La casa es el Estadio Olímpico Universitario, en Ciudad Universitaria, estadio principal de los Juegos Olímpicos de 1968, donde Bob Beamon dio su salto de longitud, con el mural de Diego Rivera en sus taludes exteriores, inconcluso a su muerte. Y en cada partido de local se escucha el grito de «¡Goya!», que la tradición remonta a los estudiantes de la Preparatoria de los años cuarenta que lo gritaban al irse de pinta al cercano Cine Goya.",
      "La rivalidad con el América se afiló pronto. Enrique Borja, ídolo de Pumas, fue vendido al otro lado de la ciudad para la 1969-70 después de decir públicamente que no quería irse; amenazó con dejar de jugar, lo convencieron y terminó siendo ídolo del América. Bora Milutinović llegó en 1972 como mediocampista, jugó 93 partidos de liga hasta 1976 y dirigió al club desde 1977. Hugo Sánchez surgió en esos mismos años, terminó en la UNAM la carrera de odontología mientras jugaba en el primer equipo y festejaba sus goles con maromas en honor a su hermana Herlinda, gimnasta en los Juegos Olímpicos de Montreal 1976. Su último partido con el club fue la final de la 1980-81 ante el campeón vigente, el Cruz Azul: 1-0 en contra de visita, 4-1 en Ciudad Universitaria, 4-2 en el global, y después se fue al Atlético de Madrid. Ese mismo año, la Copa Interamericana ante Nacional de Uruguay se fue a un tercer partido después de que cada uno ganara 3-1 en casa, y Pumas se llevó el desempate 2-1 en el Memorial Coliseum de Los Ángeles en mayo de 1981.",
      "Miguel Mejía Barón, producto de la primera cantera, dirigió al siguiente gran equipo de 1988 a 1991. Pumas pasó invicto la Copa de Campeones de la CONCACAF 1989 y ganó la final 3-1 en casa ante el Pinar del Río de Cuba, 4-2 en el global. Jorge Campos debutó en el primer equipo en 1988 con Adolfo Ríos por delante en la portería, así que pidió jugar de delantero y metió 14 goles de liga en su primera temporada completa; desde la 1990-91 ganó cinco Guantes de Oro seguidos como portero, todos con Pumas. Claudio Suárez, «El Emperador», que después jugó 177 partidos con México, estuvo en el club de 1988 hasta que se fue a Guadalajara en 1996. Luis García metió 26 goles de liga en la 1990-91 y los dos de México en el 2-1 a la República de Irlanda en el Mundial de 1994. Esa temporada terminó con la final que todo aficionado de Pumas conoce: el América ganó la ida 3-2, con goles de visitante de García y David Patiño, y el tiro libre de Ricardo «Tuca» Ferretti ganó la vuelta 1-0 en Ciudad Universitaria. Pumas fue campeón por gol de visitante, y fue el último partido de Ferretti como jugador.",
      "La espera por el siguiente título duró hasta 2004, cuando Hugo Sánchez volvió como técnico y ganó el Clausura y el Apertura, primer bicampeón de la era de torneos cortos, además del Campeón de Campeones. Bruno Marioni, a préstamo del Tenerife, metió 16 goles en el Clausura, y la final del Apertura ante Monterrey arrancó con un 2-1 en casa. El defensa Joaquín Beltrán, titular desde 1996, ganó ambos antes de irse al Necaxa en 2006. En 2005, su primera Copa Sudamericana, Pumas le ganó 3-0 al Corinthians en la vuelta de cuartos de final y 4-0 al Vélez Sarsfield en la semifinal, y luego perdió la final en penales ante Boca Juniors. El sexto título llegó en el Clausura 2009 con Ferretti, cuando Pablo Barrera se quitó dos barridas y anotó al minuto 107 ante el Pachuca para el 3-2 global. El séptimo vino en el Clausura 2011, con Guillermo Vázquez, ascendido de auxiliar, ganándole 2-1 en casa al Morelia tras el 1-1 de la ida, con gol de Javier Cortés, surgido de la cantera. En el Guard1anes 2020, Andrés Lillini pasó de interino de emergencia, nombrado tras la renuncia de Míchel días antes del torneo, a una final que se perdió ante el León. Cada respuesta trae su explicación."
    ],
    "faq": [
      {
        "q": "¿Por qué a Pumas UNAM les dicen los Pumas?",
        "a": "El apodo viene de Roberto «Tapatío» Méndez, técnico en la universidad de 1946 a 1964, que en sus charlas motivacionales comparaba a sus jugadores con pumas. Se quedó, y todos los equipos de la universidad se conocen como Pumas. Los colores azul y oro se eligieron como homenaje a la Universidad de Notre Dame, de ahí el otro apodo: los Auriazules."
      },
      {
        "q": "¿Cuántos títulos de liga ha ganado Pumas UNAM?",
        "a": "Siete, al cierre de la temporada 2025-26: 1976-77, 1980-81, 1990-91, Clausura 2004, Apertura 2004, Clausura 2009 y Clausura 2011. El par de 2004 con Hugo Sánchez hizo de Pumas el primer bicampeón de la era de torneos cortos. En lo internacional ganó tres veces la Copa de Campeones de la CONCACAF, en 1980, 1982 y 1989, y la Copa Interamericana en 1981."
      },
      {
        "q": "¿Dónde juega Pumas UNAM de local?",
        "a": "En el Estadio Olímpico Universitario, en el campus de Ciudad Universitaria, en la Ciudad de México. Fue el estadio principal de los Juegos Olímpicos de 1968, con las ceremonias de inauguración y clausura y el atletismo, incluido el salto de longitud de Bob Beamon. En sus taludes exteriores está el mural de Diego Rivera «La universidad, la familia y el deporte en México», que quedó inconcluso a su muerte."
      },
      {
        "q": "¿Cuáles son los máximos rivales de Pumas UNAM?",
        "a": "El América, en el Clásico Capitalino. La rivalidad se encendió cuando el América compró al ídolo de Pumas Enrique Borja para la 1969-70 en contra de lo que él había dicho públicamente, y el título más celebrado de Pumas llegó ante ellos en la final de la 1990-91, ganada por gol de visitante después de que el tiro libre de Ricardo «Tuca» Ferretti decidiera la vuelta 1-0. También hay rivalidad de ciudad con el Cruz Azul, al que Pumas venció en la final de la 1980-81."
      }
    ],
    "taster": [
      {
        "id": "q_1f5cff",
        "q": "¿De qué Juegos Olímpicos de verano fue estadio principal el Estadio Olímpico Universitario, la casa de Pumas?",
        "o": [
          "1964",
          "1968",
          "1972",
          "1976"
        ],
        "a": 1,
        "hint": "El estadio de Ciudad Universitaria recibió las ceremonias de inauguración y clausura y el atletismo de los Juegos de México 1968, incluido el salto de longitud de Bob Beamon.",
        "en": "1968"
      },
      {
        "id": "q_724f63",
        "q": "¿Qué técnico llevó a Pumas al bicampeonato en el Clausura 2004 y el Apertura 2004?",
        "o": [
          "Ricardo Ferretti",
          "Miguel España",
          "Hugo Sánchez",
          "Guillermo Vázquez"
        ],
        "a": 2,
        "hint": "Los Pumas de Hugo Sánchez fueron los primeros bicampeones de la era de torneos cortos y también ganaron el Campeón de Campeones 2004.",
        "en": "Hugo Sánchez"
      },
      {
        "id": "q_416121",
        "q": "¿Con qué apodo se conocía a Claudio Suárez, defensa de Pumas que jugó casi 180 partidos con México?",
        "o": [
          "El Káiser",
          "El General",
          "El Mariscal",
          "El Emperador"
        ],
        "a": 3,
        "hint": "«El Emperador» ganó el título de la 1990-91 con Pumas y estuvo en el club de 1988 a 1996.",
        "en": "El Emperador"
      },
      {
        "id": "q_150010",
        "q": "¿Ante qué selección metió Manuel Negrete, mediocampista de Pumas, su famoso gol de chilena en el Mundial de 1986?",
        "o": [
          "Bulgaria",
          "Paraguay",
          "Bélgica",
          "Irak"
        ],
        "a": 0,
        "hint": "Negrete la empalmó de volea tras una pared con Javier Aguirre en el 2-0 a Bulgaria en octavos de final. Los aficionados lo eligieron como el mejor gol de la historia de los Mundiales en una votación de la FIFA en 2018.",
        "en": "Bulgaria"
      },
      {
        "id": "q_ea671a",
        "q": "¿De dónde toma su nombre, según la tradición, el grito de «Goya» que se escucha en cada partido de Pumas en casa?",
        "o": [
          "Un cuadro en la oficina del rector",
          "El apodo de un portero de los años cincuenta",
          "Una calle junto a Ciudad Universitaria",
          "Un cine cerca de la antigua Preparatoria"
        ],
        "a": 3,
        "hint": "En los años cuarenta, los estudiantes de la Escuela Nacional Preparatoria, en el centro de la Ciudad de México, gritaban «¡Goya!» cuando se iban de pinta al cercano Cine Goya. El grito se volvió la porra de la universidad.",
        "en": "A cinema near the old Preparatoria"
      },
      {
        "id": "q_1e98e5",
        "q": "¿De qué familiar aprendió Hugo Sánchez la maroma con la que festejaba sus goles?",
        "o": [
          "Su hermano, acróbata de circo",
          "Su padre, entrenador de clavados",
          "Su hermana, gimnasta olímpica",
          "Su madre, maestra de ballet"
        ],
        "a": 2,
        "hint": "Su hermana, gimnasta mexicana inscrita en los Juegos Olímpicos de Montreal 1976, le enseñó la maroma con la que después festejó sus goles.",
        "en": "His sister, an Olympic gymnast"
      },
      {
        "id": "q_9b0382",
        "q": "¿Qué carrera terminó Hugo Sánchez en la UNAM mientras jugaba en Pumas?",
        "o": [
          "Odontología",
          "Arquitectura",
          "Medicina",
          "Derecho"
        ],
        "a": 0,
        "hint": "Sánchez obtuvo el título de cirujano dentista en la UNAM mientras estaba en el primer equipo, aunque nunca ejerció como dentista.",
        "en": "Dentistry"
      },
      {
        "id": "q_31be55",
        "q": "¿A qué club llegó Hugo Sánchez cuando dejó Pumas para irse a España en 1981?",
        "o": [
          "Atlético de Madrid",
          "Real Madrid",
          "Rayo Vallecano",
          "Sevilla"
        ],
        "a": 0,
        "hint": "Llegó al Atlético de Madrid después del título de la 1980-81 y ahí ganó su primer Pichichi, antes de cruzar la ciudad hacia el Real Madrid en 1985.",
        "en": "Atlético Madrid"
      },
      {
        "id": "q_3d7d7f",
        "q": "Pumas completó su bicampeonato de 2004 en la final del Apertura 2004. ¿A qué club venció?",
        "o": [
          "Guadalajara",
          "Pachuca",
          "Monterrey",
          "Tigres UANL"
        ],
        "a": 2,
        "hint": "Pumas ganó la ida 2-1 en Ciudad Universitaria y terminó venciendo al Monterrey para su quinto título de liga.",
        "en": "Monterrey"
      },
      {
        "id": "q_10853d",
        "q": "¿Qué delantero argentino llegó a Pumas a préstamo a principios de 2004 y terminó como campeón de goleo del Clausura 2004, con 16 goles, en el torneo que ganaron?",
        "o": [
          "Christian Giménez",
          "Guillermo Franco",
          "Bruno Marioni",
          "Emanuel Villa"
        ],
        "a": 2,
        "hint": "Bruno Marioni llegó del Tenerife. Pumas después compró su carta, y también fue campeón de goleo de la Copa Sudamericana 2005.",
        "en": "Bruno Marioni"
      }
    ],
    "sample": [
      {
        "id": "q_2ffad9",
        "q": "¿Cómo había llegado Bora Milutinović a Pumas en 1972, antes de ser su técnico en 1977?",
        "o": [
          "Como auxiliar de Ángel Zubieta",
          "Como director de fuerzas básicas",
          "Como visor de jugadores extranjeros",
          "Como mediocampista del primer equipo"
        ],
        "a": 3,
        "hint": "Bora jugó 93 partidos de liga en el mediocampo con la UNAM entre 1972 y 1976, luego la dirigió desde 1977 y después llevó a México a los cuartos de final del Mundial de 1986.",
        "en": "As a first-team midfielder"
      },
      {
        "id": "q_185121",
        "q": "Los Pumas de Bora Milutinović ganaron el título de liga de la 1980-81 en la final. ¿A qué campeón vigente vencieron?",
        "o": [
          "Tigres UANL",
          "América",
          "Tecos UAG",
          "Cruz Azul"
        ],
        "a": 3,
        "hint": "Pumas perdió la ida 1-0 y ganó la vuelta 4-1 en Ciudad Universitaria (4-2 en el global). Fue el último partido de Hugo Sánchez con el club antes de irse a España.",
        "en": "Cruz Azul"
      },
      {
        "id": "q_9692da",
        "q": "Claudio Suárez dejó Pumas en 1996. ¿A qué club se fue, con el que ganó el título del Verano 1997?",
        "o": [
          "Tigres UANL",
          "Guadalajara",
          "Toluca",
          "América"
        ],
        "a": 1,
        "hint": "Suárez llegó a Guadalajara para la temporada 1996-97 (Invierno 1996) y ganó la liga con ellos en el Verano 1997. Después pasó a Tigres.",
        "en": "Guadalajara"
      },
      {
        "id": "q_247757",
        "q": "Luis García, goleador de Pumas en la temporada del título 1990-91, metió los dos goles de México en una victoria del Mundial de 1994. ¿Ante qué selección?",
        "o": [
          "Italia",
          "Noruega",
          "República de Irlanda",
          "Bulgaria"
        ],
        "a": 2,
        "hint": "México le ganó 2-1 a la República de Irlanda en Orlando, con los dos goles de García. En la 1990-91 había metido 26 goles de liga.",
        "en": "Republic of Ireland"
      },
      {
        "id": "q_6b957c",
        "q": "Pumas le ganó al América por gol de visitante en la final de la 1990-91. ¿De quién fue el tiro libre que ganó la vuelta en Ciudad Universitaria?",
        "o": [
          "Luis García",
          "Jorge Campos",
          "David Patiño",
          "Ricardo Ferretti"
        ],
        "a": 3,
        "hint": "El América ganó la ida 3-2. El tiro libre de Ricardo «Tuca» Ferretti ganó la vuelta 1-0, y fue su último partido como jugador.",
        "en": "Ricardo Ferretti"
      },
      {
        "id": "q_caeea6",
        "q": "Guillermo Vázquez, ascendido de auxiliar en 2010, llevó a Pumas al título del Clausura 2011. ¿A qué club le ganó la final?",
        "o": [
          "Monterrey",
          "Morelia",
          "Guadalajara",
          "Santos Laguna"
        ],
        "a": 1,
        "hint": "Tras el 1-1 de la ida, Pumas ganó 2-1 en casa, con gol de Javier Cortés, surgido de la cantera, para su séptimo título de liga.",
        "en": "Morelia"
      },
      {
        "id": "q_300c81",
        "q": "¿Quién llevó a Pumas a la final del Guard1anes 2020 después de que Míchel renunciara días antes de que empezara el torneo?",
        "o": [
          "David Patiño",
          "Bruno Marioni",
          "Andrés Lillini",
          "Antonio Mohamed"
        ],
        "a": 2,
        "hint": "Andrés Lillini fue nombrado técnico interino, lo confirmaron tras un buen arranque y llevó a Pumas a la final, que perdió ante el León.",
        "en": "Andrés Lillini"
      },
      {
        "id": "q_d6ff73",
        "q": "¿Qué ídolo de Pumas encendió el Clásico Capitalino con su traspaso al América para la temporada 1969-70, después de decir públicamente que no quería irse?",
        "o": [
          "Enrique Borja",
          "Luis Regueiro",
          "Miguel Mejía Barón",
          "Aarón Padilla"
        ],
        "a": 0,
        "hint": "Enrique Borja se resistió a la venta, pero firmó con el América en julio de 1969 y se volvió uno de los ídolos del club.",
        "en": "Enrique Borja"
      },
      {
        "id": "q_844792",
        "q": "¿Qué técnico llevó a Pumas a la Copa de Campeones de la CONCACAF 1989 y al título de liga de la 1990-91?",
        "o": [
          "Bora Milutinović",
          "Miguel Mejía Barón",
          "Mario Velarde",
          "Héctor Sanabria"
        ],
        "a": 1,
        "hint": "Miguel Mejía Barón, producto de la primera cantera del club, dirigió a Pumas de 1988 a 1991 y después fue técnico de México.",
        "en": "Miguel Mejía Barón"
      },
      {
        "id": "q_9736d3",
        "q": "En los taludes del Estadio Olímpico Universitario está el mural inconcluso «La universidad, la familia y el deporte en México». ¿Qué artista lo encabezó?",
        "o": [
          "David Alfaro Siqueiros",
          "Diego Rivera",
          "José Clemente Orozco",
          "Rufino Tamayo"
        ],
        "a": 1,
        "hint": "Diego Rivera encabezó la obra en los taludes exteriores del estadio, y quedó inconclusa cuando murió.",
        "en": "Diego Rivera"
      },
      {
        "id": "q_70c8a2",
        "q": "¿Qué técnico, que llegó durante la primera temporada de Pumas en Primera División (1962-63) para salvarlo del descenso, es considerado el impulsor de la famosa cantera del club?",
        "o": [
          "Árpád Fekete",
          "Renato Cesarini",
          "Walter Ormeño",
          "Ángel Zubieta"
        ],
        "a": 1,
        "hint": "Renato Cesarini tomó a un equipo en último lugar y lo mantuvo en Primera. Después armó el sistema integral de fuerzas básicas que se conoció como la cantera.",
        "en": "Renato Cesarini"
      },
      {
        "id": "q_1947a3",
        "q": "En su primera Copa Sudamericana, en 2005, Pumas consiguió un 4-0 en semifinales. ¿Ante qué equipo argentino?",
        "o": [
          "Vélez Sarsfield",
          "Estudiantes",
          "River Plate",
          "Independiente"
        ],
        "a": 0,
        "hint": "Después de un 3-0 al Corinthians en cuartos de final, Pumas le ganó 4-0 al Vélez Sarsfield en semifinales. Luego perdió la final en penales ante Boca Juniors.",
        "en": "Vélez Sarsfield"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes de Pumas?",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz de Pumas",
      "playSub": "Toca una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.",
      "bandH": "¿Crees que sabes de Pumas? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz de Pumas. La original, en inglés, está aquí:",
      "alsoLink": "Pumas UNAM quiz (English)",
      "tasterPh": "Preguntas rápidas para medir tu Ball IQ de Pumas.",
      "faqH": "Quiz de Pumas — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz de Pumas",
      "statsLine": "Gratis · Preguntas de Pumas con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "Monterrey",
    "slug": "monterrey",
    i18n: ES_MX,
    "lang": "es",
    "name": "Monterrey",
    "h1": "Quiz del Monterrey",
    "title": "Quiz del Monterrey con respuestas — Rayados | Ball IQ",
    "description": "Quiz gratis del Monterrey con respuestas explicadas: el incendio del autobús de 1945, la despedida del Abuelo, el Clásico del Descenso y el triplete.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas del Monterrey con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "El Club de Futbol Monterrey se fundó el 28 de junio de 1945 por un grupo de empresarios locales, y su primera temporada casi acaba con él. En septiembre de 1945 el autobús del equipo se incendió en San Juan de los Lagos, camino a un partido; varios jugadores resultaron gravemente heridos y el costarricense Enrique Lizano murió después. El Monterrey terminó último y se retiró de la liga en 1946. Volvió en la Segunda División en 1952 y logró el ascenso definitivo en 1960. La camiseta blanca con franjas verticales azul marino que le dio al club el nombre de Rayados llegó todavía después: se adoptó en 1965, tomada del Tampico Madero. Veintiún años más tarde, el Tampico Madero fue el rival cuando las franjas por fin ganaron un título de liga. En el torneo México 86, el equipo de Francisco Avilán eliminó al Atlante y al Guadalajara y luego le ganó la final al Tampico Madero 3-2 en el global, con el gol del triunfo en tiempo extra de Francisco Javier Cruz, «El Abuelo».",
      "Su casa durante la mayor parte de ese tiempo fue el Estadio Tecnológico, usado de 1950 a 2015 salvo una etapa de 1973 a 1980 en el Estadio Universitario. Fue en el Universitario, para entonces el estadio de los Tigres, donde el clásico de la ciudad vivió su tarde más cruel. El 24 de marzo de 1996, en lo que se conoció como el Clásico del Descenso, el Monterrey ganó 2-1 y mandó a los Tigres a la segunda división por primera vez en su historia. Tres años después, el que estaba al borde era el Monterrey. El 9 de mayo de 1999 necesitaba un empate en casa ante el Puebla para salvarse, y lo consiguió, 1-1, con Cruz poniendo el pase del gol de Sergio Pérez el día de su retiro. En junio de 1999 el club pasó a manos de FEMSA, el grupo regiomontano de bebidas y comercio. El equipo de Daniel Passarella terminó con 17 años de espera por un título de liga en el Clausura 2003: le ganó 5-3 en el global a los Tigres en semifinales, el primer cruce de Liguilla entre los rivales, y 3-1 al Morelia en la final.",
      "Después llegó Víctor Manuel Vucetich, el técnico al que la prensa y la afición mexicanas llaman «El Rey Midas» porque todo lo que toca parece convertirse en oro. Su primer título fue el Apertura 2009, ganado 6-4 en el global ante el Cruz Azul después de que el Monterrey remontara un 3-1 en contra para ganar la ida 4-3 en el Tecnológico. Humberto Suazo, fichado del Colo-Colo en 2007 por una cifra reportada de 5 millones de dólares tras tres títulos chilenos seguidos, estuvo en el centro de todo. Anotó dos goles en el 3-0 de la vuelta ante Santos Laguna que le dio la vuelta a una derrota de 3-2 para ganar la final del Apertura 2010, y su gol en Utah venció 1-0 al Real Salt Lake para la primera Liga de Campeones de la CONCACAF del club, en 2010-11. Un año después el Monterrey remontó un 2-0 en contra para ganarle 4-2 al Santos Laguna en la vuelta, con doblete de Aldo de Nigris, para el tercer título continental seguido. El Mundial de Clubes trajo una derrota en penales ante el Kashiwa Reysol en 2011 y un 3-1 ante el Chelsea en Yokohama en 2012, seguido de un 2-0 al Al Ahly por el tercer lugar.",
      "En 2015 el club se mudó al Estadio BBVA, «El Gigante de Acero», construido por FEMSA por unos 200 millones de dólares en Guadalupe, con el Cerro de la Silla a la vista. Su primera final se perdió: Dorlan Pabón empató la del Clausura 2016 antes de que el cabezazo de Víctor Guzmán al minuto 93 le diera el título al Pachuca. La primera final de liga ante los Tigres, la del Apertura 2017, terminó igual, con goles de Eduardo Vargas y Francisco Meza en el 2-1 de la vuelta para los visitantes. La respuesta llegó en 2019. Nicolás Sánchez anotó en los dos partidos y el equipo de Diego Alonso le ganó a los Tigres 2-1 en el global la final de la Liga de Campeones de la CONCACAF; Alonso ya no estaba en otoño, y Antonio Mohamed volvió en octubre y ganó el Apertura 2019 desde el octavo lugar, con triunfo en penales ante el América tras un 3-3 global. En Qatar, Rogelio Funes Mori empató el gol inicial de Naby Keïta antes de que Roberto Firmino ganara la semifinal del Mundial de Clubes para el Liverpool al minuto 91, y la Copa MX 2019-20, ganada ante Tijuana en noviembre de 2020, completó el triplete. Funes Mori llegó a 160 goles entre 2015 y 2023 y superó los 121 de Suazo. Cada respuesta trae su explicación."
    ],
    "faq": [
      {
        "q": "¿Por qué al Monterrey le dicen Rayados?",
        "a": "Por la camiseta blanca con franjas verticales azul marino del club. El Monterrey adoptó las franjas en 1965, inspirado en el Tampico Madero, el mismo equipo al que después le ganó la final de México 86 para su primer título de liga."
      },
      {
        "q": "¿Cuál fue el triplete del Monterrey?",
        "a": "El Monterrey ganó la Liga de Campeones de la CONCACAF 2019 al vencer 2-1 en el global a los Tigres, después el título del Apertura 2019 de la Liga MX en penales ante el América y, por último, la Copa MX 2019-20 ante Tijuana. Esa final de copa se retrasó por la pandemia hasta noviembre de 2020."
      },
      {
        "q": "¿Dónde juega de local el Monterrey?",
        "a": "El Monterrey juega en el Estadio BBVA, apodado «El Gigante de Acero», desde 2015. Está en Guadalupe, al oriente de Monterrey, con vista al Cerro de la Silla. Antes, la casa del club fue el Estadio Tecnológico, usado de 1950 a 2015 salvo una etapa de 1973 a 1980 en el Estadio Universitario."
      },
      {
        "q": "¿Cuál es el máximo rival del Monterrey?",
        "a": "Los Tigres UANL, su rival de la ciudad en el Clásico Regiomontano. El triunfo 2-1 del Monterrey en el «Clásico del Descenso» de la temporada 1995-96 mandó a los Tigres a segunda división, los Tigres ganaron la primera final de liga entre ambos en el Apertura 2017, y el Monterrey les ganó la final de la Liga de Campeones de la CONCACAF 2019."
      }
    ],
    "taster": [
      {
        "id": "q_89f2dc",
        "q": "En el «Clásico del Descenso» de la temporada 1995-96, el Monterrey ganó 2-1. ¿A qué club mandó a la segunda división?",
        "o": [
          "Puebla",
          "Tigres UANL",
          "Toros Neza",
          "Atlante"
        ],
        "a": 1,
        "hint": "El 24 de marzo de 1996 el Monterrey ganó 2-1 en el Estadio Universitario. El resultado mandó al descenso a los Tigres, su rival de la ciudad, por única vez en su historia.",
        "en": "Tigres UANL"
      },
      {
        "id": "q_8e8363",
        "q": "El Monterrey ganó el título del Apertura 2019 de la Liga MX en penales después de terminar apenas octavo en la tabla. ¿A quién le ganó la final?",
        "o": [
          "América",
          "León",
          "Tigres UANL",
          "Cruz Azul"
        ],
        "a": 0,
        "hint": "La final terminó 3-3 en el global y el Monterrey ganó la tanda 4-2 para su quinto título de liga.",
        "en": "América"
      },
      {
        "id": "q_cf85fa",
        "q": "¿Quién anotó el gol del triunfo del Liverpool en tiempo de compensación ante el Monterrey en la semifinal del Mundial de Clubes 2019?",
        "o": [
          "Mohamed Salah",
          "Naby Keïta",
          "Roberto Firmino",
          "Sadio Mané"
        ],
        "a": 2,
        "hint": "Funes Mori empató el gol inicial de Naby Keïta, pero Firmino anotó al minuto 91 para el 2-1 del Liverpool en Qatar.",
        "en": "Roberto Firmino"
      },
      {
        "id": "q_895788",
        "q": "¿Qué delantero, en el Monterrey de 2015 a enero de 2024, superó a Humberto Suazo como máximo goleador histórico del club?",
        "o": [
          "Dorlan Pabón",
          "Mario de Souza",
          "Aldo de Nigris",
          "Rogelio Funes Mori"
        ],
        "a": 3,
        "hint": "Funes Mori anotó 160 goles en todas las competencias entre 2015 y enero de 2024 y superó los 121 de Suazo.",
        "en": "Rogelio Funes Mori"
      },
      {
        "id": "q_2961e3",
        "q": "¿En qué año se fundó el Club de Futbol Monterrey?",
        "o": [
          "1945",
          "1950",
          "1952",
          "1960"
        ],
        "a": 0,
        "hint": "El Monterrey se fundó el 28 de junio de 1945 por un grupo de empresarios locales. Se retiró tras una temporada, volvió en la Segunda División en 1952 y logró el ascenso definitivo en 1960.",
        "en": "1945"
      },
      {
        "id": "q_0e60b3",
        "q": "Antes de mudarse al Estadio BBVA en 2015, ¿qué estadio fue la casa del Monterrey la mayor parte del tiempo desde principios de los años cincuenta?",
        "o": [
          "Estadio Universitario",
          "Estadio Tecnológico",
          "Estadio Tamaulipas",
          "Estadio Jalisco"
        ],
        "a": 1,
        "hint": "El Monterrey jugó en el Estadio Tecnológico de 1952 a 2015, salvo una etapa de 1973 a 1980 en el Estadio Universitario. La demolición del viejo estadio empezó en julio de 2017.",
        "en": "Estadio Tecnológico"
      },
      {
        "id": "q_534f30",
        "q": "El Monterrey perdió su primera final en el Estadio BBVA, la del Clausura 2016, con un cabezazo al minuto 93. ¿Quién fue el rival?",
        "o": [
          "Tigres UANL",
          "Pachuca",
          "Santos Laguna",
          "América"
        ],
        "a": 1,
        "hint": "El Monterrey empató la serie con gol de Dorlan Pabón, pero el cabezazo de Víctor Guzmán en tiempo de compensación le dio al Pachuca el título del Clausura 2016.",
        "en": "Pachuca"
      },
      {
        "id": "q_27c91c",
        "q": "¿Qué técnico llevó al Monterrey al título de la Liga de Campeones de la CONCACAF 2019?",
        "o": [
          "Antonio Mohamed",
          "Javier Aguirre",
          "Diego Alonso",
          "Víctor Manuel Vucetich"
        ],
        "a": 2,
        "hint": "El uruguayo Diego Alonso, nombrado en 2018, le ganó a los Tigres la final de 2019 para el cuarto título de la CONCACAF del club. Fue destituido en el otoño de 2019.",
        "en": "Diego Alonso"
      },
      {
        "id": "q_812935",
        "q": "¿Qué técnico volvió al Monterrey en octubre de 2019 y ganó el título del Apertura 2019 ese diciembre?",
        "o": [
          "Diego Alonso",
          "Javier Aguirre",
          "Antonio Mohamed",
          "Miguel Herrera"
        ],
        "a": 2,
        "hint": "«El Turco» Mohamed, que había dirigido al club de 2015 a 2018 y jugó en él de 1998 a 2000, fue nombrado de nuevo en octubre de 2019 y ganó el título ese diciembre.",
        "en": "Antonio Mohamed"
      },
      {
        "id": "q_63f3f6",
        "q": "¿Qué club le ganó 3-1 al Monterrey en la semifinal del Mundial de Clubes 2012 en Yokohama?",
        "o": [
          "Chelsea",
          "Corinthians",
          "Barcelona",
          "Bayern Múnich"
        ],
        "a": 0,
        "hint": "Mata, Torres y un autogol pusieron al Chelsea 3-0 arriba antes de que De Nigris descontara. Después el Monterrey le ganó 2-0 al Al Ahly y terminó tercero.",
        "en": "Chelsea"
      }
    ],
    "sample": [
      {
        "id": "q_98c5ff",
        "q": "El Monterrey ganó el título del Apertura 2009, el primero de Víctor Manuel Vucetich con el club, con un 6-4 global en la final. ¿A qué club le ganó?",
        "o": [
          "Santos Laguna",
          "Toluca",
          "Cruz Azul",
          "América"
        ],
        "a": 2,
        "hint": "El Monterrey remontó un 3-1 en contra para ganar la ida 4-3 en el Tecnológico y después ganó 2-1 en el Estadio Azul.",
        "en": "Cruz Azul"
      },
      {
        "id": "q_56339c",
        "q": "El Monterrey ganó su primera Liga de Campeones de la CONCACAF en 2010-11. ¿A qué club le ganó la final?",
        "o": [
          "Seattle Sounders",
          "LA Galaxy",
          "Santos Laguna",
          "Real Salt Lake"
        ],
        "a": 3,
        "hint": "Tras el 2-2 de la ida en el Tecnológico, el gol de Humberto Suazo le dio el 1-0 en la vuelta en Utah y el 3-2 global.",
        "en": "Real Salt Lake"
      },
      {
        "id": "q_9949a8",
        "q": "¿De qué club chileno fichó el Monterrey a Humberto Suazo en 2007?",
        "o": [
          "Audax Italiano",
          "Universidad Católica",
          "Colo-Colo",
          "Universidad de Chile"
        ],
        "a": 2,
        "hint": "Suazo había ganado tres títulos de liga seguidos con el Colo-Colo antes de que el Monterrey pagara una cifra reportada de 5 millones de dólares por él en 2007.",
        "en": "Colo-Colo"
      },
      {
        "id": "q_f592e6",
        "q": "¿Qué técnico llevó al Monterrey al título de la Liga de Campeones de la CONCACAF 2021, ganado 1-0 en la final en el Estadio BBVA?",
        "o": [
          "Antonio Mohamed",
          "Javier Aguirre",
          "Víctor Manuel Vucetich",
          "Diego Alonso"
        ],
        "a": 1,
        "hint": "«El Vasco» Aguirre llegó antes del Clausura 2021. Un gol temprano decidió la final y le dio al club su quinto título de la CONCACAF.",
        "en": "Javier Aguirre"
      },
      {
        "id": "q_dc9def",
        "q": "¿Qué técnico llevó al Monterrey al título del Clausura 2003, la primera liga del club en 17 años?",
        "o": [
          "Ricardo La Volpe",
          "Antonio Mohamed",
          "Daniel Passarella",
          "Miguel Herrera"
        ],
        "a": 2,
        "hint": "El equipo del argentino Daniel Passarella le ganó 5-3 en el global a los Tigres en semifinales, el primer cruce de Liguilla entre los rivales, y después al Morelia 3-1 en el global en la final.",
        "en": "Daniel Passarella"
      },
      {
        "id": "q_34ec63",
        "q": "¿Qué apodo tiene Víctor Manuel Vucetich, que llevó al Monterrey a tres títulos seguidos de la Liga de Campeones de la CONCACAF?",
        "o": [
          "El Piojo",
          "El Turco",
          "El Vasco",
          "El Rey Midas"
        ],
        "a": 3,
        "hint": "La prensa y la afición mexicanas le dicen «El Rey Midas» a Vucetich porque todo lo que toca parece convertirse en oro.",
        "en": "El Rey Midas"
      },
      {
        "id": "q_f7475a",
        "q": "¿Qué empresa tomó el control del CF Monterrey en 1999 y rescató al club de la intervención de la autoridad fiscal de México?",
        "o": [
          "Grupo Protexa",
          "FEMSA",
          "CEMEX",
          "Televisa"
        ],
        "a": 1,
        "hint": "En junio de 1999 la autoridad fiscal de México, que había intervenido al club endeudado, se lo entregó a FEMSA, el grupo regiomontano de bebidas y comercio. FEMSA formalizó después la compra y construyó el Estadio BBVA con un costo de unos 200 millones de dólares.",
        "en": "FEMSA"
      },
      {
        "id": "q_0704c8",
        "q": "¿Qué tragedia sufrió el Monterrey en su temporada de debut, la 1945-46, y llevó al club a retirarse de la liga en 1946?",
        "o": [
          "El autobús del equipo se incendió durante un viaje",
          "Sus dueños fueron encarcelados por fraude",
          "Una inundación destruyó su estadio",
          "Su plantel fue sancionado por amaño de partidos"
        ],
        "a": 0,
        "hint": "El 14 de septiembre de 1945 el autobús del equipo se incendió en San Juan de los Lagos, camino a Guadalajara. Varios jugadores sufrieron quemaduras graves y dos, entre ellos el costarricense Enrique Lizano, murieron después. El club terminó último y se retiró en 1946.",
        "en": "The team bus caught fire on a road trip"
      },
      {
        "id": "q_9daa2d",
        "q": "El Monterrey ganó su primer título de liga de Primera División en el torneo México 86. ¿A qué club le ganó la final?",
        "o": [
          "Tampico Madero",
          "Atlante",
          "Guadalajara",
          "Cruz Azul"
        ],
        "a": 0,
        "hint": "Con Francisco Avilán como técnico, el Monterrey eliminó al Atlante y al Guadalajara, y luego le ganó la final al Tampico Madero 3-2 en el global.",
        "en": "Tampico Madero"
      },
      {
        "id": "q_ef618c",
        "q": "En mayo de 1999 el Monterrey empató 1-1 en casa ante el Puebla para evitar el descenso. ¿Qué héroe del título de 1986 puso el pase del gol en su partido de despedida?",
        "o": [
          "Reynaldo Güeldini",
          "Mario de Souza",
          "Héctor Becerra",
          "Francisco Javier Cruz"
        ],
        "a": 3,
        "hint": "«El Abuelo» Cruz, autor del gol del triunfo en tiempo extra en la final de 1986, le puso el pase a Sergio Pérez para el gol ante el Puebla el 9 de mayo de 1999, el día de su retiro.",
        "en": "Francisco Javier Cruz"
      },
      {
        "id": "q_696576",
        "q": "¿En qué municipio de la zona metropolitana de Monterrey está el Estadio BBVA?",
        "o": [
          "San Nicolás de los Garza",
          "Guadalupe",
          "San Pedro Garza García",
          "Apodaca"
        ],
        "a": 1,
        "hint": "El Estadio BBVA, apodado «El Gigante de Acero», está en Guadalupe, al oriente de Monterrey, con vista al Cerro de la Silla.",
        "en": "Guadalupe"
      },
      {
        "id": "q_b7cc6c",
        "q": "La final del Apertura 2017 fue la primera final de liga entre Monterrey y Tigres. Los Tigres ganaron la vuelta 2-1 en el Estadio BBVA. Francisco Meza anotó un gol; ¿quién anotó el otro?",
        "o": [
          "André-Pierre Gignac",
          "Eduardo Vargas",
          "Enner Valencia",
          "Javier Aquino"
        ],
        "a": 1,
        "hint": "Tras el 1-1 de la ida, los goles de Eduardo Vargas y Francisco Meza le dieron a los Tigres el 2-1 en la vuelta y su sexto título de liga.",
        "en": "Eduardo Vargas"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes del Monterrey?",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz del Monterrey",
      "playSub": "Toca una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.",
      "bandH": "¿Crees que sabes del Monterrey? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz del Monterrey. La original, en inglés, está aquí:",
      "alsoLink": "Monterrey quiz (English)",
      "tasterPh": "Preguntas rápidas para medir tu Ball IQ del Monterrey.",
      "faqH": "Quiz del Monterrey — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz del Monterrey",
      "statsLine": "Gratis · Preguntas del Monterrey con respuestas explicadas · sin registro"
    }
  },
  {
    "club": "Tigres UANL",
    "slug": "tigres-uanl",
    i18n: ES_MX,
    "lang": "es",
    "name": "Tigres UANL",
    "h1": "Quiz de Tigres",
    "title": "Quiz de Tigres con respuestas — Los Auriazules | Ball IQ",
    "description": "Quiz gratis de Tigres con respuestas explicadas: El Volcán, el Clásico del Descenso de 1996, los cinco títulos de Ferretti y el 2020 de Gignac.",
    "kind": "Quiz de club",
    "statLine": "Gratis · Preguntas de Tigres con respuestas explicadas · sin registro",
    "playLabel": "Jugar el quiz",
    "intro": [
      "Tigres nació el 7 de marzo de 1960 como Club Deportivo Universitario de Nuevo León, el equipo de futbol de la Universidad Autónoma de Nuevo León, y adoptó su nombre actual en 1967, el año en que se inauguró el Estadio Universitario en el campus de la UANL, en San Nicolás de los Garza. La afición le dice El Volcán, y en 1986 fue sede de cinco partidos del Mundial. El primer gran trofeo llegó con la Copa México 1975-76, un 3-2 en el global ante el América que convirtió a Tigres en el primer club de Nuevo León en ganar un título nacional oficial. Después vino la liga. Con el técnico uruguayo Carlos Miloc, y con Tomás Boy y Gerónimo Barbadillo en el equipo, Tigres eliminó al Cruz Azul en las semifinales de 1977-78 y venció a UNAM en la final, 2-0 y 1-1. Miloc lo repitió en 1981-82: Guadalajara en cuartos de final, América en semifinales y Atlante en una final que terminó 2-2 en el global tras una derrota 1-0 en el Estadio Azteca; Tigres se llevó la tanda de penales 3-1.",
      "Luego llegó la temporada más extraña de la historia del club. En 1995-96 Tigres venció 2-1 en el global al Atlas para ganar su segunda Copa México, y el 24 de marzo de 1996, pocas semanas después, perdió 2-1 ante Monterrey en el partido que lo mandó a la Primera División A. Ese juego todavía se conoce como el Clásico del Descenso. Uno de los porteros de aquel plantel, Robert Dante Siboldi, se quedó y ayudó a conseguir el ascenso en menos de un año. El largo camino de regreso a un título de liga pasó por Ricardo Ferretti, contratado por tercera vez en 2010 con el club peleando por no descender. Su ataque fue el de los Cuatro Fantásticos: Damián Álvarez, Danilinho, el delantero chileno Héctor Mancilla y el capitán Lucas Lobos, un armador argentino que llegó del Cádiz en diciembre de 2007 y ganó el Balón de Oro de la liga en el Clausura 2011 y en el Apertura 2011. En la final del Apertura 2011, Álvarez le dio el 1-0 en la ida en Torreón, y el 11 de diciembre de 2011 Mancilla, Danilinho y Alan Pulido anotaron en el 3-1 en casa ante Santos Laguna, que terminó con 29 años sin título.",
      "El verano de 2015 cambió al club. André-Pierre Gignac llegó el 18 de junio, libre tras terminar su contrato con el Marsella después de 21 goles en la Ligue 1 en su última temporada, y Jürgen Damm llegó del Pachuca por unos 10 millones de dólares, según se publicó. El primer gol de Gignac con Tigres abrió el 3-1 ante el Internacional en la vuelta de la semifinal de la Copa Libertadores, que mandó a Tigres a la final contra River Plate. Ese diciembre Tigres ganó la final del Apertura 2015 después de casi dejarla ir: con un 3-0 de la ida, perdió 4-1 ante UNAM en tiempo extra y ganó la tanda de penales 4-2. Un año después, Nahuel Guzmán atajó los tres penales del América y Tigres ganó la tanda del Apertura 2016 3-0 el día de Navidad. Eduardo Vargas llegó del Hoffenheim en enero de 2017 y Enner Valencia del West Ham en julio, mientras Guido Pizarro pasaba la temporada 2017-18 en el Sevilla y se perdía lo que vino: la primera final de liga entre Tigres y Monterrey. Tras el 1-1 en El Volcán, Dorlan Pabón anotó temprano en el Estadio BBVA, Vargas empató desde fuera del área y Francisco Meza marcó de cabeza el gol del triunfo tras un tiro de esquina. Después, el gol de Gignac en el 1-0 en casa ante el León, seguido de un 0-0 de visita, le dio a Tigres el Clausura 2019, el quinto título de liga de Ferretti con el club.",
      "Gignac superó los 80 goles de Walter Gaitán en 2018, y el 4 de agosto de 2019 su gol 105, ante Pumas, lo puso por encima de Tomás Boy como máximo goleador histórico del club en todas las competencias. La Liga de Campeones de la CONCACAF 2020 casi termina en octavos de final, hasta que Guzmán subió a un tiro libre en el cuarto minuto de compensación ante Alianza y metió a Tigres de cabeza. En la final a partido único en Orlando, el 22 de diciembre de 2020, Diego Rossi adelantó a LAFC, Hugo Ayala empató al minuto 72 y Gignac lo ganó a seis minutos del final: la primera Liga de Campeones de la CONCACAF del club. En el Mundial de Clubes de Qatar, Gignac anotó dos goles ante el Ulsan Hyundai y un penal para vencer 1-0 a Palmeiras, campeón vigente de la Copa Libertadores, y Tigres se convirtió en el primer club de la CONCACAF en llegar a la final, que perdió 1-0 ante el Bayern Múnich. Anotó todos los goles de Tigres en el torneo, fue el goleador y ganó el Balón de Plata. La era Ferretti terminó en mayo de 2021, Florian Thauvin llegó y se fue al Udinese en enero de 2023, y ese abril Siboldi, el portero de 1996, asumió con tres partidos por jugar. Sebastián Córdova anotó los dos goles para eliminar al Monterrey en semifinales y cinco en seis partidos de Liguilla, y Tigres ganó el Clausura 2023. Cada respuesta viene con su explicación."
    ],
    "faq": [
      {
        "q": "¿Por qué a Tigres le dicen Los Auriazules?",
        "a": "Auriazules hace referencia a los colores tradicionales del club, el oro y el azul. Tigres nació el 7 de marzo de 1960 como Club Deportivo Universitario de Nuevo León, el club de la Universidad Autónoma de Nuevo León (UANL), y adoptó el nombre de Tigres en 1967. Otros apodos son La U de Nuevo León y Los Tigres de México."
      },
      {
        "q": "¿Cuál es el trofeo más importante de Tigres?",
        "a": "La Liga de Campeones de la CONCACAF 2020, ganada 2-1 ante LAFC en una final a partido único en Orlando el 22 de diciembre de 2020, con el empate de Hugo Ayala y el gol del triunfo de André-Pierre Gignac. Con ella Tigres fue al Mundial de Clubes de la FIFA 2020 en Qatar, donde venció 1-0 a Palmeiras en la semifinal para ser el primer club de la CONCACAF en llegar a la final, que perdió 1-0 ante el Bayern Múnich."
      },
      {
        "q": "¿Por qué al Estadio Universitario le dicen El Volcán?",
        "a": "El Volcán es el apodo del Estadio Universitario, la casa de Tigres desde su inauguración el 30 de mayo de 1967 en el campus de la UANL, en San Nicolás de los Garza. Fue sede de cinco partidos del Mundial de 1986 y escenario del 3-1 ante Santos Laguna del 11 de diciembre de 2011, que terminó con 29 años de espera de Tigres por un título de liga."
      },
      {
        "q": "¿Cuál es el máximo rival de Tigres?",
        "a": "Monterrey, el otro gran club de Nuevo León, en el Clásico Regiomontano. El triunfo 2-1 de Monterrey en 1995-96 mandó a Tigres al descenso y se recuerda como el Clásico del Descenso. Tigres le ganó la primera final de liga entre ambos, la del Apertura 2017, con un 2-1 en el Estadio BBVA tras el 1-1 de la ida, y lo eliminó en las semifinales del Clausura 2023 rumbo al título."
      }
    ],
    "taster": [
      {
        "id": "q_73da12",
        "q": "¿Cuál es el apodo del estadio de Tigres, el Estadio Universitario de San Nicolás de los Garza?",
        "o": [
          "La Caldera",
          "El Volcán",
          "El Infierno",
          "La Olla"
        ],
        "a": 1,
        "hint": "El estadio en el campus de la UANL es conocido como El Volcán. Se inauguró en 1967 y fue sede de cinco partidos del Mundial de 1986.",
        "en": "El Volcán"
      },
      {
        "id": "q_1f5bf2",
        "q": "¿A qué club venció Tigres en la final para ganar la Liga de Campeones de la CONCACAF 2020?",
        "o": [
          "Seattle Sounders",
          "New York City FC",
          "Toronto FC",
          "Los Angeles FC"
        ],
        "a": 3,
        "hint": "Tigres venció 2-1 a LAFC en una final a partido único en Orlando el 22 de diciembre de 2020, el primer título de Liga de Campeones de la CONCACAF del club.",
        "en": "Los Angeles FC"
      },
      {
        "id": "q_1ef45b",
        "q": "André-Pierre Gignac llegó a Tigres en junio de 2015, al terminar su contrato. ¿Con qué club?",
        "o": [
          "Marseille",
          "Lorient",
          "Lyon",
          "Toulouse"
        ],
        "a": 0,
        "hint": "Gignac firmó con Tigres el 18 de junio de 2015 después de cinco temporadas en el Marsella, donde anotó 21 goles de liga en su última campaña.",
        "en": "Marseille"
      },
      {
        "id": "q_bb4adf",
        "q": "¿A qué club venció Tigres en la final del Apertura 2017?",
        "o": [
          "León",
          "América",
          "Monterrey",
          "Guadalajara"
        ],
        "a": 2,
        "hint": "Fue la primera final de liga entre Tigres y Monterrey. Tigres empató 1-1 en casa y ganó 2-1 en el Estadio BBVA.",
        "en": "Monterrey"
      },
      {
        "id": "q_b45164",
        "q": "¿A qué club venció Tigres en la final de 1977-78 para ganar su primer título de liga?",
        "o": [
          "Cruz Azul",
          "UNAM",
          "Atlante",
          "América"
        ],
        "a": 1,
        "hint": "Tigres eliminó al Cruz Azul en semifinales y después venció a UNAM 2-0 y empató 1-1 para ganar la final 3-1 en el global.",
        "en": "UNAM"
      },
      {
        "id": "q_4c9fa3",
        "q": "Tigres ganó su segundo título de liga en 1981-82 en penales. ¿A quién venció en esa final?",
        "o": [
          "Guadalajara",
          "América",
          "Atlante",
          "Cruz Azul"
        ],
        "a": 2,
        "hint": "Atlante y Tigres terminaron 2-2 en el global tras el partido de vuelta en el Estadio Azteca, y Tigres ganó la tanda de penales 3-1.",
        "en": "Atlante"
      },
      {
        "id": "q_c2fa76",
        "q": "En agosto de 2019, André-Pierre Gignac se convirtió en el máximo goleador histórico de Tigres en todas las competencias. ¿A quién superó?",
        "o": [
          "Walter Gaitán",
          "Tomás Boy",
          "Gerónimo Barbadillo",
          "Lucas Lobos"
        ],
        "a": 1,
        "hint": "El gol de Gignac ante Pumas el 4 de agosto de 2019 fue su gol 105 con el club y le permitió superar a Tomás Boy. Ya había superado los 80 goles de Walter Gaitán en 2018.",
        "en": "Tomás Boy"
      },
      {
        "id": "q_2dc0fa",
        "q": "Tigres descendió al final de la temporada 1995-96. ¿Qué club le ganó 2-1 en el partido que lo sentenció?",
        "o": [
          "Necaxa",
          "Atlas",
          "Puebla",
          "Monterrey"
        ],
        "a": 3,
        "hint": "La derrota 2-1 ante su rival de ciudad, Monterrey, mandó a Tigres a la división de ascenso, y el partido quedó como el «Clásico del Descenso».",
        "en": "Monterrey"
      },
      {
        "id": "q_56fe52",
        "q": "¿Qué portero del plantel de Tigres que descendió en 1996 llevó después al club al título del Clausura 2023 como técnico?",
        "o": [
          "Robert Dante Siboldi",
          "Marco Antonio Ruiz",
          "Diego Cocca",
          "Miguel Herrera"
        ],
        "a": 0,
        "hint": "Siboldi se quedó tras el descenso de 1996 y ayudó a conseguir el ascenso en menos de un año. Asumió como técnico el 10 de abril de 2023 y ganó el título en mayo.",
        "en": "Robert Dante Siboldi"
      },
      {
        "id": "q_db552d",
        "q": "Tigres terminó con una espera de 29 años por un título de liga en el Apertura 2011. ¿A quién venció en la final?",
        "o": [
          "Pachuca",
          "Querétaro",
          "Santos Laguna",
          "Monterrey"
        ],
        "a": 2,
        "hint": "Tigres ganó 1-0 en Torreón y 3-1 en casa el 11 de diciembre de 2011.",
        "en": "Santos Laguna"
      }
    ],
    "sample": [
      {
        "id": "q_27b0ad",
        "q": "¿Cuántos títulos de liga ganó Ricardo «Tuca» Ferretti como técnico de Tigres en su etapa de 2010 a 2021?",
        "o": [
          "Tres",
          "Cuatro",
          "Seis",
          "Cinco"
        ],
        "a": 3,
        "hint": "Ferretti ganó el Apertura 2011, el Apertura 2015, el Apertura 2016, el Apertura 2017 y el Clausura 2019 con Tigres, además de la Liga de Campeones de la CONCACAF 2020.",
        "en": "Five"
      },
      {
        "id": "q_f89104",
        "q": "Tigres se convirtió en el primer club de la CONCACAF en llegar a una final del Mundial de Clubes. ¿A qué club venció en la semifinal de 2020?",
        "o": [
          "Flamengo",
          "Palmeiras",
          "River Plate",
          "Boca Juniors"
        ],
        "a": 1,
        "hint": "André-Pierre Gignac anotó de penal en el triunfo 1-0 ante Palmeiras, campeón vigente de la Copa Libertadores, en Qatar. Después Tigres perdió la final 1-0 ante el Bayern Múnich.",
        "en": "Palmeiras"
      },
      {
        "id": "q_8891e7",
        "q": "André-Pierre Gignac anotó todos los goles de Tigres en el Mundial de Clubes de la FIFA 2020. ¿Cuántos fueron?",
        "o": [
          "Tres",
          "Dos",
          "Cuatro",
          "Cinco"
        ],
        "a": 0,
        "hint": "Anotó dos ante el Ulsan Hyundai y uno en la semifinal, terminó como goleador del torneo y ganó el Balón de Plata.",
        "en": "Three"
      },
      {
        "id": "q_ccbd8c",
        "q": "El primer gol de Gignac con Tigres llegó en la vuelta de la semifinal de la Copa Libertadores 2015. ¿Quién era el rival?",
        "o": [
          "Internacional",
          "Grêmio",
          "São Paulo",
          "Palmeiras"
        ],
        "a": 0,
        "hint": "Abrió el marcador en el triunfo 3-1 en casa ante el Internacional que metió a Tigres a la final contra River Plate.",
        "en": "Internacional"
      },
      {
        "id": "q_857ef7",
        "q": "Tigres ganó la final del Apertura 2015 en penales tras un 4-4 en el global. ¿Quién fue su rival?",
        "o": [
          "UNAM",
          "América",
          "Toluca",
          "Chiapas"
        ],
        "a": 0,
        "hint": "Tigres ganó la ida 3-0, Pumas ganó la vuelta 4-1 en tiempo extra y Tigres se llevó la tanda de penales 4-2.",
        "en": "UNAM"
      },
      {
        "id": "q_c735b3",
        "q": "En la tanda de penales de la final del Apertura 2016 ante el América, ¿cuántos penales atajó el portero de Tigres?",
        "o": [
          "Uno",
          "Dos",
          "Cuatro",
          "Tres"
        ],
        "a": 3,
        "hint": "El portero argentino de Tigres atajó todos los penales del América y Tigres ganó la tanda 3-0 el 25 de diciembre de 2016.",
        "en": "Three"
      },
      {
        "id": "q_96153f",
        "q": "Jürgen Damm, parte de cuatro planteles de Tigres campeones de la Liga MX, llegó al club en junio de 2015. ¿De qué equipo venía?",
        "o": [
          "Atlas",
          "Tecos",
          "Pachuca",
          "Guadalajara"
        ],
        "a": 2,
        "hint": "Tigres habría pagado unos 10 millones de dólares por el veloz extremo del Pachuca. Ganó los títulos del Apertura 2015, 2016 y 2017 y del Clausura 2019.",
        "en": "Pachuca"
      },
      {
        "id": "q_6d29d7",
        "q": "Guido Pizarro se perdió el título del Apertura 2017 con Tigres porque pasó la temporada 2017-18 en otro club. ¿En cuál?",
        "o": [
          "Lanús",
          "Sevilla",
          "Valencia",
          "Villarreal"
        ],
        "a": 1,
        "hint": "Pizarro se fue al Sevilla en julio de 2017 y volvió a Tigres en junio de 2018. Ganó cuatro títulos de liga con Tigres, pero no el Apertura 2017.",
        "en": "Sevilla"
      },
      {
        "id": "q_743273",
        "q": "¿De qué club llegó Eduardo Vargas a Tigres en enero de 2017?",
        "o": [
          "Napoli",
          "Hoffenheim",
          "Queens Park Rangers",
          "Valencia"
        ],
        "a": 1,
        "hint": "El delantero chileno llegó del Hoffenheim y anotó en la final del Apertura 2017 ante Monterrey.",
        "en": "Hoffenheim"
      },
      {
        "id": "q_963d71",
        "q": "Florian Thauvin llegó a Tigres en 2021. ¿A qué club de la Serie A se fue en enero de 2023?",
        "o": [
          "Torino",
          "Bologna",
          "Genoa",
          "Udinese"
        ],
        "a": 3,
        "hint": "Tigres rescindió el contrato de Thauvin el 23 de enero de 2023, y ocho días después firmó con el Udinese.",
        "en": "Udinese"
      },
      {
        "id": "q_bc1b94",
        "q": "¿A qué club venció Tigres en la final para ganar el título del Clausura 2019?",
        "o": [
          "Monterrey",
          "Pachuca",
          "América",
          "León"
        ],
        "a": 3,
        "hint": "André-Pierre Gignac anotó el único gol del partido en casa ante el León, y un 0-0 de visita le dio a Tigres su séptimo título de liga.",
        "en": "León"
      },
      {
        "id": "q_9a545a",
        "q": "¿Qué técnico llevó a Tigres a su primer título de liga en la temporada 1977-78?",
        "o": [
          "Carlos Miloc",
          "José Gómez",
          "Árpád Fekete",
          "Claudio Lostaunau"
        ],
        "a": 0,
        "hint": "El uruguayo Carlos Miloc también ganó el título de 1981-82 con Tigres.",
        "en": "Carlos Miloc"
      }
    ],
    "copy": {
      "tasterEyebrow": "Muestra gratis · Sin registro",
      "tasterH": "¿Cuánto sabes de Tigres?",
      "tasterNote": "Preguntas de muestra — el quiz completo tiene muchas más.",
      "playSection": "Juega el quiz de Tigres",
      "playSub": "Toca una respuesta para comprobarla — correcto o incorrecto al instante, y la historia detrás.",
      "bandH": "¿Crees que sabes de Tigres? Demuéstralo en la app.",
      "bandP": "Rachas, 1v1 en vivo, un rating sobre 99 — y todos los quizzes en una sola app. La app está en inglés.",
      "alsoH": "La misma página en inglés",
      "alsoP": "Esta página es la versión en español de nuestro quiz de Tigres. La original, en inglés, está aquí:",
      "alsoLink": "Tigres UANL quiz (English)",
      "tasterPh": "Preguntas rápidas para medir tu Ball IQ de Tigres.",
      "faqH": "Quiz de Tigres — Preguntas frecuentes",
      "aboutQ": "Sobre el quiz de Tigres",
      "statsLine": "Gratis · Preguntas de Tigres con respuestas explicadas · sin registro"
    }
  }
];
