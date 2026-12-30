/**
 * Convierte la descripción de una obra ("reforma de baño de 5 m², plato de ducha
 * y 3 enchufes") en partidas de presupuesto. Se hace con reglas, en el propio móvil:
 * el texto no sale de la app y no tiene coste.
 *
 * Precios sin IVA. Salen de los presupuestos anteriores del usuario; si no hay,
 * se propone uno orientativo (España, 2026) que la pantalla pide revisar.
 */

export type Tarifa = { concept: string; unit: string; price: number };
export type Propuesta = { concept: string; unit: string; quantity: number | null; price: number | null; precio: "tuyo" | "orientativo" | "dicho" | "falta"; cantidad: "dicha" | "calculada" | "falta" };
export type Resultado = { titulo: string; partidas: Propuesta[]; sinEntender: string[]; avisos: string[] };

type Accion = "quitar" | "cambiar" | "poner";
/** De dónde sale la cantidad si no la dicen: suelo, paredes o superficie a pintar de la zona. */
type Medida = "suelo" | "pared" | "pintura";
type Regla = { id: string; re: RegExp; concepto: string; ud: string; precio: number; solo?: "quitar"; medida?: Medida };

const R = (id: string, re: RegExp, concepto: string, ud: string, precio: number, medida?: Medida, solo?: "quitar"): Regla => ({ id, re, concepto, ud, precio, medida, solo });

// El orden es el de la obra: primero se quita y al final se limpia
const REGLAS: Regla[] = [
  R("q-sanitarios", /sanitario|inodoro|vater|\bwc\b|lavabo|bidet?\b/, "Desmontaje de sanitarios", "ud", 40, undefined, "quitar"),
  R("q-banera", /banera|plato de ducha/, "Retirada de bañera o plato de ducha", "ud", 90, undefined, "quitar"),
  R("q-cocina", /muebles de (la )?cocina|cocina vieja|cocina antigua/, "Desmontaje de muebles de cocina", "pa", 220, undefined, "quitar"),
  R("q-pared", /azulej|alicat|\bparedes\b/, "Picado de alicatado de paredes", "m²", 20, "pared", "quitar"),
  R("q-suelo", /suelo|pavimento|baldosa|parquet|parque\b|tarima|terrazo/, "Levantado de suelo", "m²", 20, "suelo", "quitar"),
  R("q-tabique", /tabique|muro|\bpared\b/, "Demolición de tabique", "m²", 22, undefined, "quitar"),
  R("q-techo", /techo|escayola/, "Demolición de falso techo", "m²", 15, "suelo", "quitar"),
  R("q-puerta", /puerta/, "Retirada de puertas", "ud", 30, undefined, "quitar"),
  R("q-ventana", /ventana/, "Retirada de ventanas", "ud", 45, undefined, "quitar"),
  R("q-gotele", /gotele/, "Quitar gotelé y alisar paredes", "m²", 12, "pintura"),
  R("q-papel", /papel pintado/, "Retirada de papel pintado", "m²", 5, "pintura", "quitar"),

  R("tabique", /tabique|\bpared (de|en) (pladur|ladrillo)|dividir|tabiqueria/, "Tabique de pladur con aislamiento", "m²", 48),
  R("trasdosado", /trasdosad/, "Trasdosado de pladur con aislamiento", "m²", 34),
  R("techo", /falso techo|techo.*pladur|pladur.*techo|techo de escayola|bajar (el )?techo|techos? falso/, "Falso techo de pladur", "m²", 34, "suelo"),
  R("aislamiento", /aislamiento|aislar|sate\b/, "Aislamiento térmico", "m²", 28, "suelo"),
  R("enfoscado", /enfosc|enluc|enyes|revoc|lucir/, "Enfoscado o enlucido de paredes", "m²", 17),
  R("alisado", /alisar|alisado/, "Alisado de paredes", "m²", 10, "pintura"),

  R("fontaneria", /fontaneria|tuberia/, "Instalación de fontanería (agua y desagües)", "pa", 650),
  R("electricidad", /electricidad|electric[ao]\b|cableado/, "Instalación eléctrica", "pa", 450),
  R("cuadro", /cuadro (electrico|de luz|general)/, "Cuadro eléctrico nuevo", "ud", 380),
  R("enchufe", /enchufe|toma de corriente|tomas de corriente/, "Punto de enchufe", "ud", 60),
  R("luz", /puntos? de luz|interruptor/, "Punto de luz con interruptor", "ud", 65),
  R("foco", /foco|\bleds?\b|downlight/, "Foco LED empotrado", "ud", 35),
  R("radiador", /radiador/, "Radiador instalado", "ud", 280),
  R("caldera", /caldera/, "Caldera de condensación instalada", "ud", 1900),
  R("termo", /\btermo\b|calentador/, "Termo eléctrico instalado", "ud", 350),
  R("aire", /aire acondicionado|\bsplit|aire y calor/, "Aire acondicionado (split) instalado", "ud", 950),
  R("suelo-radiante", /suelo radiante/, "Suelo radiante", "m²", 65, "suelo"),
  R("gas", /instalacion de gas|\bgas\b/, "Instalación de gas", "pa", 450),
  R("extractor", /extractor|ventilacion/, "Extractor de baño instalado", "ud", 90),

  R("imper", /impermeabiliz/, "Impermeabilización", "m²", 32, "suelo"),
  R("solera", /solera|hormigon/, "Solera de hormigón", "m²", 30, "suelo"),
  R("nivelado", /nivelar|autonivelante|recrecido/, "Nivelado de suelo", "m²", 14, "suelo"),
  R("solado", /\bsolar\b|solado|embaldos|\bsuelos?\b|pavimento|gres|porcelanico|baldosa/, "Solado con gres porcelánico", "m²", 45, "suelo"),
  R("tarima", /tarima|parquet|parque\b|laminado/, "Tarima flotante con rodapié", "m²", 30, "suelo"),
  R("vinilico", /vinilic|\bpvc\b.*suelo|suelo.*\bpvc\b/, "Suelo vinílico", "m²", 32, "suelo"),
  R("microcemento", /microcemento/, "Microcemento", "m²", 75, "suelo"),
  R("acuchillado", /acuchill|barnizar/, "Acuchillado y barnizado de parquet", "m²", 16, "suelo"),
  R("rodapie", /rodapie/, "Rodapié", "ml", 8),
  R("alicatado", /alicat|azulej/, "Alicatado de paredes", "m²", 42, "pared"),

  R("plato", /plato de ducha|\bducha\b/, "Plato de ducha con grifería instalado", "ud", 480),
  R("mampara", /mampara/, "Mampara de ducha instalada", "ud", 380),
  R("banera", /banera/, "Bañera con grifería instalada", "ud", 480),
  R("inodoro", /inodoro|vater|\bwc\b|sanitarios/, "Inodoro instalado", "ud", 260),
  R("lavabo", /lavabo|mueble de bano/, "Mueble de lavabo con grifo instalado", "ud", 380),
  R("bide", /\bbidet?\b/, "Bidé instalado", "ud", 220),
  R("toallero", /toallero/, "Radiador toallero instalado", "ud", 220),

  R("muebles-cocina", /muebles? (de|para) (la )?cocina|muebles (altos|bajos)/, "Muebles de cocina montados", "ml", 380),
  R("encimera", /encimera/, "Encimera instalada", "ml", 180),
  R("fregadero", /fregadero/, "Fregadero con grifo instalado", "ud", 260),
  R("electrodomesticos", /electrodomestic|\bhorno\b|vitroceramica|\bplaca de induccion|campana|lavavajillas/, "Montaje de electrodomésticos", "ud", 60),

  R("pinta-puerta", /(pint|lac(ar|ado)|barniz)\w* .*(puerta|ventana)/, "Pintado o lacado de puertas y ventanas", "ud", 90),
  R("puerta-calle", /puerta (de (la )?(calle|entrada)|blindada|acorazada|de seguridad)/, "Puerta de entrada de seguridad instalada", "ud", 1100),
  R("puerta", /puerta/, "Puerta interior instalada", "ud", 290),
  R("ventana", /ventana|balconera/, "Ventana con doble cristal instalada", "ud", 480),
  R("persiana", /persiana/, "Persiana instalada", "ud", 150),
  R("armario", /armario/, "Armario empotrado", "ud", 950),
  R("escalera", /escalera/, "Revestimiento de escalera", "pa", 900),
  R("barandilla", /barandilla/, "Barandilla", "ml", 160),

  R("tejado", /tejado|cubierta|\btejas?\b|goteras?/, "Reparación de tejado", "m²", 65),
  R("fachada", /fachada/, "Reparación y pintura de fachada", "m²", 28),
  R("andamio", /andamio/, "Alquiler y montaje de andamio", "pa", 700),
  R("pintura", /\bpint(ar|ado|o|a|e|amos|ura|en)\b/, "Pintura plástica", "m²", 5.5, "pintura"),
  R("techo-pintura", /pint\w* (el |los )?techos?\b/, "Pintura plástica en techos", "m²", 6, "suelo"),

  R("escombros", /escombro|contenedor|\bsaca/, "Retirada de escombros", "pa", 280),
  R("limpieza", /limpieza|limpiar/, "Limpieza final de obra", "pa", 150),
];
const PORID = new Map(REGLAS.map((r) => [r.id, r]));
const ORDEN = new Map(REGLAS.map((r, i) => [r.id, i]));

/** Si aparece la primera, la segunda sobra: "puerta blindada" no es además una puerta interior. */
const TAPA: [string, string][] = [
  ["puerta-calle", "puerta"], ["techo-pintura", "pintura"], ["suelo-radiante", "solado"], ["tarima", "solado"], ["vinilico", "solado"], ["microcemento", "solado"], ["acuchillado", "tarima"], ["acuchillado", "solado"],
  ["nivelado", "solado"], ["solera", "solado"], ["q-gotele", "pintura"], ["q-gotele", "alisado"], ["toallero", "radiador"], ["mampara", "plato"], ["pintura", "alicatado"], ["pintura", "solado"], ["fachada", "pintura"], ["q-techo", "techo"], ["alicatado", "solado"], ["trasdosado", "tabique"], ["imper", "solado"], ["imper", "tejado"], ["imper", "plato"], ["pinta-puerta", "pintura"], ["pinta-puerta", "puerta"], ["pinta-puerta", "puerta-calle"], ["pinta-puerta", "ventana"], ["pinta-puerta", "acuchillado"], ["q-cocina", "muebles-cocina"], ["encimera", "muebles-cocina"], ["fontaneria", "solado"], ["cuadro", "electricidad"],
];

const ZONAS: { id: string; re: RegExp; nombre: string; m2: number }[] = [
  { id: "bano", re: /\b(bano|banos|aseo|aseos|cuarto de bano)\b/, nombre: "baño", m2: 5 },
  { id: "cocina", re: /\bcocinas?\b/, nombre: "cocina", m2: 9 },
  { id: "vivienda", re: /\b(piso|casa|vivienda|apartamento|chalet|estudio|duplex|local|oficina|nave|atico)s?\b/, nombre: "vivienda", m2: 80 },
  { id: "salon", re: /\b(salon|comedor|sala)\b/, nombre: "salón", m2: 20 },
  { id: "habitacion", re: /\b(habitacion|habitaciones|dormitorios?|cuartos?)\b/, nombre: "habitación", m2: 12 },
  { id: "pasillo", re: /\b(pasillo|recibidor|entrada)\b/, nombre: "pasillo", m2: 7 },
  { id: "exterior", re: /\b(terraza|azotea|patio|balcon|garaje|jardin)s?\b/, nombre: "exterior", m2: 15 },
];

const PAQUETES: Record<string, string[]> = {
  bano: ["q-sanitarios", "q-banera", "q-pared", "q-suelo", "fontaneria", "electricidad", "techo", "solado", "alicatado", "plato", "mampara", "inodoro", "lavabo", "escombros", "limpieza"],
  cocina: ["q-cocina", "q-pared", "q-suelo", "fontaneria", "electricidad", "techo", "solado", "alicatado", "muebles-cocina", "encimera", "fregadero", "electrodomesticos", "escombros", "limpieza"],
  vivienda: ["q-suelo", "electricidad", "cuadro", "fontaneria", "tarima", "puerta", "pintura", "escombros", "limpieza"],
  salon: ["q-suelo", "electricidad", "tarima", "pintura", "escombros", "limpieza"],
  habitacion: ["q-suelo", "electricidad", "tarima", "pintura", "escombros", "limpieza"],
};

const QUITAR = /\b(quit|retir|pic(ar|ado|amos|a)\b|demol|tirar|desmont|arranc|levantar (el )?(suelo|pavimento|parquet)|levantado|derrib|eliminar)/;
const CAMBIAR = /\b(cambi|sustitu|renov|reemplaz)/;
const PONER = /\b(pon|coloc|instal|mont|hac|hag|constru|alicat|pint|solar|solado|anad|aislar|impermeab|repar|arregl|reform|nivel|alis|acuchill|barniz|enfosc|enluc|limpi|baj|cerrar|abrir|abr|hay que|lleva|incluy|suministr)/;
const REFORMA = /\b(reform|rehabilit)/;
const NEGAR = /^\s*(sin|no|ni|excepto|salvo|menos|manten|conserv|respet|dejando|dejar|aprovech)/;
const CLIENTE = /(cliente|propietari[oa]|duen[oa]) (\w+ )?(pone|trae|compra|aporta|suministra)|(por cuenta|a cargo) del (cliente|propietario)|pone el cliente/;

const NUMEROS: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20 };
const llano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const norma = (s: string) => llano(s).replace(/m²/g, "m2").replace(/\b[a-z]+\b/g, (w) => (w in NUMEROS ? String(NUMEROS[w]) : w)).replace(/\s+/g, " ").trim();
const redondo = (n: number) => (n >= 10 ? Math.round(n) : Math.round(n * 2) / 2);
const M2 = /(\d+(?:\.\d+)?) ?(m2|metros cuadrados|metros|mts?2?|m)\b/;
const LARGO = /(\d+(?:\.\d+)?) ?(?:m|metros?)? ?(?:x|por) ?(\d+(?:\.\d+)?)(?: ?(?:m|metros?)\b)?/;

function reglasDe(t: string, accion: Accion): Regla[] {
  // "Muebles de cocina" o "puerta del baño" no deben arrastrar otras reglas por la palabra de la zona
  const ids = new Set(REGLAS.filter((r) => {
    if (!r.re.test(t)) return false;
    if (r.solo === "quitar") return accion !== "poner";
    return accion !== "quitar" || r.id === "q-gotele" || r.id === "escombros";
  }).map((r) => r.id));
  for (const [a, b] of TAPA) if (ids.has(a)) ids.delete(b);
  // "cambiar bañera por plato de ducha": se quita lo primero y se pone lo segundo
  const por = accion === "cambiar" ? t.split(/ por | a /) : [];
  if (por.length === 2 && REGLAS.some((r) => r.re.test(por[1]) && ids.has(r.id))) {
    return [...reglasDe(por[0], "quitar"), ...reglasDe(por[1], "poner")];
  }
  if (ids.has("q-banera") && ids.has("banera") && ids.has("plato")) ids.delete("banera");
  return REGLAS.filter((r) => ids.has(r.id));
}

/** Trabajos que solo pueden ser de un baño o de una cocina, y los que ya cuenta la reforma de toda la casa. */
const DE_BANO = ["q-sanitarios", "q-banera", "plato", "mampara", "banera", "inodoro", "lavabo", "bide", "toallero", "extractor"];
const DE_COCINA = ["q-cocina", "muebles-cocina", "encimera", "fregadero", "electrodomesticos"];
const DE_CASA = ["fontaneria", "electricidad", "escombros", "limpieza"];

type Zona = { id: string; nombre: string; m2: number; lados?: [number, number]; dicha: boolean; veces: number; suelo?: number };
type Linea = { regla: Regla; zona: Zona | null; cantidad: number | null; precio: number | null; explicita: boolean };

function medir(m: Medida, z: Zona, alto: number) {
  if (m === "suelo") return z.suelo ?? z.m2;
  const perimetro = z.lados ? 2 * (z.lados[0] + z.lados[1]) : 4.2 * Math.sqrt(z.m2);
  if (m === "pared") return z.id === "cocina" ? z.m2 * 1.2 : perimetro * alto - 1.6;
  // En una vivienda con tabiques hay unas tres veces los metros de suelo entre paredes y techos
  return z.id === "vivienda" ? z.m2 * 3 : perimetro * alto + z.m2;
}

export function generarPartidas(descripcion: string, tarifas: Tarifa[] = []): Resultado {
  const texto = descripcion.normalize("NFC").replace(/(\d)\.(\d{3})(?!\d)/g, "$1$2").replace(/(\d),(\d)/g, "$1.$2").replace(/:/g, ",");
  const lineas: Linea[] = [];
  const fuera: { id: string; zona: Zona | null }[] = [];
  const sinEntender: string[] = [];
  const avisos: string[] = [];
  const zonas: Zona[] = [];
  let zona: Zona | null = null;
  let alto = 2.5;

  const meter = (regla: Regla, cantidad: number | null, precio: number | null, explicita: boolean) => {
    const suya = DE_BANO.includes(regla.id) ? "bano" : DE_COCINA.includes(regla.id) ? "cocina" : null;
    const donde = (suya && zona?.id !== suya && zonas.find((z) => z.id === suya)) || zona;
    const ya = lineas.find((l) => l.regla.id === regla.id && (l.zona === donde || !l.zona));
    if (ya) {
      if (cantidad !== null && explicita) { if (ya.explicita && ya.cantidad !== null) ya.cantidad += cantidad; else if (regla.id !== "q-sanitarios") { ya.cantidad = cantidad; ya.explicita = true; } }
      if (precio !== null) ya.precio = precio;
      return;
    }
    lineas.push({ regla, zona: donde, cantidad, precio, explicita });
  };

  for (const frase of texto.split(/[;\n]+|\.(?!\d)/)) {
    let accion: Accion = "poner";
    let reformando = false;
    let negando = false;
    let pintando = false;
    const desde = lineas.length;
    // Frase nueva: si se reforma toda la casa, se vuelve a hablar de la casa
    zona = zonas.find((z) => z.id === "vivienda") ?? zona;
    const trozos = frase.replace(/paredes y (los )?techos?|techos? y (las )?paredes/gi, "paredes")
      .split(/(,(?!\d)|\s(?:y|e|ni|con|más|mas|también|tambien|además|ademas|pero|incluyendo|incluido)\s|\s\+\s|(?=\s(?:sin|no|excepto|salvo|menos|manteniendo|conservando)\s))/i);
    for (let i = 0; i < trozos.length; i += 2) {
      const crudo = (trozos[i] ?? "").trim();
      const nexo = llano(trozos[i - 1] ?? "").trim();
      let t = norma(crudo);
      if (!/[a-z]/.test(t)) continue;
      if (pintando && nexo === "y" && /^(las|los) /.test(t)) t = `pintar ${t}`;
      if (CLIENTE.test(t)) { avisos.push(`«${crudo}»: revisa que esos precios sean solo de colocación.`); continue; }

      const altura = t.match(/(\d+(?:\.\d+)?) ?(?:m|metros?)? de (?:alto|altura)|altura (?:de )?(\d+(?:\.\d+)?)/);
      if (altura) { const h = Number(altura[1] ?? altura[2]); if (h >= 2 && h <= 6) alto = h; t = t.replace(altura[0], " "); }
      const dicho = t.match(/(?:\ba |\bpor |\bson )?(\d+(?:\.\d+)?) ?(?:€|euros?)(?: ?(?:\/|el |por |cada )? ?(?:m2|metro|ud|unidad|1))?/);
      if (dicho) t = t.replace(dicho[0], " ");

      const verbo = QUITAR.test(t) ? "quitar" : CAMBIAR.test(t) ? "cambiar" : PONER.test(t) ? "poner" : null;
      negando = NEGAR.test(t) || nexo === "ni" || (negando && !verbo && nexo === "y");
      if (verbo) { accion = verbo; reformando = REFORMA.test(t) || (reformando && verbo !== "poner"); }
      if (REFORMA.test(t)) reformando = true;
      if (verbo) pintando = /\bpint/.test(t);

      // ¿De qué parte de la casa se habla?
      const sinObjetos = t.replace(/muebles? (de|para) (la )?cocina|mueble de bano|puertas? de (la )?(entrada|calle)|extractor de bano/g, "");
      const z = ZONAS.find((x) => x.re.test(sinObjetos));
      const medidas = t.match(LARGO);
      const lados = medidas && Number(medidas[1]) <= 40 && Number(medidas[2]) <= 40 ? ([Number(medidas[1]), Number(medidas[2])] as [number, number]) : undefined;
      const m2 = t.match(M2);
      const superficie = lados ? lados[0] * lados[1] : m2 ? Number(m2[1]) : null;
      const dondeZona = z ? sinObjetos.search(z.re) : -1;
      const deLaZona = !!z && superficie !== null && (reformando || t.search(lados ? LARGO : M2) > t.search(z.re));
      let paquete = false;
      if (z && !negando) {
        const veces = Number(sinObjetos.slice(0, dondeZona).match(/(\d+) (?:\w+ )?$/)?.[1] ?? 1);
        const conocida = zonas.find((x) => x.id === z.id);
        if (conocida && !deLaZona) zona = conocida;
        else {
          zona = { id: z.id, nombre: z.id === "vivienda" ? sinObjetos.match(z.re)![1] : z.nombre, m2: deLaZona && superficie ? superficie : z.m2, lados: deLaZona ? lados : undefined, dicha: deLaZona, veces: Math.min(Math.max(veces, 1), 20) };
          zonas.push(zona);
        }
        // "Quitar azulejos de suelo y paredes de un aseo": lo dicho antes en la frase es de ese aseo
        for (const l of lineas.slice(desde)) l.zona ??= zona;
        paquete = reformando && z.id in PAQUETES;
      } else if (zona && !zona.dicha && superficie !== null && !negando && /^(de |son |mide |tiene |unos |con )?(unos )?\d/.test(t) && !reglasDe(t, accion).length) {
        // "Reforma de baño, 5 m²"
        Object.assign(zona, { m2: superficie, lados, dicha: true });
        continue;
      }
      // "Reparar el tejado, unos 12 m²"
      if (!z && superficie !== null && !verbo && !reglasDe(t, accion).length) {
        const sueltas = lineas.slice(desde).filter((l) => l.regla.ud === "m²" && l.cantidad === null);
        if (sueltas.length) { for (const l of sueltas) { l.cantidad = superficie; l.explicita = true; } continue; }
      }

      const reglas = reglasDe(z && (z.id === "bano" || z.id === "cocina") ? sinObjetos.replace(z.re, " ") + (sinObjetos === t ? "" : ` ${t}`) : t, accion);
      if (negando) { for (const a of ["quitar", "poner"] as const) reglasDe(t, a).forEach((r) => {
        // "…y pintar el pasillo. Sin falso techo": si en la última zona no lo hay, se quita de donde esté
        fuera.push({ id: r.id, zona: lineas.some((l) => l.regla.id === r.id && l.zona === zona) ? zona : null });
      }); continue; }
      if (paquete && zona) for (const id of PAQUETES[zona.id]) meter(PORID.get(id)!, null, null, false);

      for (const r of reglas) {
        let cantidad: number | null = null;
        if (r.ud === "ud") {
          const antes = t.slice(0, t.search(r.re)).match(/(\d+) (?!m2|m\b|x |metros)(?:[a-z]+ ){0,2}$/);
          if (antes) cantidad = Number(antes[1]);
        } else if (superficie !== null && !deLaZona && r.ud !== "pa") {
          cantidad = superficie;
          // "un tabique de 4 metros" son metros de largo
          if (!lados && m2 && !/2|cuadrados/.test(m2[2]) && /tabique/.test(r.id)) cantidad *= alto;
        }
        // Cada sanitario que se cambia es un desmontaje más
        if (r.id === "q-sanitarios" && !paquete && cantidad === null && !lineas.some((l) => l.regla.id === r.id && l.cantidad === null)) cantidad = 1;
        meter(r, cantidad, dicho && reglas.length === 1 ? Number(dicho[1]) : null, cantidad !== null);
      }
      // Si dicen bañera, no va plato de ducha ni mampara
      if (reglas.some((r) => r.id === "banera") && !reglas.some((r) => r.id === "plato")) fuera.push({ id: "plato", zona }, { id: "mampara", zona });
      if (!reglas.length && !paquete && !z && (verbo || superficie !== null || /\d/.test(t)) && t.split(" ").length > 1) sinEntender.push(crudo);
    }
  }

  // Los precios propios mandan: se busca en los presupuestos anteriores la misma partida y la misma unidad
  const propios = new Map<string, number>();
  for (const x of tarifas) {
    const t = norma(x.concept.replace(/ \([^()]+\)$/, ""));
    const r = REGLAS.find((y) => norma(y.concepto.replace(/ \([^()]+\)$/, "")) === t) ?? (() => { const rs = reglasDe(t, QUITAR.test(t) ? "quitar" : "poner"); return rs.length === 1 ? rs[0] : undefined; })();
    // Un precio orientativo guardado sin tocar sigue siendo orientativo, y una partida alzada
    // (instalaciones, limpieza) depende del tamaño de aquella obra: ninguno vale como precio propio
    if (r && (r.ud === "pa" || r.precio === x.price)) continue;
    const k = r && `${r.id}|${x.unit}`;
    if (k && x.price > 0 && !propios.has(k)) propios.set(k, x.price);
  }

  let quedan = lineas.filter((l) => !fuera.some((f) => f.id === l.regla.id && (!f.zona || !l.zona || f.zona === l.zona)));
  // En una reforma de toda la casa, las instalaciones y la limpieza ya van contadas una vez
  const casa = zonas.find((z) => z.id === "vivienda" && lineas.some((l) => l.zona === z && l.regla.id === "electricidad"));
  if (casa) {
    quedan = quedan.filter((l) => l.explicita || !l.zona || l.zona === casa || !DE_CASA.includes(l.regla.id));
    casa.suelo = Math.max(casa.m2 * 0.3, casa.m2 - zonas.filter((z) => z.id === "bano" || z.id === "cocina").reduce((s, z) => s + z.m2 * z.veces, 0));
  }
  if (fuera.some((f) => f.id === "electricidad")) quedan = quedan.filter((l) => l.explicita || l.regla.id !== "cuadro");
  const sinTechos = fuera.some((f) => f.id === "techo-pintura");
  const variasZonas = new Set(quedan.map((l) => l.zona)).size > 1;
  const partidas = quedan
    .sort((a, b) => ORDEN.get(a.regla.id)! - ORDEN.get(b.regla.id)!)
    .map((l): Propuesta => {
      const { regla: r, zona: z } = l;
      let q = l.cantidad;
      let base = r.precio;
      if (q === null) {
        const veces = z?.veces ?? 1;
        if (r.medida && z) q = Math.max(1, redondo(medir(r.medida, z, alto) - (sinTechos && r.id === "pintura" ? z.m2 : 0))) * veces;
        else if (r.ud === "ml" && z?.id === "cocina") q = Math.max(3, redondo(Math.sqrt(z.m2) * 1.6)) * veces;
        else if (r.id === "q-sanitarios" && z?.id === "bano") q = 2 * veces;
        else if (r.id === "electrodomesticos") q = 3 * veces;
        else if (r.id === "puerta" && z?.id === "vivienda" && !l.explicita) q = Math.max(3, Math.round(z.m2 / 14));
        else if (r.ud === "m²" || r.ud === "ml") q = null;
        else q = veces;
        // Las instalaciones de una vivienda entera dependen de sus metros
        if (r.ud === "pa" && z && z.id !== "bano" && z.id !== "cocina") {
          if (r.id === "electricidad") base = Math.max(300, Math.round(z.m2 * 32 / 10) * 10);
          if (r.id === "fontaneria") base = Math.max(650, Math.round(z.m2 * 22 / 10) * 10);
          if (r.id === "escombros") base = Math.max(180, Math.round(z.m2 * 9 / 10) * 10);
          if (r.id === "limpieza") base = Math.max(100, Math.round(z.m2 * 4 / 10) * 10);
        }
      }
      const propio = propios.get(`${r.id}|${r.ud}`);
      return {
        concept: r.concepto + (variasZonas && z ? ` (${z.nombre})` : ""),
        unit: r.ud, quantity: q === null ? null : Math.min(q, 100_000),
        price: l.precio ?? propio ?? base,
        precio: l.precio !== null ? "dicho" : propio !== undefined ? "tuyo" : "orientativo",
        cantidad: q === null ? "falta" : l.cantidad === null && r.ud !== "pa" ? "calculada" : "dicha",
      };
    });

  for (const s of sinEntender) partidas.push({ concept: s[0].toUpperCase() + s.slice(1, 300), unit: "ud", quantity: 1, price: null, precio: "falta", cantidad: "calculada" });
  for (const z of zonas) if (!z.dicha && quedan.some((l) => l.zona === z && l.regla.medida && l.cantidad === null)) avisos.push(`No has dicho cuánto mide (${z.nombre}). He puesto ${z.m2} m²: escríbelo y vuelve a generar.`);
  const principal = zonas[0];
  const titulo = partidas.length ? (principal && REFORMA.test(llano(descripcion)) ? `Reforma de ${zonas.map((z) => (z.veces > 1 ? `${z.veces} ${z.nombre}s`.replace("habitacións", "habitaciones") : z.nombre)).filter((x, i, a) => a.indexOf(x) === i).slice(0, 3).join(", ").replace(/, ([^,]*)$/, " y $1")}` : partidas.length === 1 ? partidas[0].concept : `${partidas[0].concept} y otros trabajos`) : "";
  return { titulo, partidas, sinEntender, avisos: [...new Set(avisos)] };
}
