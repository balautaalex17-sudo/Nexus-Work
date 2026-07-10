import type { TheoryEntry } from "../types";

// The full A1–C2 SPANISH grammar syllabus (Learn · Teoría), the Spanish
// counterpart of the English THEORY_ENTRIES and the French FR_THEORY_ENTRIES.
// Same shape; every entry carries language: "es" so the registry only ever shows
// it to a Spanish learner. Ids are "es-*"-namespaced (globally unique) and
// cross-links resolve within Spanish only. Metalanguage is Spanish — the
// notebook explains Spanish grammar in Spanish, exactly as the English notebook
// explains English in English. Light markdown only (paragraphs, **bold**,
// *italic*, `code`, "- " lists); NEVER raw HTML (isSafeEntry /
// scripts/check-theory.mjs enforce this). Authored from a standard A1→C2
// Spanish curriculum; flagged for a native-speaker proofread before the jury.

export const ES_THEORY_ENTRIES: TheoryEntry[] = [
  {
    "id": "es-presente-de-indicativo-regular",
    "topic": "tenses",
    "level": "A1",
    "language": "es",
    "title": "El presente de indicativo de los verbos regulares",
    "summary": "Los verbos regulares en español se dividen en tres grupos (-ar, -er, -ir) y cada grupo tiene sus propias terminaciones en presente.",
    "body": "En español, los verbos se clasifican en tres grupos según su terminación en el infinitivo: `-ar`, `-er`, `-ir`. Los verbos **regulares** siguen un patrón fijo en presente.\n\nVerbos en `-ar` (como *hablar*): `hablo, hablas, habla, hablamos, habláis, hablan`.\n\nVerbos en `-er` (como *comer*): `como, comes, come, comemos, coméis, comen`.\n\nVerbos en `-ir` (como *vivir*): `vivo, vives, vive, vivimos, vivís, viven`.\n\nPara conjugar, se quita la terminación del infinitivo y se añade la terminación correspondiente a cada persona. El presente se usa para hablar de acciones habituales, verdades generales y, a veces, del futuro cercano.",
    "examples": [
      "Yo trabajo en una oficina y como a la una.",
      "Ellos viven en Barcelona.",
      "¿Estudias español todos los días?"
    ],
    "related": [
      "es-pronombres-personales",
      "es-presente-de-indicativo-irregular",
      "es-verbos-reflexivos"
    ]
  },
  {
    "id": "es-pronombres-personales",
    "topic": "pronouns",
    "level": "A1",
    "language": "es",
    "title": "Los pronombres personales de sujeto",
    "summary": "Los pronombres personales de sujeto (yo, tú, él, ella...) indican quién realiza la acción del verbo. En español, muchas veces no son necesarios porque el verbo ya indica la persona.",
    "body": "En español, los **pronombres personales de sujeto** son: `yo`, `tú`, `él`, `ella`, `usted`, `nosotros/nosotras`, `vosotros/vosotras`, `ellos/ellas`, `ustedes`.\n\nEstos pronombres indican quién hace la acción. `Tú` es informal y `usted` es formal; los dos significan \"you\" en inglés. En España se usa `vosotros` para el plural informal, pero en América Latina normalmente se usa `ustedes` para todos los casos en plural.\n\nUna diferencia importante con otras lenguas: en español, el pronombre de sujeto muchas veces **se omite**, porque la terminación del verbo ya dice quién habla. No es necesario decir *yo hablo*; basta con decir *hablo*.\n\n- *Tú vives en Madrid. (Vives en Madrid.)*\n- *Ella trabaja mucho. (Trabaja mucho.)*",
    "examples": [
      "Yo estudio español todos los días.",
      "¿Tú vives cerca de la universidad?",
      "Nosotros somos de Chile."
    ],
    "related": [
      "es-presente-de-indicativo-regular",
      "es-verbos-ser-y-estar",
      "es-verbos-reflexivos"
    ]
  },
  {
    "id": "es-genero-de-los-sustantivos",
    "topic": "nouns",
    "level": "A1",
    "language": "es",
    "title": "El género de los sustantivos",
    "summary": "En español, todos los sustantivos tienen género: masculino o femenino. Normalmente las palabras terminadas en -o son masculinas y las terminadas en -a son femeninas, pero hay excepciones.",
    "body": "En español, cada sustantivo tiene un **género**: masculino o femenino. No existe un género neutro para las cosas, como en inglés.\n\nUna regla general, no siempre exacta: las palabras terminadas en `-o` suelen ser masculinas, como *el libro* o *el chico*. Las palabras terminadas en `-a` suelen ser femeninas, como *la casa* o *la chica*.\n\nPero hay excepciones. *El día* es masculino aunque termina en -a, y *la mano* es femenina aunque termina en -o. Las palabras terminadas en `-ción`, `-sión` o `-dad` son casi siempre femeninas: *la información*, *la ciudad*.\n\nPara las personas, el género normalmente corresponde al sexo: *el hombre / la mujer*, *el niño / la niña*. Es buena idea aprender el artículo junto con cada sustantivo nuevo.",
    "examples": [
      "El profesor es simpático y la profesora también.",
      "La ciudad tiene muchos parques bonitos.",
      "El día empieza a las siete de la mañana."
    ],
    "related": [
      "es-articulos-definidos-e-indefinidos",
      "es-plural-de-los-sustantivos",
      "es-concordancia-de-los-adjetivos"
    ]
  },
  {
    "id": "es-plural-de-los-sustantivos",
    "topic": "nouns",
    "level": "A1",
    "language": "es",
    "title": "El plural de los sustantivos",
    "summary": "Para formar el plural en español, normalmente se añade -s o -es al final del sustantivo, según cómo termine la palabra.",
    "body": "Formar el plural en español es bastante sencillo si se sigue una regla básica.\n\nSi el sustantivo termina en **vocal** (a, e, i, o, u), se añade `-s`: *casa → casas*, *coche → coches*, *libro → libros*.\n\nSi el sustantivo termina en **consonante**, se añade `-es`: *ciudad → ciudades*, *profesor → profesores*, *papel → papeles*.\n\nSi el sustantivo termina en `-z`, la `z` cambia a `c` antes de añadir `-es`: *lápiz → lápices*, *vez → veces*.\n\nEl artículo también cambia en plural: `el → los`, `la → las`, `un → unos`, `una → unas`. El plural debe concordar con el sustantivo y con el adjetivo que lo acompaña.",
    "examples": [
      "Tengo dos hermanos y una hermana.",
      "Los estudiantes leen libros interesantes.",
      "Hay muchas ciudades bonitas en España."
    ],
    "related": [
      "es-genero-de-los-sustantivos",
      "es-articulos-definidos-e-indefinidos",
      "es-concordancia-de-los-adjetivos"
    ]
  },
  {
    "id": "es-dias-meses-y-fechas",
    "topic": "nouns",
    "level": "A1",
    "language": "es",
    "title": "Los días de la semana, los meses y las fechas",
    "summary": "Los días de la semana y los meses del año se escriben con minúscula en español, y las fechas se expresan con una estructura sencilla y fija.",
    "body": "En español, los **días de la semana** son: `lunes, martes, miércoles, jueves, viernes, sábado, domingo`. Los **meses del año** son: `enero, febrero, marzo, abril, mayo, junio, julio, agosto, septiembre, octubre, noviembre, diciembre`.\n\nA diferencia del inglés, los días y los meses se escriben con **letra minúscula**, no con mayúscula: *lunes*, no *Lunes*.\n\nPara decir la fecha se usa la estructura: *el + número + de + mes*. Por ejemplo: *el cinco de mayo*, *el primero de enero* (para el día 1 se usa *primero*).\n\nPara preguntar la fecha se dice: *¿Qué día es hoy?* o *¿A qué fecha estamos?* Para preguntar el día de la semana: *¿Qué día de la semana es?*",
    "examples": [
      "Hoy es martes, tres de octubre.",
      "Mi cumpleaños es el veinte de junio.",
      "Los sábados no trabajo."
    ],
    "related": [
      "es-los-numeros",
      "es-plural-de-los-sustantivos",
      "es-saludos-y-presentaciones"
    ]
  },
  {
    "id": "es-articulos-definidos-e-indefinidos",
    "topic": "articles",
    "level": "A1",
    "language": "es",
    "title": "Los artículos definidos e indefinidos",
    "summary": "Los artículos definidos (el, la, los, las) señalan algo concreto y conocido, y los artículos indefinidos (un, una, unos, unas) señalan algo no específico. Concuerdan en género y número con el sustantivo.",
    "body": "En español, casi siempre ponemos un **artículo** delante del sustantivo.\n\nLos **artículos definidos** señalan una persona o cosa concreta, ya conocida: `el` (masculino singular), `la` (femenino singular), `los` (masculino plural), `las` (femenino plural).\n\n- *El profesor habla. La mesa es grande. Los niños juegan.*\n\nLos **artículos indefinidos** señalan algo no específico o no identificado todavía: `un`, `una`, `unos`, `unas`.\n\n- *Tengo un gato. Ella compra una falda. Hay unos libros en la mesa.*\n\nEl artículo siempre concuerda en **género** y **número** con el sustantivo que acompaña, por eso conviene aprender el género de cada palabra nueva desde el principio.",
    "examples": [
      "El libro está sobre la mesa.",
      "Compré una camisa nueva ayer.",
      "Los estudiantes llegan a las nueve."
    ],
    "related": [
      "es-genero-de-los-sustantivos",
      "es-plural-de-los-sustantivos",
      "es-concordancia-de-los-adjetivos"
    ]
  },
  {
    "id": "es-los-numeros",
    "topic": "quantifiers",
    "level": "A1",
    "language": "es",
    "title": "Los números en español",
    "summary": "Los números del 0 al 100 en español siguen un patrón regular a partir del dieciséis, y se usan para contar, dar la edad y decir precios.",
    "body": "Los números básicos del 0 al 10 son: `cero, uno, dos, tres, cuatro, cinco, seis, siete, ocho, nueve, diez`.\n\nDel 11 al 15 tienen formas especiales: `once, doce, trece, catorce, quince`. A partir del 16, el patrón es más regular: `dieciséis, diecisiete, dieciocho, diecinueve, veinte`.\n\nDel 21 al 29 se escriben normalmente en una sola palabra: `veintiuno, veintidós, veintitrés`... A partir del 30, se usa `y`: `treinta y uno, treinta y dos`, hasta `noventa y nueve`. Después viene `cien`.\n\nLos números se usan mucho para dar la edad (con el verbo `tener`), decir la hora, contar objetos y hablar de precios en la tienda.",
    "examples": [
      "Tengo veintitrés años.",
      "Este libro cuesta quince euros.",
      "Hay treinta y dos estudiantes en la clase."
    ],
    "related": [
      "es-verbos-tener-ir-hacer",
      "es-dias-meses-y-fechas",
      "es-articulos-definidos-e-indefinidos"
    ]
  },
  {
    "id": "es-concordancia-de-los-adjetivos",
    "topic": "adjectives",
    "level": "A1",
    "language": "es",
    "title": "La concordancia de los adjetivos",
    "summary": "En español, el adjetivo concuerda en género y número con el sustantivo que describe: cambia su terminación según sea masculino, femenino, singular o plural.",
    "body": "En español, el **adjetivo** siempre concuerda con el sustantivo en **género** (masculino/femenino) y en **número** (singular/plural).\n\nMuchos adjetivos terminan en `-o` en masculino y cambian a `-a` en femenino: *alto/alta*, *bonito/bonita*, *simpático/simpática*.\n\n- *El chico es alto. La chica es alta.*\n\nOtros adjetivos terminan en `-e` o en consonante y no cambian entre masculino y femenino, solo entre singular y plural: *inteligente/inteligentes*, *fácil/fáciles*.\n\nPara el plural se sigue la misma regla que con los sustantivos: `-s` después de vocal y `-es` después de consonante.\n\nNormalmente el adjetivo va **después** del sustantivo en español, al contrario que en inglés: *una casa grande*, no *una grande casa*.",
    "examples": [
      "Mi hermano es alto y mi hermana también es alta.",
      "Los libros nuevos están en la mesa.",
      "Esta ciudad es muy interesante."
    ],
    "related": [
      "es-genero-de-los-sustantivos",
      "es-plural-de-los-sustantivos",
      "es-las-nacionalidades"
    ]
  },
  {
    "id": "es-las-nacionalidades",
    "topic": "adjectives",
    "level": "A1",
    "language": "es",
    "title": "Las nacionalidades",
    "summary": "Los adjetivos de nacionalidad concuerdan en género y número con la persona, y muchos se forman añadiendo -a para el femenino o cambiando la terminación.",
    "body": "Los adjetivos de **nacionalidad** funcionan como cualquier otro adjetivo: concuerdan en género y número con la persona que describen, y normalmente van con el verbo `ser`.\n\nMuchas nacionalidades terminan en `-o` en masculino y cambian a `-a` en femenino: *mexicano/mexicana*, *italiano/italiana*, *chino/china*.\n\nOtras terminan en consonante en masculino y añaden `-a` para el femenino: *español/española*, *francés/francesa*, *alemán/alemana* (aquí también se pierde el acento en femenino y plural: *francesa*, *franceses*).\n\nAlgunas nacionalidades no cambian entre masculino y femenino, solo en plural: *canadiense/canadienses*, *estadounidense/estadounidenses*.\n\nLas nacionalidades se escriben con **letra minúscula** en español, a diferencia del inglés.",
    "examples": [
      "Mi amigo es japonés y su esposa es japonesa también.",
      "Somos españoles, pero vivimos en Alemania.",
      "¿De dónde eres? Soy colombiana."
    ],
    "related": [
      "es-concordancia-de-los-adjetivos",
      "es-verbos-ser-y-estar",
      "es-articulos-definidos-e-indefinidos"
    ]
  },
  {
    "id": "es-preposiciones-basicos",
    "topic": "prepositions",
    "level": "A1",
    "language": "es",
    "title": "Las preposiciones básicas: en, de, con, a, para",
    "summary": "Las preposiciones en, de, con, a y para conectan palabras en la oración y expresan lugar, origen, compañía, dirección o propósito.",
    "body": "Las **preposiciones** son palabras cortas que conectan otras palabras en la oración y explican relaciones de lugar, tiempo o propósito.\n\n`En` indica lugar o tiempo: *Vivo en Madrid. Trabajo en la mañana.*\n\n`De` indica origen, posesión o material: *Soy de México. Es el libro de Ana.*\n\n`Con` indica compañía o instrumento: *Voy con mis amigos. Escribo con un lápiz.*\n\n`A` indica dirección o destinatario, y también aparece antes de una persona como objeto directo: *Voy a la escuela. Veo a mi hermano.*\n\n`Para` indica propósito, destino o destinatario: *Este regalo es para ti. Estudio para el examen.*\n\nEs importante practicar estas preposiciones con ejemplos, porque muchas veces no se traducen de forma directa desde otras lenguas.",
    "examples": [
      "Vivo en una casa pequeña con mi familia.",
      "Este café es de Colombia.",
      "Salgo para el trabajo a las ocho."
    ],
    "related": [
      "es-pronombres-personales",
      "es-articulos-definidos-e-indefinidos",
      "es-saludos-y-presentaciones"
    ]
  },
  {
    "id": "es-saludos-y-presentaciones",
    "topic": "discourse",
    "level": "A1",
    "language": "es",
    "title": "Saludos y presentaciones",
    "summary": "En español hay saludos formales e informales para diferentes momentos del día, y expresiones fijas para presentarse y preguntar cómo está alguien.",
    "body": "Para saludar en español se usan expresiones diferentes según la hora del día: `Buenos días` (por la mañana), `Buenas tardes` (por la tarde) y `Buenas noches` (por la noche). También se usa `Hola` en cualquier momento, de forma más informal.\n\nPara preguntar cómo está alguien: `¿Cómo estás?` (informal) o `¿Cómo está usted?` (formal). Una respuesta típica es *Bien, gracias, ¿y tú?*.\n\nPara presentarse se usa el verbo `llamarse`: *Me llamo Laura. ¿Cómo te llamas?* También se puede decir simplemente *Soy Laura*.\n\nPara despedirse: `Adiós`, `Hasta luego`, `Hasta mañana` o `Nos vemos`.",
    "examples": [
      "Buenos días, ¿cómo estás?",
      "Me llamo Pedro. Mucho gusto.",
      "Hasta luego, nos vemos mañana."
    ],
    "related": [
      "es-verbos-reflexivos",
      "es-pronombres-personales",
      "es-las-nacionalidades"
    ]
  },
  {
    "id": "es-verbos-reflexivos",
    "topic": "verbs",
    "level": "A1",
    "language": "es",
    "title": "Los verbos reflexivos",
    "summary": "Los verbos reflexivos, como levantarse o llamarse, expresan una acción que la persona hace sobre sí misma y necesitan un pronombre reflexivo (me, te, se...).",
    "body": "Un **verbo reflexivo** expresa una acción que el sujeto hace sobre sí mismo. En español, estos verbos van siempre con un **pronombre reflexivo**: `me, te, se, nos, os, se`.\n\nEl pronombre concuerda con el sujeto: *yo me llamo*, *tú te llamas*, *él se llama*, *nosotros nos llamamos*.\n\nUn ejemplo muy común es `llamarse`, que se usa para decir el nombre: *Me llamo Ana*. Otro ejemplo típico es `levantarse` (to get up): *Me levanto a las siete*.\n\nOtros verbos reflexivos frecuentes son `ducharse` (to shower), `vestirse` (to get dressed) y `acostarse` (to go to bed). El pronombre reflexivo normalmente va **antes** del verbo conjugado.",
    "examples": [
      "Me llamo Carlos y me levanto muy temprano.",
      "¿Cómo te llamas?",
      "Ella se ducha antes de desayunar."
    ],
    "related": [
      "es-pronombres-personales",
      "es-presente-de-indicativo-regular",
      "es-saludos-y-presentaciones"
    ]
  },
  {
    "id": "es-verbos-ser-y-estar",
    "topic": "verbs",
    "level": "A1",
    "language": "es",
    "title": "Los verbos ser y estar",
    "summary": "Ser y estar significan los dos \"to be\" en inglés, pero se usan en situaciones diferentes: ser para características permanentes y estar para estados y lugares.",
    "body": "En español hay dos verbos para \"to be\": `ser` y `estar`. Son irregulares y es muy importante aprender cuándo usar cada uno.\n\nUsamos **ser** para características permanentes: identidad, nacionalidad, profesión, descripción física o de carácter, y la hora.\n\n- *Yo soy estudiante. Ella es alta. Son las tres.*\n\nUsamos **estar** para estados temporales, emociones y ubicación (dónde está algo o alguien).\n\n- *Estoy cansado hoy. La tienda está cerrada. Madrid está en España.*\n\nPresente de `ser`: `soy, eres, es, somos, sois, son`. Presente de `estar`: `estoy, estás, está, estamos, estáis, están`.\n\nUna regla simple: si describe **cómo es algo en general**, usa `ser`; si describe **cómo está algo ahora** o **dónde está**, usa `estar`.",
    "examples": [
      "Mi madre es profesora y hoy está muy ocupada.",
      "El café está caliente.",
      "Somos de Argentina."
    ],
    "related": [
      "es-pronombres-personales",
      "es-presente-de-indicativo-irregular",
      "es-verbos-tener-ir-hacer"
    ]
  },
  {
    "id": "es-verbos-tener-ir-hacer",
    "topic": "verbs",
    "level": "A1",
    "language": "es",
    "title": "Los verbos tener, ir y hacer",
    "summary": "Tener, ir y hacer son tres verbos irregulares muy comunes en español, usados para expresar posesión, edad, movimiento y actividades diarias.",
    "body": "`Tener`, `ir` y `hacer` son verbos irregulares muy frecuentes que se usan todos los días.\n\n**Tener** significa \"to have\". También se usa para decir la edad: *Tengo veinte años* (no *soy veinte años*). Presente: `tengo, tienes, tiene, tenemos, tenéis, tienen`.\n\n**Ir** significa \"to go\" y se usa mucho con la preposición `a`: *Voy a la playa*. También sirve para hablar del futuro cercano: *Voy a estudiar mañana*. Presente: `voy, vas, va, vamos, vais, van`.\n\n**Hacer** significa \"to do\" o \"to make\", y se usa mucho para hablar del clima: *Hace calor. Hace frío*. Presente: `hago, haces, hace, hacemos, hacéis, hacen`.\n\nEstos tres verbos aparecen en muchas expresiones fijas que conviene memorizar bien.",
    "examples": [
      "Tengo dos hermanos y un perro.",
      "Vamos al cine el sábado.",
      "Hago la tarea todas las noches."
    ],
    "related": [
      "es-verbos-ser-y-estar",
      "es-presente-de-indicativo-irregular",
      "es-los-numeros"
    ]
  },
  {
    "id": "es-presente-de-indicativo-irregular",
    "topic": "verbs",
    "level": "A1",
    "language": "es",
    "title": "Verbos irregulares básicos en presente",
    "summary": "Algunos verbos muy usados cambian su raíz en presente, como querer, poder y jugar. Estos cambios hay que memorizarlos poco a poco.",
    "body": "Además de `ser`, `estar`, `tener`, `ir` y `hacer`, hay otros verbos irregulares comunes en presente que un estudiante de nivel A1 debe conocer.\n\nAlgunos verbos cambian la vocal de la raíz en casi todas las personas, excepto `nosotros` y `vosotros`. Por ejemplo, `querer` (e → ie): `quiero, quieres, quiere, queremos, queréis, quieren`. `Poder` (o → ue): `puedo, puedes, puede, podemos, podéis, pueden`. `Jugar` (u → ue): `juego, juegas, juega, jugamos, jugáis, juegan`.\n\nOtros verbos solo son irregulares en la primera persona (`yo`): `saber → sé`, `dar → doy`, `ver → veo`, `salir → salgo`.\n\nNo hay una regla única para todos, así que lo mejor es aprender estos verbos poco a poco, con ejemplos y práctica constante.",
    "examples": [
      "Quiero aprender español rápido.",
      "¿Puedes ayudarme con la tarea?",
      "Yo sé la respuesta, pero no sé tu nombre."
    ],
    "related": [
      "es-presente-de-indicativo-regular",
      "es-verbos-tener-ir-hacer",
      "es-verbos-ser-y-estar"
    ]
  },
  {
    "id": "es-presente-progresivo",
    "topic": "tenses",
    "level": "A2",
    "language": "es",
    "title": "El presente progresivo: estar + gerundio",
    "summary": "El presente progresivo, formado con estar más el gerundio, expresa una acción que está ocurriendo justo en este momento.",
    "body": "El **presente progresivo** expresa una acción que está ocurriendo en este mismo momento. Se forma con el verbo `estar` conjugado en presente más el **gerundio** del verbo principal.\n\nLos verbos en `-ar` forman el gerundio con `-ando`: *hablar → hablando*. Los verbos en `-er` e `-ir` usan `-iendo`: *comer → comiendo*, *vivir → viviendo*.\n\nAlgunos gerundios son irregulares: `leer → leyendo`, `dormir → durmiendo`, `pedir → pidiendo`, `decir → diciendo`.\n\nEste tiempo no se usa para hablar de rutinas generales (para eso se usa el presente simple), sino solo para acciones que suceden **ahora mismo**: *Estoy estudiando en este momento.*",
    "examples": [
      "Estoy estudiando español ahora mismo.",
      "Mis padres están viendo la televisión en el salón.",
      "¿Qué estás haciendo? Te estoy esperando."
    ],
    "related": [
      "es-verbos-reflexivos-rutina",
      "es-preterito-regular"
    ]
  },
  {
    "id": "es-imperfecto",
    "topic": "tenses",
    "level": "A2",
    "language": "es",
    "title": "El pretérito imperfecto (nivel básico)",
    "summary": "El pretérito imperfecto describe acciones habituales del pasado y sirve para describir personas, lugares o situaciones sin marcar cuándo empezaron o terminaron.",
    "body": "El **pretérito imperfecto** describe acciones habituales o repetidas en el pasado, y también sirve para describir personas, lugares o situaciones sin decir cuándo empezaron o terminaron.\n\nLos verbos en `-ar` toman las terminaciones `-aba, -abas, -aba, -ábamos, -abais, -aban`: *jugaba, jugabas...* Los verbos en `-er` e `-ir` usan `-ía, -ías, -ía, -íamos, -íais, -ían`: *comía, vivía...*\n\nSolo hay tres verbos irregulares: `ser` (*era*), `ir` (*iba*) y `ver` (*veía*).\n\nA diferencia del pretérito indefinido, el imperfecto no presenta la acción como terminada, sino como algo que **pasaba habitualmente** o que formaba el fondo de otra acción.",
    "examples": [
      "Cuando era niño, jugaba en el parque todos los días.",
      "Mi abuela vivía en un pueblo pequeño de la montaña.",
      "Hacía mucho frío esa noche de invierno."
    ],
    "related": [
      "es-preterito-regular",
      "es-preterito-irregular",
      "es-marcadores-tiempo-pasado"
    ]
  },
  {
    "id": "es-preterito-irregular",
    "topic": "tenses",
    "level": "A2",
    "language": "es",
    "title": "El pretérito indefinido: verbos irregulares comunes",
    "summary": "Muchos verbos frecuentes como ser, ir, tener, estar y hacer tienen formas irregulares en el pretérito indefinido que hay que memorizar.",
    "body": "Muchos verbos muy frecuentes tienen formas **irregulares** en el pretérito indefinido y hay que aprenderlas de memoria.\n\nLos verbos `ser` e `ir` comparten exactamente las mismas formas: *fui, fuiste, fue, fuimos, fuisteis, fueron*. Solo el contexto indica el significado.\n\nOtros verbos cambian la raíz: `tener → tuve`, `estar → estuve`, `poder → pude`, `hacer → hice`, `decir → dije`, `venir → vine`. Estas formas no llevan tilde en la primera y tercera persona del singular.\n\nAunque las formas cambian, el uso es el mismo que en los verbos regulares: hablar de acciones pasadas y terminadas.",
    "examples": [
      "Ayer fui al cine con mis amigos.",
      "No pude terminar la tarea a tiempo.",
      "Ella tuvo un problema con el coche la semana pasada."
    ],
    "related": [
      "es-preterito-regular",
      "es-imperfecto",
      "es-marcadores-tiempo-pasado"
    ]
  },
  {
    "id": "es-preterito-regular",
    "topic": "tenses",
    "level": "A2",
    "language": "es",
    "title": "El pretérito indefinido: verbos regulares",
    "summary": "El pretérito indefinido expresa acciones terminadas en un momento concreto del pasado. Los verbos regulares en -ar, -er e -ir siguen terminaciones fijas y predecibles.",
    "body": "El **pretérito indefinido** se usa para hablar de acciones completas y terminadas en el pasado, con un momento concreto: *ayer*, *la semana pasada*, *en 2020*.\n\nLos verbos regulares terminados en `-ar` añaden las terminaciones `-é, -aste, -ó, -amos, -asteis, -aron`: *hablé, hablaste, habló...*\n\nLos verbos terminados en `-er` e `-ir` comparten las mismas terminaciones: `-í, -iste, -ió, -imos, -isteis, -ieron`: *comí, comiste, comió...*\n\nEste tiempo responde a la pregunta \"¿qué pasó?\" y presenta la acción como un hecho cerrado, sin importar cuánto duró.",
    "examples": [
      "Ayer hablé con mi profesora sobre el examen.",
      "El año pasado viajamos a México en agosto.",
      "¿Comiste algo esta mañana antes de salir?"
    ],
    "related": [
      "es-preterito-irregular",
      "es-marcadores-tiempo-pasado",
      "es-imperfecto"
    ]
  },
  {
    "id": "es-pronombres-objeto-directo",
    "topic": "pronouns",
    "level": "A2",
    "language": "es",
    "title": "Los pronombres de objeto directo (lo, la, los, las)",
    "summary": "Lo, la, los y las sustituyen al objeto directo para no repetir el mismo sustantivo. Van antes del verbo conjugado o unidos al infinitivo, al gerundio o al imperativo afirmativo.",
    "body": "Los **pronombres de objeto directo** (`lo`, `la`, `los`, `las`) sustituyen al objeto directo de la frase para no repetir el mismo sustantivo. `Lo` y `los` reemplazan a sustantivos masculinos; `la` y `las`, a sustantivos femeninos.\n\nNormalmente el pronombre se coloca **antes** del verbo conjugado: *¿Tienes el libro? Sí, lo tengo.*\n\nCon un infinitivo o un gerundio, el pronombre puede ir antes del verbo conjugado o **unido al final**: *Voy a llamarla* o *La voy a llamar*. Con el imperativo afirmativo, siempre se une al final: *¡Cómelo!*\n\nEstos pronombres hacen que las frases sean más naturales y evitan repeticiones innecesarias.",
    "examples": [
      "¿Tienes el libro? Sí, lo tengo en mi mochila.",
      "Compré las manzanas y las comí por la tarde.",
      "¿Vas a llamar a María? Sí, voy a llamarla ahora."
    ],
    "related": [
      "es-preterito-regular",
      "es-verbos-reflexivos-rutina"
    ]
  },
  {
    "id": "es-partes-cuerpo",
    "topic": "nouns",
    "level": "A2",
    "language": "es",
    "title": "Las partes del cuerpo",
    "summary": "El vocabulario de las partes del cuerpo se usa con el verbo doler y con verbos reflexivos de cuidado personal, siempre con el artículo definido en vez del posesivo.",
    "body": "Conocer las **partes del cuerpo** es fundamental para describir a las personas y para hablar de síntomas y salud.\n\nAlgunas palabras comunes son `la cabeza`, `los ojos`, `la nariz`, `la boca`, `los brazos`, `las manos`, `las piernas` y `los pies`. Casi todas tienen género fijo que hay que memorizar.\n\nUna regla importante: con las partes del cuerpo, el español usa normalmente el **artículo definido** (`el, la, los, las`) y no el posesivo (`mi, tu, su`): se dice *me lavo las manos*, no *me lavo mis manos*.\n\nEsta regla se aplica sobre todo con verbos reflexivos de cuidado personal, como `lavarse`, `cepillarse` o `cortarse`.",
    "examples": [
      "Me duele mucho la cabeza desde esta mañana.",
      "Los niños se lavan las manos antes de comer.",
      "Tiene los ojos verdes y el pelo negro."
    ],
    "related": [
      "es-sentimientos-sintomas",
      "es-verbos-reflexivos-rutina"
    ]
  },
  {
    "id": "es-sentimientos-sintomas",
    "topic": "adjectives",
    "level": "A2",
    "language": "es",
    "title": "Describir sentimientos y síntomas",
    "summary": "Para hablar de emociones se usa estar más adjetivo, y para síntomas físicos se usa tener más sustantivo o el verbo doler, que funciona como gustar.",
    "body": "Para hablar de cómo nos sentimos, el español usa dos estructuras principales: `estar + adjetivo` y `tener + sustantivo`.\n\nCon **adjetivos** de estado de ánimo o físico se usa siempre `estar`: *estoy cansado*, *está contenta*, *estamos nerviosos*. El adjetivo concuerda en género y número con la persona.\n\nCon algunos **síntomas** y sensaciones, el español usa `tener` más un sustantivo, no un adjetivo: *tener hambre*, *tener sed*, *tener fiebre*, *tener dolor de cabeza*.\n\nPara síntomas localizados en una parte del cuerpo, se usa el verbo `doler`, que funciona como `gustar`: *me duele la cabeza*, *le duelen los pies*.",
    "examples": [
      "Estoy muy cansado después de trabajar todo el día.",
      "Tengo fiebre y me duele mucho la garganta.",
      "¿Tienes hambre o prefieres esperar un poco más?"
    ],
    "related": [
      "es-partes-cuerpo",
      "es-adjetivos-descripcion"
    ]
  },
  {
    "id": "es-adjetivos-descripcion",
    "topic": "adjectives",
    "level": "A2",
    "language": "es",
    "title": "Los adjetivos para describir personas y objetos",
    "summary": "Los adjetivos concuerdan en género y número con el sustantivo y normalmente van después de él. Sirven para describir el aspecto físico, el carácter y las características de las cosas.",
    "body": "Los **adjetivos** son palabras que describen a personas, animales o cosas. En español, el adjetivo debe concordar en **género** (masculino o femenino) y **número** (singular o plural) con el sustantivo al que acompaña.\n\nLa mayoría de los adjetivos terminados en `-o` cambian a `-a` en femenino: *alto → alta*, *bonito → bonita*. Los adjetivos terminados en `-e` o en consonante son iguales para los dos géneros: *inteligente*, *fácil*.\n\nPara el plural, se añade `-s` si el adjetivo termina en vocal y `-es` si termina en consonante: *alto → altos*, *fácil → fáciles*.\n\nNormalmente el adjetivo va **después** del sustantivo: *una casa grande*. Pero algunos adjetivos muy comunes, como `bueno`, `malo` o `grande`, pueden colocarse antes y cambian un poco de forma: *un buen amigo*, *una gran ciudad*.",
    "examples": [
      "Mi hermano es alto y muy simpático.",
      "La casa de mis abuelos es grande y antigua.",
      "Los estudiantes de esta clase son inteligentes y trabajadores."
    ],
    "related": [
      "es-sentimientos-sintomas",
      "es-partes-cuerpo"
    ]
  },
  {
    "id": "es-marcadores-tiempo-pasado",
    "topic": "adverbs",
    "level": "A2",
    "language": "es",
    "title": "Marcadores de tiempo para el pasado",
    "summary": "Palabras como ayer, la semana pasada o hace tres días sitúan las acciones en un momento del pasado y ayudan a elegir el tiempo verbal correcto.",
    "body": "Los **marcadores de tiempo** son palabras y expresiones que sitúan una acción en un momento concreto del pasado. Son muy importantes para saber cuándo usar el pretérito indefinido.\n\nPara el pasado reciente: `ayer`, `anoche`, `anteayer`, `esta mañana`. Para periodos anteriores: `la semana pasada`, `el mes pasado`, `el año pasado`, `hace tres días`, `en 2019`.\n\nOtras expresiones ayudan a ordenar los hechos dentro de una narración: `primero`, `después`, `entonces`, `de repente`, `finalmente`.\n\nEstos marcadores suelen ir al principio o al final de la frase y son la primera pista para reconocer qué tiempo verbal del pasado hay que usar.",
    "examples": [
      "Ayer fui al médico porque me dolía la cabeza.",
      "La semana pasada visitamos a mis abuelos en el pueblo.",
      "De repente empezó a llover muy fuerte."
    ],
    "related": [
      "es-preterito-regular",
      "es-preterito-irregular",
      "es-imperfecto"
    ]
  },
  {
    "id": "es-expresar-duracion",
    "topic": "prepositions",
    "level": "A2",
    "language": "es",
    "title": "Expresar duración: desde, desde hace, hace... que",
    "summary": "Para decir cuánto tiempo dura algo que continúa en el presente, el español usa hace... que, desde hace y desde con un punto concreto en el tiempo.",
    "body": "Para hablar de cuánto tiempo dura una acción que **continúa en el presente**, el español usa varias estructuras con la palabra `hace`.\n\nCon `hace + tiempo + que + presente`, la duración va al principio de la frase: *Hace dos años que vivo aquí.* Con `presente + desde hace + tiempo`, el orden es el contrario: *Vivo aquí desde hace dos años.* Las dos frases significan exactamente lo mismo.\n\n`Desde` se usa con un **punto concreto** en el tiempo, no con una duración: *Trabajo aquí desde 2019* (no *desde hace 2019*).\n\nEstas estructuras son muy útiles para hablar de acciones que empezaron en el pasado y todavía continúan.",
    "examples": [
      "Vivo en Madrid desde hace tres años.",
      "Hace dos meses que estudio español todos los días.",
      "Trabajo en esta empresa desde 2019."
    ],
    "related": [
      "es-marcadores-tiempo-pasado",
      "es-preterito-regular"
    ]
  },
  {
    "id": "es-formulas-cortesia",
    "topic": "discourse",
    "level": "A2",
    "language": "es",
    "title": "Expresiones de cortesía y formalidad",
    "summary": "Para hablar con cortesía se usa usted en situaciones formales y formas de condicional como podría o me gustaría, que suavizan las peticiones.",
    "body": "En español, para ser **cortés** o hablar con formalidad, se usan estructuras y formas especiales, sobre todo con personas que no conocemos bien o en situaciones formales.\n\nCon personas desconocidas o de respeto, se usa `usted` en vez de `tú`, con el verbo en tercera persona: *¿Cómo está usted?*\n\nEl **condicional** de verbos como `poder`, `querer` y `gustar` suaviza las peticiones: *¿Podría ayudarme?*, *Querría un café*, *Me gustaría reservar una mesa*. Estas formas suenan más amables que un simple presente o imperativo.\n\nExpresiones como `por favor`, `gracias`, `perdone` y `¿le importaría...?` también son esenciales para hablar con cortesía en cualquier situación.",
    "examples": [
      "¿Podría ayudarme con esta maleta, por favor?",
      "Me gustaría reservar una mesa para dos personas.",
      "¿Le importaría cerrar la ventana? Tengo un poco de frío."
    ],
    "related": [
      "es-pronombres-objeto-directo",
      "es-marcadores-tiempo-pasado"
    ]
  },
  {
    "id": "es-verbos-reflexivos-rutina",
    "topic": "verbs",
    "level": "A2",
    "language": "es",
    "title": "Los verbos reflexivos y las rutinas diarias",
    "summary": "Los verbos reflexivos como levantarse o ducharse necesitan un pronombre reflexivo y son esenciales para describir las rutinas diarias junto con adverbios de frecuencia.",
    "body": "Los **verbos reflexivos** se usan cuando la persona hace la acción sobre sí misma, como en las rutinas diarias. Necesitan un pronombre reflexivo (`me, te, se, nos, os, se`) antes del verbo conjugado.\n\nVerbos muy comunes en las rutinas son `levantarse`, `ducharse`, `vestirse`, `lavarse` y `acostarse`: *me levanto, te duchas, se viste...*\n\nPara hablar de rutinas, también son muy útiles los **adverbios de frecuencia**: `siempre`, `normalmente`, `a veces`, `casi nunca`, `nunca`. Estos adverbios suelen ir antes del verbo o al principio de la frase.\n\nCon el presente simple, estos verbos y adverbios describen las cosas que una persona hace habitualmente cada día.",
    "examples": [
      "Todos los días me levanto a las siete de la mañana.",
      "Mi hermana se ducha antes de desayunar.",
      "Normalmente nos acostamos a las once de la noche."
    ],
    "related": [
      "es-presente-progresivo",
      "es-partes-cuerpo",
      "es-pronombres-objeto-directo"
    ]
  },
  {
    "id": "es-futuro-simple",
    "topic": "tenses",
    "level": "B1",
    "language": "es",
    "title": "El futuro simple",
    "summary": "El futuro simple sirve para hablar de acciones que ocurrirán en el futuro, hacer promesas y también para expresar suposiciones sobre el presente.",
    "body": "El **futuro simple** se forma añadiendo las mismas terminaciones a los tres grupos de verbos (-ar, -er, -ir): normalmente se añaden directamente al infinitivo, sin cambiar la raíz. Por ejemplo, *hablar → hablaré, hablarás, hablará, hablaremos, hablaréis, hablarán*.\n\nSe usa principalmente para hablar de planes y acciones futuras (*El año que viene viajaré a México*), para hacer promesas (*Te llamaré esta noche*) y para dar predicciones (*Mañana lloverá en el norte*).\n\nUn uso menos evidente pero muy frecuente es expresar **suposición o probabilidad sobre el presente**: cuando no estamos seguros de algo que ocurre ahora mismo, usamos el futuro en vez del presente. *¿Dónde está Marta? — No sé, estará en la oficina todavía.*\n\nAlgunos verbos tienen una raíz irregular en futuro, aunque las terminaciones son siempre regulares: `tener → tendré`, `poder → podré`, `hacer → haré`, `decir → diré`, `salir → saldré`, `querer → querré`.",
    "examples": [
      "Cuando termine la universidad, buscaré trabajo en otra ciudad.",
      "Si me lo pides con educación, te ayudaré encantado.",
      "No contesta el teléfono; supongo que estará durmiendo todavía."
    ],
    "related": [
      "es-condicionales-si",
      "es-preterito-vs-imperfecto"
    ]
  },
  {
    "id": "es-preterito-vs-imperfecto",
    "topic": "tenses",
    "level": "B1",
    "language": "es",
    "title": "Pretérito indefinido frente a pretérito imperfecto",
    "summary": "El pretérito indefinido narra acciones pasadas y terminadas, mientras que el imperfecto describe el contexto, los hábitos y las acciones en desarrollo dentro del pasado.",
    "body": "El **pretérito indefinido** se usa para narrar acciones concretas y completas en el pasado, con un principio y un final claros: *Ayer fuimos al cine y vimos una película muy buena.* Suele aparecer con marcadores como *ayer, la semana pasada, en 2015, de repente*.\n\nEl **pretérito imperfecto**, en cambio, describe situaciones, estados o costumbres pasadas sin indicar cuándo empezaron o terminaron: *Cuando era niño, vivía en un pueblo pequeño y jugaba en la calle todos los días.* Suele acompañarse de expresiones como *siempre, normalmente, todos los días, mientras*.\n\nUna combinación muy típica es usar el imperfecto para describir el fondo de una escena y el indefinido para la acción que la interrumpe: *Yo dormía tranquilamente cuando sonó el teléfono.*\n\nEn resumen: el indefinido hace avanzar la historia (qué pasó), y el imperfecto describe el escenario (cómo era todo).",
    "examples": [
      "Mientras cenábamos, se fue la luz de repente.",
      "De pequeña, mi abuela siempre me contaba historias antes de dormir.",
      "El sábado pasado quedé con unos amigos y fuimos a la playa."
    ],
    "related": [
      "es-futuro-simple",
      "es-conectores"
    ]
  },
  {
    "id": "es-colocacion-pronombres",
    "topic": "pronouns",
    "level": "B1",
    "language": "es",
    "title": "La colocación de los pronombres reflexivos y de objeto",
    "summary": "Los pronombres reflexivos y de objeto van normalmente delante del verbo conjugado, pero se colocan detrás y unidos en infinitivos, gerundios e imperativos afirmativos.",
    "body": "Con un verbo **conjugado** en forma afirmativa o negativa, los pronombres (reflexivos como `me, te, se, nos, os` y de objeto como `lo, la, le, los, las, les`) se colocan siempre delante del verbo: *Me levanto temprano*, *No lo entiendo*.\n\nCon el **infinitivo**, el **gerundio** y el **imperativo afirmativo**, el pronombre se une al final del verbo, formando una sola palabra: *Voy a levantarme*, *Está duchándose*, *Siéntate, por favor.* Nota que a veces hay que añadir una tilde para mantener el acento original: `ducha → duchándose`.\n\nEn cambio, con el **imperativo negativo**, el pronombre vuelve a colocarse delante, separado: *No te sientes ahí.*\n\nCuando hay dos pronombres juntos (indirecto + directo), el orden es siempre indirecto antes que directo, y ambos se mueven juntos como una unidad: *¿Me lo puedes explicar?* o *¿Puedes explicármelo?*",
    "examples": [
      "Quiero comprarme unos zapatos nuevos este fin de semana.",
      "Estábamos preparándonos para salir cuando empezó a llover.",
      "No te preocupes tanto por el examen, seguro que te va bien."
    ],
    "related": [
      "es-pronombres-objeto-indirecto",
      "es-presente-subjuntivo"
    ]
  },
  {
    "id": "es-pronombres-objeto-indirecto",
    "topic": "pronouns",
    "level": "B1",
    "language": "es",
    "title": "Los pronombres de objeto indirecto",
    "summary": "Los pronombres de objeto indirecto (me, te, le, nos, os, les) indican a quién beneficia o afecta la acción del verbo, normalmente la persona que recibe algo.",
    "body": "El **objeto indirecto** responde a la pregunta *¿a quién? ¿para quién?* y en español se representa con los pronombres `me, te, le, nos, os, les`. A diferencia del objeto directo, no cambian según el género de la persona, solo según el número y la persona gramatical.\n\nEstos pronombres son muy frecuentes con verbos como *dar, decir, escribir, regalar, prestar, explicar*, que casi siempre implican a alguien que recibe la acción: *Le escribí una carta a mi tía* (le = a mi tía).\n\nUna dificultad típica del nivel B1 es que `le` y `les` no distinguen género (a diferencia de *lo/la, los/las*, que son objeto directo), así que a veces se añade una aclaración con *a* para evitar ambigüedad: *Le di el regalo a ella*, no solo *Le di el regalo*.\n\nCuando el objeto directo e indirecto aparecen juntos, `le/les` se convierte en `se`: *Le di el libro → Se lo di.*",
    "examples": [
      "Mis padres me regalaron una bicicleta por mi cumpleaños.",
      "¿Le has contado la noticia a tu hermano?",
      "Siempre les mando un mensaje a mis abuelos los domingos."
    ],
    "related": [
      "es-colocacion-pronombres",
      "es-expresiones-impersonales"
    ]
  },
  {
    "id": "es-conectores",
    "topic": "conjunctions",
    "level": "B1",
    "language": "es",
    "title": "Palabras conectoras: y, pero, porque, aunque...",
    "summary": "Los conectores unen ideas dentro de una frase o entre frases distintas y ayudan a expresar relaciones de suma, contraste, causa o concesión.",
    "body": "Los conectores de **suma** unen elementos parecidos: `y` (o `e` delante de palabras que empiezan por *i-/hi-*) añade información, mientras que `o` (o `u` delante de *o-/ho-*) presenta alternativas: *Fui al mercado y compré fruta.*\n\nLos conectores de **contraste** como `pero` introducen una idea que se opone a la anterior sin anularla del todo: *Quiero ir, pero no tengo tiempo.* `Sino` se usa tras una negación para corregir una información: *No es rojo, sino azul.*\n\nLos conectores de **causa** explican el motivo de algo: `porque` responde directamente a *¿por qué?* (*No fui porque estaba enfermo*), mientras que `como` coloca la causa al principio de la frase (*Como estaba enfermo, no fui*).\n\n`Aunque` introduce una idea concesiva: cuando el hecho es real y conocido, va con indicativo (*Aunque llueve, salimos*); cuando es una posibilidad o algo hipotético, va con subjuntivo (*Aunque llueva, saldremos*).",
    "examples": [
      "Me gusta el fútbol, pero prefiero el baloncesto.",
      "No fuimos a la excursión porque hacía muy mal tiempo.",
      "Aunque tenga poco dinero, siempre invita a sus amigos."
    ],
    "related": [
      "es-presente-subjuntivo",
      "es-preterito-vs-imperfecto",
      "es-acuerdo-desacuerdo"
    ]
  },
  {
    "id": "es-condicionales-si",
    "topic": "conditionals",
    "level": "B1",
    "language": "es",
    "title": "Oraciones condicionales con si (nivel básico)",
    "summary": "Las oraciones condicionales con si de nivel básico expresan hechos generales o situaciones futuras posibles, combinando el presente con el presente o con el futuro simple.",
    "body": "El tipo más sencillo de condicional expresa **verdades generales o hábitos**: `si + presente de indicativo, presente de indicativo`. *Si hace sol, vamos a la playa.* Aquí no se habla de una situación futura concreta, sino de algo que se repite siempre que se cumple la condición.\n\nEl segundo tipo básico expresa una condición **real y posible en el futuro**: `si + presente de indicativo, futuro simple`. *Si estudias más, aprobarás el examen.* La condición está en presente, pero la consecuencia todavía no ha ocurrido.\n\nUn error muy frecuente es usar el futuro después de `si`; en español, a diferencia de otras lenguas, nunca se dice *si estudiarás* — la parte con `si` va siempre en presente (o en otros tiempos según el tipo de condicional, pero nunca en futuro).\n\nLa oración con `si` puede ir al principio o al final de la frase, y cuando va al principio se separa con una coma: *Si llueve, no saldremos* / *No saldremos si llueve.*",
    "examples": [
      "Si tengo tiempo esta tarde, te llamo sin falta.",
      "Si no llegamos a las ocho, perderemos el tren.",
      "Si mezclas azul y amarillo, sale verde."
    ],
    "related": [
      "es-futuro-simple",
      "es-conectores"
    ]
  },
  {
    "id": "es-obligacion-prohibicion",
    "topic": "modals",
    "level": "B1",
    "language": "es",
    "title": "Expresar obligación y prohibición",
    "summary": "El español dispone de varias estructuras para expresar obligación (tener que, deber, hay que) y prohibición (no poder, estar prohibido), con distintos matices de formalidad y de a quién se dirigen.",
    "body": "Para expresar **obligación personal**, la estructura más común es `tener que + infinitivo`, que indica una necesidad concreta para una persona determinada: *Tengo que terminar este informe hoy.* El verbo `deber + infinitivo` expresa una obligación algo más moral o de consejo firme: *Debes cuidar más tu salud.*\n\nPara una obligación **general**, sin dirigirse a nadie en concreto, se usa `hay que + infinitivo`: *Hay que respetar las normas de la clase.*\n\nPara la **prohibición**, se pueden usar `no poder + infinitivo` (*No puedes aparcar aquí*), `estar prohibido + infinitivo` (*Está prohibido fumar en el hospital*) o el imperativo negativo (*No toques eso*). En avisos formales y carteles es habitual encontrar `se prohíbe + infinitivo` o `prohibido + infinitivo`.\n\nPara quitar una obligación, se usa `no tener que` (indica que algo no es necesario), que es diferente de `no deber` (que indica que algo está mal hecho): *No tienes que venir si estás cansado* frente a *No debes mentir.*",
    "examples": [
      "Tenemos que entregar el proyecto antes del viernes.",
      "Está prohibido usar el móvil durante el examen.",
      "No tienes que traer nada, ya tenemos toda la comida."
    ],
    "related": [
      "es-expresiones-impersonales",
      "es-presente-subjuntivo"
    ]
  },
  {
    "id": "es-acuerdo-desacuerdo",
    "topic": "discourse",
    "level": "B1",
    "language": "es",
    "title": "Expresar acuerdo y desacuerdo",
    "summary": "En español existen expresiones fijas para mostrar que se está de acuerdo o en desacuerdo con una opinión, y también fórmulas más suaves para discrepar sin sonar brusco.",
    "body": "Para mostrar **acuerdo total**, se usan expresiones como *Estoy de acuerdo, Tienes razón, Es verdad, Exacto*. Cuando alguien expresa una opinión afirmativa y queremos coincidir, se dice *Yo también*; si la opinión es negativa, se usa *Yo tampoco*: *— No me gusta madrugar. — Yo tampoco.*\n\nPara mostrar **desacuerdo**, hay fórmulas directas como *No estoy de acuerdo* o *Yo creo que no*, y otras más suaves para no sonar demasiado tajante, muy útiles en una conversación educada: *Entiendo tu punto de vista, pero...*, *Puede que tengas razón, aunque yo pienso que...*\n\nEn un debate, es normal introducir la propia opinión con expresiones como *En mi opinión, Desde mi punto de vista, A mí me parece que*, seguidas de indicativo cuando expresamos una idea con seguridad.\n\nCombinar estas fórmulas con conectores como *pero, sin embargo* o *aunque* ayuda a matizar el desacuerdo sin que suene agresivo.",
    "examples": [
      "— Creo que deberíamos salir antes. — Estoy totalmente de acuerdo.",
      "— A mí no me convence este plan. — Pues yo tampoco, la verdad.",
      "Entiendo lo que dices, pero yo lo veo de otra manera."
    ],
    "related": [
      "es-conectores",
      "es-presente-subjuntivo"
    ]
  },
  {
    "id": "es-mayusculas-puntuacion",
    "topic": "style",
    "level": "B1",
    "language": "es",
    "title": "Uso básico de las mayúsculas y la puntuación",
    "summary": "El español usa las mayúsculas de forma más limitada que otras lenguas y añade signos de interrogación y exclamación de apertura, además de reglas propias para las comas.",
    "body": "En español se escribe con **mayúscula inicial** al principio de una frase y en los nombres propios (personas, ciudades, países). Sin embargo, a diferencia de otras lenguas, **no se usa mayúscula** en los días de la semana (*lunes*), los meses (*enero*), las estaciones (*verano*) ni los idiomas y nacionalidades (*hablo español*, *soy mexicana*).\n\nUna particularidad del español son los signos de interrogación y exclamación **de apertura**: siempre hay que escribir `¿` y `¡` al principio de la pregunta o exclamación, no solo al final: *¿Cómo te llamas?*, *¡Qué sorpresa!*\n\nLa coma tiene varios usos básicos: separa los elementos de una enumeración (*Compré manzanas, peras y plátanos*), y suele colocarse antes de `pero` cuando introduce un contraste (*Quería ir, pero no pude*). No se pone coma entre el sujeto y el verbo, aunque el sujeto sea muy largo.\n\n- *Vivo en Madrid desde 2018.*\n- *¿Vienes a la fiesta el sábado?*",
    "examples": [
      "El próximo lunes empiezo mis clases de italiano.",
      "¡Qué buena noticia! ¿Cuándo te lo dijeron?",
      "Necesito comprar leche, pan, huevos y queso."
    ],
    "related": [
      "es-conectores"
    ]
  },
  {
    "id": "es-expresiones-impersonales",
    "topic": "verbs",
    "level": "B1",
    "language": "es",
    "title": "Expresiones impersonales: el se impersonal y hay que",
    "summary": "El se impersonal y la construcción hay que sirven para hablar de acciones generales sin mencionar a un sujeto concreto.",
    "body": "El **se impersonal** se usa cuando queremos hablar de una acción en general, sin especificar quién la realiza: *En España se cena bastante tarde.* El verbo va siempre en tercera persona del singular, aunque la acción se refiera a la gente en general, no a una sola persona.\n\nNo hay que confundir el se impersonal con el **se pasivo**, en el que sí hay un sujeto gramatical que concuerda con el verbo: *Se venden pisos* (pisos es el sujeto, por eso el verbo va en plural).\n\nLa construcción `hay que + infinitivo` expresa una **obligación general**, válida para cualquier persona, sin indicar quién debe cumplirla: *Para aprobar hay que estudiar todos los días.* La forma `hay` es invariable: nunca se dice *han que* ni cambia con el tiempo verbal más allá de `había que, habrá que`.\n\n- *Se dice que va a subir el precio de la gasolina.*\n- *Aquí no se puede fumar.*",
    "examples": [
      "Se aprende mucho viajando a otros países.",
      "Hay que reservar mesa con antelación en ese restaurante.",
      "No se permite entrar con comida al museo."
    ],
    "related": [
      "es-obligacion-prohibicion",
      "es-pronombres-objeto-indirecto"
    ]
  },
  {
    "id": "es-presente-subjuntivo",
    "topic": "subjunctive",
    "level": "B1",
    "language": "es",
    "title": "El presente de subjuntivo (usos básicos)",
    "summary": "El presente de subjuntivo se emplea, sobre todo después de que, cuando el verbo principal expresa deseo, duda, emoción o influencia sobre otra persona, y no un hecho seguro.",
    "body": "El **subjuntivo** no es un tiempo, sino un modo: se usa para hablar de hechos deseados, dudosos o valorados subjetivamente, a diferencia del indicativo, que expresa hechos que el hablante presenta como reales o seguros.\n\nSe emplea normalmente en una oración subordinada introducida por `que`, cuando el verbo de la oración principal expresa **deseo** (*querer que*), **duda o negación** (*no creo que*), **emoción** (*me alegra que*) o **influencia** sobre la otra persona (*es necesario que, recomiendo que*).\n\nPara formar el presente de subjuntivo de la mayoría de los verbos, se parte de la forma *yo* del presente de indicativo y se invierte la vocal característica: los verbos en -ar toman -e (*hablo → hable*), y los verbos en -er/-ir toman -a (*como → coma*, *vivo → viva*).\n\nAlgunos verbos muy frecuentes son irregulares: `ser → sea`, `ir → vaya`, `saber → sepa`, `estar → esté`, `haber → haya`, `dar → dé`.",
    "examples": [
      "Espero que puedas venir a mi cumpleaños.",
      "No creo que este ejercicio sea tan difícil.",
      "Es importante que llegues puntual a la entrevista."
    ],
    "related": [
      "es-obligacion-prohibicion",
      "es-condicionales-si",
      "es-acuerdo-desacuerdo"
    ]
  },
  {
    "id": "es-condicional-simple",
    "topic": "tenses",
    "level": "B2",
    "language": "es",
    "title": "El condicional simple",
    "summary": "El condicional simple expresa hipótesis, cortesía, consejos y probabilidad en el pasado; se forma añadiendo las terminaciones del imperfecto a la raíz del futuro.",
    "body": "El **condicional simple** se forma con el infinitivo del verbo (o la raíz irregular del futuro) más las terminaciones `-ía, -ías, -ía, -íamos, -íais, -ían`: *hablaría*, *comería*, *viviría*. Los verbos con raíz irregular en futuro mantienen la misma irregularidad, como `tendría`, `podría`, `sabría` o `haría`.\n\nSe usa para expresar una **hipótesis** cuya condición no se cumple o es poco probable: *Si tuviera más tiempo, viajaría por Sudamérica*. También sirve para dar **consejos** de forma indirecta y educada: *Yo en tu lugar hablaría con el jefe*.\n\nOtro uso muy frecuente es la **cortesía**: en lugar de un imperativo directo, el condicional suaviza una petición: *¿Podrías cerrar la ventana?* en vez de *¡Cierra la ventana!*.\n\nFinalmente, el condicional expresa **probabilidad o suposición en el pasado**: *Serían las diez cuando llegó* significa que el hablante no está seguro de la hora exacta.",
    "examples": [
      "Con más presupuesto, contrataríamos a dos ingenieros más.",
      "¿Te importaría bajar un poco la música?",
      "Según el testigo, el coche circularía a unos ochenta kilómetros por hora.",
      "Yo que tú no firmaría ese contrato sin leerlo antes."
    ],
    "related": [
      "es-condicionales-irreales",
      "es-consejos-sugerencias",
      "es-subjuntivo-duda-emocion"
    ]
  },
  {
    "id": "es-por-para",
    "topic": "prepositions",
    "level": "B2",
    "language": "es",
    "title": "Usos de por y para",
    "summary": "\"Por\" señala causa, medio o intercambio, mientras que \"para\" indica finalidad, destino o destinatario; distinguirlas correctamente es uno de los mayores retos del español.",
    "body": "`Por` se usa fundamentalmente para expresar **causa o motivo** (*Llegó tarde por el tráfico*), **medio** (*Te lo envío por correo electrónico*), **intercambio** (*Cambié el libro por una película*) y **tránsito o lugar aproximado** (*Paseamos por el parque*). También aparece en expresiones de tiempo aproximado: *Nos vemos por la tarde*.\n\n`Para` expresa **finalidad u objetivo** (*Estudio para aprobar el examen*), **destino** (*Este tren va para Sevilla*), **destinatario** (*Este regalo es para ti*) y **plazo o fecha límite** (*Necesito el informe para el lunes*). También se usa para expresar una opinión personal: *Para mí, esta es la mejor solución*.\n\nUna forma útil de distinguirlas es pensar en `por` como el origen o la causa de algo (**lo que empuja hacia atrás**) y en `para` como el destino o el propósito (**lo que apunta hacia adelante**). Así, *Trabajo por dinero* (la causa que me mueve) se opone a *Trabajo para ganar dinero* (el objetivo que persigo).\n\nAlgunas expresiones fijas no siguen esta lógica de forma evidente y conviene memorizarlas: `por fin`, `por supuesto`, `por lo tanto`, `para siempre`, `para nada`.",
    "examples": [
      "Cancelaron el partido por la lluvia.",
      "Compré estas flores para mi madre.",
      "Necesitamos terminar el proyecto para finales de mes.",
      "Caminamos por la playa durante horas sin darnos cuenta."
    ],
    "related": [
      "es-voz-pasiva",
      "es-expresiones-idiomaticas"
    ]
  },
  {
    "id": "es-conjunciones-concesivas",
    "topic": "conjunctions",
    "level": "B2",
    "language": "es",
    "title": "Conjunciones concesivas: aunque, a pesar de que, por más que",
    "summary": "Las conjunciones concesivas introducen un obstáculo que no impide la acción principal; el modo verbal depende de si el hablante presenta el hecho como real o hipotético.",
    "body": "Las oraciones **concesivas** expresan una dificultad u obstáculo que, sin embargo, no impide que se cumpla la acción principal. La conjunción más común es `aunque`, que puede ir seguida de indicativo o subjuntivo según la actitud del hablante.\n\nCon **indicativo**, `aunque` presenta el hecho como real o conocido por el hablante: *Aunque llueve, saldremos a correr* (sabemos que llueve). Con **subjuntivo**, presenta el hecho como hipotético, desconocido o simplemente irrelevante para el hablante: *Aunque llueva, saldremos a correr* (no sabemos si lloverá, o no nos importa).\n\n`A pesar de que` funciona de manera muy similar a `aunque` y también admite ambos modos: *A pesar de que ha estudiado mucho, está nerviosa*. Cuando el sujeto es el mismo en ambas cláusulas, se puede usar `a pesar de` + infinitivo: *A pesar de estudiar mucho, sigue nerviosa*.\n\n`Por más que` y `por mucho que` añaden un matiz de esfuerzo reiterado y suelen combinarse con subjuntivo cuando el resultado es incierto: *Por más que insistas, no cambiaré de opinión*.",
    "examples": [
      "Aunque tiene mucha experiencia, todavía comete algún error.",
      "Iremos a la excursión aunque haga mal tiempo.",
      "A pesar de que le avisamos, llegó tarde de todos modos.",
      "Por más que lo intento, no logro entender este ejercicio."
    ],
    "related": [
      "es-conjunciones-temporales",
      "es-subjuntivo-duda-emocion"
    ]
  },
  {
    "id": "es-conjunciones-temporales",
    "topic": "conjunctions",
    "level": "B2",
    "language": "es",
    "title": "Conjunciones temporales: mientras, en cuanto, tan pronto como",
    "summary": "Las conjunciones temporales sitúan una acción respecto a otra en el tiempo; llevan indicativo si el hecho ya ha ocurrido o es habitual, y subjuntivo si se refiere al futuro.",
    "body": "Las conjunciones temporales conectan dos acciones según su relación en el tiempo. `Mientras` indica simultaneidad: *Mientras yo cocino, tú pones la mesa*. Con valor de duración exacta puede reforzarse como `mientras tanto` para introducir una acción paralela.\n\nOtras conjunciones como `en cuanto`, `tan pronto como`, `cuando` y `hasta que` siguen una regla clave: llevan **indicativo** cuando la acción es habitual o ya sucedió, y **subjuntivo** cuando se refieren a una acción futura, todavía no realizada. Compárese *En cuanto llega a casa, se ducha* (indicativo, rutina habitual) con *En cuanto llegue a casa, te llamaré* (subjuntivo, acción futura).\n\nEsta misma regla se aplica a `cuando`: *Cuando era pequeño, vivía en el campo* (pasado, indicativo) frente a *Te avisaré cuando termine el informe* (futuro, subjuntivo). Es un error muy frecuente entre estudiantes usar el futuro de indicativo tras estas conjunciones; el español exige subjuntivo en ese contexto.\n\n`Mientras que`, con `que`, cambia de sentido y pasa a expresar **contraste** entre dos situaciones, no simultaneidad: *Él prefiere el campo, mientras que ella prefiere la ciudad*.",
    "examples": [
      "Mientras esperamos el autobús, repasamos el vocabulario.",
      "En cuanto tengamos noticias, os las comunicaremos.",
      "Tan pronto como se publiquen los resultados, te escribo.",
      "Ella trabaja por las mañanas, mientras que su hermano lo hace por las tardes."
    ],
    "related": [
      "es-conjunciones-concesivas",
      "es-condicionales-irreales",
      "es-subjuntivo-duda-emocion"
    ]
  },
  {
    "id": "es-condicionales-irreales",
    "topic": "conditionals",
    "level": "B2",
    "language": "es",
    "title": "Condicionales irreales: si + imperfecto de subjuntivo",
    "summary": "Para hablar de situaciones hipotéticas o poco probables en presente y futuro se usa \"si\" con imperfecto de subjuntivo y condicional simple en la principal.",
    "body": "Cuando queremos plantear una condición **irreal o poco probable** en el presente o el futuro, usamos la estructura `si + imperfecto de subjuntivo, ... condicional simple`: *Si ganara la lotería, dejaría mi trabajo*. Nótese que el imperfecto de subjuntivo tiene dos formas, `-ra` y `-se`, intercambiables en la mayoría de contextos: *si tuviera* / *si tuviese*.\n\nEsta estructura contrasta con el primer tipo de condicional (`si + presente de indicativo, ... futuro/presente`), que expresa condiciones reales o probables: *Si estudias, aprobarás*. El uso del imperfecto de subjuntivo señala que el hablante considera la condición contraria a la realidad actual o muy improbable.\n\nPara hablar de condiciones irreales **en el pasado**, se combina el pluscuamperfecto de subjuntivo con el condicional compuesto: *Si hubiera salido antes, no habría perdido el tren*. Aunque este tiempo pertenece ya a un nivel C1, conviene reconocerlo desde B2 porque aparece con frecuencia en la lengua escrita y oral.\n\nEl orden de las cláusulas es libre: la condición puede ir antes o después de la principal, sin cambiar el significado: *Te ayudaría si me lo pidieras* = *Si me lo pidieras, te ayudaría*.",
    "examples": [
      "Si tuviéramos coche, no dependeríamos tanto del autobús.",
      "Viviría en otro país si pudiera trabajar desde cualquier sitio.",
      "Si no lloviera tanto, saldríamos a dar un paseo.",
      "Se lo diría si estuviera completamente seguro."
    ],
    "related": [
      "es-condicional-simple",
      "es-subjuntivo-duda-emocion",
      "es-conjunciones-temporales"
    ]
  },
  {
    "id": "es-consejos-sugerencias",
    "topic": "modals",
    "level": "B2",
    "language": "es",
    "title": "Dar consejos y hacer sugerencias",
    "summary": "El español dispone de varias estructuras para aconsejar, desde el condicional y \"deberías\" hasta expresiones como \"yo que tú\" o \"lo mejor sería que\".",
    "body": "La forma más habitual de dar un consejo directo es `deber` en condicional simple seguido de infinitivo: *Deberías descansar más* suena más suave y menos impositivo que el presente de indicativo `debes`. `Podrías` funciona de manera similar para sugerir una posibilidad: *Podrías probar a hablar con recursos humanos*.\n\nLa expresión `yo que tú` (o `yo en tu lugar`), seguida de condicional simple, es muy usada en el registro coloquial para dar un consejo poniéndose en el lugar del interlocutor: *Yo que tú, no aceptaría esa oferta*.\n\nEn un registro algo más formal se emplean estructuras impersonales seguidas de subjuntivo: `lo mejor sería que`, `sería conveniente que`, `te aconsejo que`: *Sería conveniente que revisaras el contrato antes de firmarlo*. Nótese que, al tratarse de una recomendación sobre la acción de otra persona, el verbo subordinado va obligatoriamente en subjuntivo.\n\nPara sugerencias menos directas, también se usa `¿Por qué no...?` con presente de indicativo: *¿Por qué no le mandas un mensaje?*, una fórmula muy natural en la conversación cotidiana.",
    "examples": [
      "Deberías hablar con un médico si el dolor continúa.",
      "Yo que tú, esperaría hasta tener más información.",
      "Te aconsejo que guardes una copia de todos los documentos.",
      "¿Por qué no pruebas a estudiar en la biblioteca esta vez?"
    ],
    "related": [
      "es-condicional-simple",
      "es-subjuntivo-duda-emocion",
      "es-opiniones-preferencias"
    ]
  },
  {
    "id": "es-voz-pasiva",
    "topic": "passive",
    "level": "B2",
    "language": "es",
    "title": "La voz pasiva con ser y la pasiva refleja con se",
    "summary": "El español expresa la pasiva con \"ser + participio\" y agente opcional introducido por \"por\", pero en la lengua cotidiana prefiere la pasiva refleja con \"se\".",
    "body": "En la **voz pasiva con ser**, el sujeto de la oración recibe la acción en lugar de realizarla: `ser` se conjuga en el tiempo correspondiente y va seguido del **participio**, que concuerda en género y número con el sujeto: *La novela fue escrita por un autor anónimo*. El agente, cuando se menciona, se introduce con `por`.\n\nEste tipo de pasiva se usa sobre todo en registros formales, periodísticos o administrativos. En la lengua hablada y en muchos contextos escritos, el español prefiere la **pasiva refleja**, formada con `se` más el verbo en tercera persona: *Se construyeron cien viviendas nuevas* en lugar de *Cien viviendas nuevas fueron construidas*.\n\nLa pasiva refleja resulta obligatoria cuando no se menciona el agente y el sujeto es una cosa: *Se necesita personal*, *Se prohíbe fumar*. Cuando el sujeto es una persona y podría confundirse con un reflexivo, se recurre a la construcción impersonal con `se` + verbo en singular + `a` + persona: *Se contrató a dos ingenieros*.\n\nSolo los verbos **transitivos** admiten la pasiva; los intransitivos como `llegar` o `existir` carecen de esta transformación.",
    "examples": [
      "El puente fue diseñado por un equipo de arquitectos suizos.",
      "Se han detectado varios errores en el informe final.",
      "La ley será aprobada por el parlamento la próxima semana.",
      "Se buscan voluntarios para la campaña de este verano."
    ],
    "related": [
      "es-oraciones-relativas-complejas",
      "es-por-para"
    ]
  },
  {
    "id": "es-pronombres-relativos",
    "topic": "relative-clauses",
    "level": "B2",
    "language": "es",
    "title": "Los pronombres relativos: que, quien, cuyo",
    "summary": "Los pronombres relativos conectan una oración subordinada con un antecedente y varían según se refieran a personas, cosas o expresen posesión.",
    "body": "El pronombre `que` es el más frecuente y puede referirse a personas o cosas, con o sin preposición: *el libro que leí*, *la persona con que hablé* (aunque en este último caso se prefiere `con quien` o `con la que`).\n\n`Quien`/`quienes` se refiere exclusivamente a personas y suele usarse tras preposición o en oraciones explicativas: *Mi hermana, quien vive en Madrid, viene esta semana*. No debe emplearse en oraciones especificativas sin preposición: es incorrecto decir *el chico quien vino*, y debe usarse *que*.\n\n`Cuyo/cuya/cuyos/cuyas` es un relativo posesivo que concuerda en género y número con el sustantivo que sigue, **no** con el poseedor: *el escritor cuyas novelas ganaron el premio* (las novelas son de él). Es un uso más propio del registro formal y escrito; en la lengua oral se sustituye a menudo por `de quien` o `del que`.\n\nCuando el relativo va precedido de preposición y el antecedente es un lugar, se usa con frecuencia `donde`: *la ciudad donde nací*, equivalente a *en la que nací*.",
    "examples": [
      "El proyecto que presentamos ayer fue aprobado sin objeciones.",
      "Los vecinos, quienes llevan aquí veinte años, conocen bien el barrio.",
      "Es un director cuyo estilo se reconoce a primera vista.",
      "Ese es el pueblo donde pasábamos los veranos de pequeños."
    ],
    "related": [
      "es-oraciones-relativas-complejas",
      "es-subjuntivo-impersonales-relativas"
    ]
  },
  {
    "id": "es-oraciones-relativas-complejas",
    "topic": "relative-clauses",
    "level": "B2",
    "language": "es",
    "title": "Oraciones de relativo especificativas y explicativas",
    "summary": "Las relativas especificativas restringen el significado del antecedente sin comas, mientras que las explicativas añaden información adicional entre comas.",
    "body": "Las oraciones de relativo se dividen en dos tipos según la información que aportan. Las **especificativas** (o restrictivas) delimitan el conjunto al que se refiere el antecedente y no llevan comas: *Los alumnos que aprobaron el examen recibirán un diploma* (solo esos alumnos, no todos).\n\nLas **explicativas** (o no restrictivas) añaden información adicional sobre un antecedente ya identificado y van siempre entre comas: *Los alumnos, que aprobaron el examen, recibirán un diploma* (todos los alumnos, y además todos aprobaron). La diferencia de puntuación cambia por completo el significado de la frase.\n\nCuando el relativo va introducido por preposición, se usa `el que / el cual` (y sus variantes de género y número) especialmente en registro formal o cuando hay riesgo de ambigüedad: *la empresa para la cual trabajo*, *las razones por las cuales dimitió*. `El cual` resulta más frecuente tras preposiciones de varias sílabas o en textos escritos.\n\nEn las relativas explicativas y en muchas especificativas con antecedente incierto, el verbo puede ir en subjuntivo si el hablante no confirma la existencia del referente, como se vio en las oraciones de relativo con antecedente indefinido.",
    "examples": [
      "Los estudiantes que llegaron tarde no pudieron entrar al examen.",
      "Mi jefa, que lleva quince años en la empresa, se jubila este año.",
      "Ese es el motivo por el cual decidimos posponer el viaje.",
      "Las medidas explicativas, las cuales se anunciarán mañana, afectarán a toda la plantilla."
    ],
    "related": [
      "es-pronombres-relativos",
      "es-subjuntivo-impersonales-relativas",
      "es-voz-pasiva"
    ]
  },
  {
    "id": "es-opiniones-preferencias",
    "topic": "discourse",
    "level": "B2",
    "language": "es",
    "title": "Expresar opiniones y preferencias",
    "summary": "Existen numerosas fórmulas para dar una opinión o expresar preferencia, cada una con matices de formalidad y de modo verbal según el grado de certeza.",
    "body": "Para expresar una **opinión personal**, el español dispone de fórmulas como `en mi opinión`, `desde mi punto de vista`, `a mi parecer` o, más coloquialmente, `para mí` o `yo creo que`. Estas expresiones se construyen normalmente con **indicativo**, ya que presentan la opinión como una afirmación: *Creo que esta propuesta es la más razonable*.\n\nCuando la opinión se formula en forma negativa (`no creo que`, `no pienso que`, `no me parece que`), el verbo subordinado pasa a **subjuntivo**, porque se está negando la certeza del hecho: *No creo que sea la mejor opción*. Esta alternancia indicativo/subjuntivo según la afirmación o negación es una de las claves del uso avanzado del subjuntivo.\n\nPara expresar **preferencias**, se usan verbos como `preferir`, `gustar más` o la construcción `preferiría... antes que`: *Prefiero el té al café*, *Preferiría quedarme en casa antes que salir con este frío*. Cuando se compara con una oración completa, se necesita subjuntivo si hay cambio de sujeto: *Prefiero que decidas tú*.\n\nEn debates o discusiones más formales resultan útiles conectores como `por un lado... por otro lado`, `si bien es cierto que...`, o `no obstante`, que permiten matizar y contrastar puntos de vista sin sonar tajante.",
    "examples": [
      "En mi opinión, deberíamos invertir más en formación.",
      "No pienso que ese enfoque vaya a funcionar a largo plazo.",
      "Prefiero quedarme leyendo antes que salir a esta hora.",
      "Si bien es cierto que el proyecto es ambicioso, creo que merece la pena intentarlo."
    ],
    "related": [
      "es-subjuntivo-duda-emocion",
      "es-consejos-sugerencias",
      "es-conjunciones-concesivas"
    ]
  },
  {
    "id": "es-expresiones-idiomaticas",
    "topic": "idioms",
    "level": "B2",
    "language": "es",
    "title": "Expresiones idiomáticas de uso frecuente",
    "summary": "Las expresiones idiomáticas son combinaciones fijas cuyo significado no se deduce de las palabras por separado y son clave para sonar natural en español.",
    "body": "Una **expresión idiomática** (o modismo) es una combinación de palabras cuyo significado global no coincide con la suma del significado literal de cada término. Por eso no se pueden traducir palabra por palabra ni modificar libremente: *tomar el pelo a alguien* significa 'burlarse de alguien', sin relación literal con el pelo.\n\nMuchas expresiones idiomáticas provienen del mundo cotidiano: la comida (*estar como un fideo*, 'estar muy delgado'), los animales (*ser un gallina*, 'ser cobarde') o el cuerpo humano (*costar un ojo de la cara*, 'ser muy caro'). Conocerlas ayuda a entender conversaciones reales y a expresarse con más naturalidad y matiz.\n\nAlgunas de las más útiles en el registro cotidiano son `dar en el clavo` (acertar exactamente), `estar en las nubes` (estar distraído), `no tener pelos en la lengua` (hablar con total sinceridad) y `meter la pata` (cometer un error, generalmente al hablar).\n\nComo son expresiones **fijas**, su estructura gramatical y su orden de palabras no se pueden alterar: no se dice *tomó el pelo del compañero* sino *le tomó el pelo al compañero*, respetando siempre la construcción original.",
    "examples": [
      "Cuando dijiste que el problema era de comunicación, diste en el clavo.",
      "Perdona, estaba en las nubes, ¿puedes repetir la pregunta?",
      "Mi abuela nunca tiene pelos en la lengua, dice siempre lo que piensa.",
      "Metí la pata al mencionar su despido delante de todo el equipo."
    ],
    "related": [
      "es-opiniones-preferencias",
      "es-por-para"
    ]
  },
  {
    "id": "es-subjuntivo-impersonales-relativas",
    "topic": "subjunctive",
    "level": "B2",
    "language": "es",
    "title": "El subjuntivo con expresiones impersonales, finales y relativas",
    "summary": "Muchas construcciones impersonales, las oraciones finales con \"para que\" y las relativas cuyo antecedente es indefinido o inexistente requieren subjuntivo.",
    "body": "Además de los verbos de deseo o duda, el subjuntivo aparece tras numerosas **expresiones impersonales** que valoran un hecho sin afirmarlo como cierto: `es importante que`, `es posible que`, `es necesario que`, `puede que`. Compárese con expresiones que sí afirman un hecho objetivo, como `es verdad que` o `es evidente que`, que llevan indicativo.\n\nLas oraciones **finales** introducidas por `para que` y `a fin de que` expresan el propósito de una acción y siempre requieren subjuntivo cuando el sujeto cambia: *Te lo explico despacio para que lo entiendas bien*.\n\nEn las **oraciones de relativo**, el subjuntivo se usa cuando el antecedente es desconocido, indefinido o inexistente para el hablante: *Busco un piso que tenga terraza* (no sé si existe tal piso), frente a *Tengo un piso que tiene terraza* (existe y lo conozco), que va en indicativo.\n\nEsta oposición indicativo/subjuntivo según el grado de certeza es una de las diferencias más sutiles del español y suele confundir a los hablantes de otras lenguas.",
    "examples": [
      "Puede que el vuelo se retrase por la tormenta.",
      "Necesito un compañero de piso que no fume.",
      "Te dejo las llaves para que puedas entrar cuando quieras.",
      "Es evidente que la situación ha mejorado este trimestre."
    ],
    "related": [
      "es-subjuntivo-duda-emocion",
      "es-oraciones-relativas-complejas",
      "es-conjunciones-concesivas"
    ]
  },
  {
    "id": "es-subjuntivo-duda-emocion",
    "topic": "subjunctive",
    "level": "B2",
    "language": "es",
    "title": "El subjuntivo para expresar duda, deseo y emoción",
    "summary": "El subjuntivo aparece en oraciones subordinadas cuando el verbo principal expresa deseo, duda, emoción o valoración sobre la acción de otro sujeto.",
    "body": "El modo **subjuntivo** se usa en la oración subordinada cuando el verbo de la principal no afirma un hecho objetivo, sino que expresa una actitud del hablante: deseo, duda, emoción, valoración o influencia sobre otra persona.\n\nCon verbos de **deseo e influencia** (`querer`, `esperar`, `pedir`, `exigir`) el subjuntivo es obligatorio si hay cambio de sujeto: *Espero que apruebes el examen*. Si el sujeto es el mismo, se usa infinitivo: *Espero aprobar el examen*.\n\nCon verbos de **duda y negación de certeza** (`dudar que`, `no creer que`, `no estar seguro de que`) también se exige subjuntivo, ya que el hablante no afirma la veracidad del hecho: *Dudo que llegue a tiempo*. En cambio, `creer que` o `estar seguro de que` en afirmativo llevan indicativo.\n\nLas expresiones de **emoción o valoración** (`me alegra que`, `es una pena que`, `me sorprende que`) funcionan igual: presuponen el hecho como real, pero el foco está en la reacción emocional, no en la afirmación: *Me sorprende que no haya llamado todavía*.",
    "examples": [
      "No creo que sea buena idea cancelar la reunión.",
      "Me alegra mucho que hayáis decidido quedaros.",
      "El profesor exige que entreguemos el trabajo antes del viernes.",
      "Es una lástima que no puedas venir a la boda."
    ],
    "related": [
      "es-subjuntivo-impersonales-relativas",
      "es-condicionales-irreales",
      "es-oraciones-relativas-complejas"
    ]
  },
  {
    "id": "es-futuro-perfecto",
    "topic": "tenses",
    "level": "C1",
    "language": "es",
    "title": "El futuro perfecto: anterioridad y conjetura",
    "summary": "El futuro perfecto expresa una acción que se dará por concluida antes de un momento futuro, y también permite formular una hipótesis sobre hechos pasados o presentes.",
    "body": "El **futuro perfecto** se forma con el futuro simple de `haber` más el participio (*habré llegado, habrás terminado, habrán salido*). Su valor primario es de **anterioridad relativa**: sitúa una acción como completada antes de otro momento o acción futura, casi siempre expresado mediante una subordinada temporal en subjuntivo.\n\nCuando decimos *cuando tú llegues, yo ya habré terminado el informe*, presentamos la finalización del informe como un hecho previo al momento de la llegada, aunque ambas acciones sean, desde el presente, todavía futuras.\n\nEl segundo valor, muy productivo en la lengua conversacional, es el de **probabilidad o conjetura** sobre el pasado reciente: usamos el futuro perfecto para especular sobre algo que ya ha ocurrido pero cuyo desenlace desconocemos con certeza. *No contesta al teléfono; se habrá quedado sin batería* equivale, en fuerza asertiva, a *supongo que se ha quedado sin batería*.\n\nConviene no confundir esta conjetura sobre el pasado reciente con la que expresa el **condicional compuesto**, reservado para hipótesis sobre un pasado más alejado o ya cerrado narrativamente (*habría tenido unos treinta años cuando ocurrió aquello*). La elección entre ambos depende de la proximidad temporal y del punto de vista del hablante.\n\nEn el registro formal, el futuro perfecto también aparece en cláusulas concesivas o condicionales complejas para marcar un cumplimiento supuesto: *por muchas excusas que haya puesto, ya se lo habrán perdonado todo*.",
    "examples": [
      "Para cuando termines de leer esta carta, yo ya me habré marchado.",
      "Son las tres y no ha llamado; supongo que se le habrá olvidado por completo.",
      "Habrán tenido sus motivos para no avisarnos, aunque a mí me parece una falta de respeto.",
      "Cuando cumplas treinta años, ya habrás vivido en al menos tres países distintos, si sigues así."
    ],
    "related": [
      "es-narracion-tiempos-pasado",
      "es-deseos-hipoteticos-pasado",
      "es-matices-modo-verbal"
    ]
  },
  {
    "id": "es-narracion-tiempos-pasado",
    "topic": "tenses",
    "level": "C1",
    "language": "es",
    "title": "La combinación de los tiempos del pasado en la narración",
    "summary": "El pretérito indefinido, el imperfecto y el pluscuamperfecto se reparten funciones complementarias que permiten construir planos temporales complejos en un relato.",
    "body": "En la narración en pasado, el español distingue tres tiempos con funciones distintas: el **pretérito indefinido** presenta un hecho como acabado y hace avanzar la acción; el **pretérito imperfecto** describe el marco, el estado o una acción en curso sin fijar su límite; y el **pluscuamperfecto** sitúa un hecho anterior a otro punto ya pasado.\n\nLa madurez narrativa consiste en alternar estos tiempos para crear planos: el imperfecto pinta el decorado (*llovía, la calle estaba desierta*), el indefinido introduce los sucesos que rompen ese decorado (*de repente, alguien gritó*), y el pluscuamperfecto explica lo ocurrido antes de que comenzara la escena (*ya se había marchado cuando llegamos*).\n\nUn matiz muy propio del registro narrativo culto es el llamado **imperfecto de ruptura**, que presenta una acción en proceso truncada por otra: *salía de casa cuando sonó el teléfono*. Aquí el imperfecto no describe un fondo estático, sino una acción interrumpida.\n\nEl pluscuamperfecto también sirve para retrospecciones extensas dentro de una historia, reordenando toda una secuencia de hechos respecto al punto narrativo de referencia: *recordó todo lo que había vivido, cómo había llegado sin nada y cómo había construido, poco a poco, una vida nueva*.\n\nDominar esta combinación exige mantener la coherencia del punto de vista temporal: cada verbo debe anclarse al momento de la historia que se narra, no al momento en que se habla.",
    "examples": [
      "Cuando por fin llegamos al pueblo, ya había anochecido y las calles estaban desiertas.",
      "Mientras terminaba de vestirme, oí un ruido extraño que venía del piso de abajo.",
      "Nos contó que, antes de mudarse, había vivido diez años en el extranjero.",
      "Aquel verano comprendió por fin lo que había significado tanto esfuerzo."
    ],
    "related": [
      "es-futuro-perfecto",
      "es-estilo-indirecto-avanzado",
      "es-matices-modo-verbal"
    ]
  },
  {
    "id": "es-conectores-discurso-complejo",
    "topic": "conjunctions",
    "level": "C1",
    "language": "es",
    "title": "Conectores de causa, consecuencia y concesión en el discurso complejo",
    "summary": "Un repertorio amplio de conectores causales, consecutivos y concesivos permite estructurar la argumentación con precisión y evitar la repetición constante de «porque» y «pero».",
    "body": "Entre los conectores **causales**, `ya que`, `puesto que` y `dado que` introducen una causa que el interlocutor ya conoce o puede dar por conocida, a diferencia de `porque`, que suele aportar información nueva: *puesto que ya conocéis los antecedentes, pasaré directamente a las conclusiones*.\n\nEntre los **consecutivos**, `así que` y `de modo que` funcionan en indicativo e introducen una consecuencia real y verificada: *llovió toda la noche, así que el partido se suspendió*. En cambio, la construcción `de ahí que` exige subjuntivo, porque presenta la consecuencia no como un hecho narrado directamente, sino como una deducción lógica del hablante: *el mercado se contrajo, de ahí que las previsiones se hayan revisado a la baja*.\n\nLos conectores **concesivos** cultos —`si bien`, `a pesar de que`, `pese a que`— permiten alternar entre indicativo y subjuntivo con el mismo matiz de certeza frente a irrelevancia que ya se observa con `aunque`: *si bien los resultados fueron positivos, el comité decidió no ampliar el presupuesto*.\n\nPara enlazar párrafos enteros, más allá de la oración, resultan útiles marcadores como `no obstante`, `en cambio`, `por consiguiente` o `en definitiva`, que organizan el discurso sin necesidad de repetir conjunciones simples y confieren al texto una cohesión propia del registro académico o profesional.\n\nEl dominio de este repertorio permite matizar con precisión el tipo de relación lógica entre las ideas —causa conocida frente a causa nueva, consecuencia constatada frente a consecuencia deducida— y evita la monotonía sintáctica típica de los niveles intermedios.",
    "examples": [
      "Dado que ya se ha debatido el tema en profundidad, propongo pasar directamente a la votación.",
      "La demanda cayó de forma drástica, de ahí que la empresa haya decidido reducir la producción.",
      "Pese a que las críticas fueron duras, el director mantuvo su propuesta sin cambios.",
      "El proyecto se retrasó considerablemente; no obstante, el resultado final superó las expectativas."
    ],
    "related": [
      "es-oraciones-complejas",
      "es-subjuntivo-adverbiales",
      "es-relativos-avanzados"
    ]
  },
  {
    "id": "es-deseos-hipoteticos-pasado",
    "topic": "conditionals",
    "level": "C1",
    "language": "es",
    "title": "Deseos y situaciones hipotéticas irreales en el pasado",
    "summary": "Para lamentar algo que no ocurrió o imaginar un pasado alternativo, el español recurre al pluscuamperfecto de subjuntivo combinado con el condicional compuesto o con la propia forma en -ra.",
    "body": "Cuando se desea expresar un **arrepentimiento** por algo que no sucedió, se emplea `ojalá` seguido del pluscuamperfecto de subjuntivo: *ojalá hubiera estudiado más antes del examen*. La irrealidad del deseo queda marcada precisamente por situarlo en un tiempo que ya no puede alterarse.\n\nLa **tercera condicional**, que imagina un resultado distinto para un hecho pasado, sigue la estructura `si` + pluscuamperfecto de subjuntivo, con el condicional compuesto —o, en un registro más literario, la propia forma en `-ra`— en la oración principal: *si hubiera salido antes, habría cogido el tren*, equivalente a *si hubiera salido antes, hubiera cogido el tren*. Ambas variantes conviven en el uso culto, aunque la primera es más frecuente en el habla general.\n\nLa comparación irreal introducida por `como si` exige siempre subjuntivo, generalmente en pluscuamperfecto cuando se refiere a un estado pasado ya concluido: *hablaba del tema como si lo hubiera vivido en primera persona*, aunque en realidad no lo hubiera vivido.\n\nOtro recurso frecuente es `quién` seguido de imperfecto o pluscuamperfecto de subjuntivo para expresar un deseo imposible con matiz exclamativo: *¡quién hubiera estado allí para verlo!*\n\nEstas estructuras comparten un rasgo común: todas sitúan la hipótesis en un momento ya cerrado, de modo que el hablante no plantea una posibilidad futura, sino una alternativa que el tiempo ha dejado definitivamente descartada.",
    "examples": [
      "Ojalá me hubieran avisado a tiempo; habría cambiado por completo mis planes.",
      "Si hubiéramos reservado con antelación, no habríamos tenido que hacer cola durante horas.",
      "Actuó como si nunca hubiera oído hablar del asunto, aunque todos sabíamos que mentía.",
      "¡Quién hubiera imaginado que aquel encuentro cambiaría toda su vida!"
    ],
    "related": [
      "es-subjuntivo-adverbiales",
      "es-futuro-perfecto",
      "es-matices-modo-verbal"
    ]
  },
  {
    "id": "es-voz-pasiva-avanzada",
    "topic": "passive",
    "level": "C1",
    "language": "es",
    "title": "La voz pasiva avanzada: pasiva perifrástica, pasiva refleja y estar + participio",
    "summary": "El español dispone de tres recursos para despersonalizar la acción verbal, cada uno con un registro y un matiz aspectual distintos.",
    "body": "La **pasiva perifrástica** (`ser` + participio) traslada el objeto directo de la oración activa a sujeto paciente y permite introducir el agente con `por`: *el proyecto fue aprobado por el comité*. En español, a diferencia del inglés, este recurso es propio de registros formales, periodísticos o administrativos, y suena artificial en la lengua oral cotidiana.\n\nPor ello, en el habla espontánea se prefiere casi siempre la **pasiva refleja**, construida con `se` más el verbo en tercera persona, sin mención explícita del agente: *se aprobó el proyecto*, *se firmaron los contratos ayer*. Esta estructura enfoca el proceso y desplaza por completo el interés hacia quién lo ejecuta.\n\nUn tercer recurso, la construcción **estar + participio**, no es propiamente una pasiva de proceso, sino la expresión de un **estado resultante**: *la puerta está cerrada* no describe la acción de cerrar, sino la situación consecuente. Confundir esta estructura con la pasiva perifrástica es un error frecuente en niveles intermedios.\n\nEn textos de nivel avanzado, además, aparece la **pasiva refleja con complemento de persona introducido por `a`** cuando el sujeto paciente podría confundirse con el agente: *se felicitó a los ganadores*, donde `a los ganadores` no es sujeto sino objeto directo de persona, lo que explica por qué el verbo permanece en singular.\n\nEl uso excesivo de la pasiva con `ser`, calcado de otras lenguas, resulta poco natural en español; un hablante competente alterna estos tres recursos según el matiz de proceso, resultado o impersonalidad que necesite transmitir.",
    "examples": [
      "La nueva ley fue aprobada por unanimidad en la sesión de ayer.",
      "Se necesitan urgentemente voluntarios para la campaña de este fin de semana.",
      "Cuando llegamos, la sala ya estaba decorada y las mesas, colocadas.",
      "Se avisó a los vecinos de que el suministro quedaría cortado durante la mañana."
    ],
    "related": [
      "es-oraciones-complejas",
      "es-matices-modo-verbal",
      "es-relativos-avanzados"
    ]
  },
  {
    "id": "es-estilo-indirecto-avanzado",
    "topic": "reported-speech",
    "level": "C1",
    "language": "es",
    "title": "El estilo indirecto avanzado: transposiciones y matices pragmáticos",
    "summary": "Trasladar las palabras de otra persona a estilo indirecto exige transponer tiempos verbales, deícticos y, en ocasiones, adoptar formas intermedias entre la cita literal y el resumen.",
    "body": "Cuando el verbo introductorio está en pasado, el estilo indirecto obliga a retroceder los tiempos verbales del discurso original: el presente pasa a imperfecto, el pretérito perfecto o el indefinido pasan a pluscuamperfecto, y el futuro se transforma en condicional simple. Así, *«estoy cansado»* se convierte en *dijo que estaba cansado*, y *«he terminado el proyecto»* en *aseguró que había terminado el proyecto*.\n\nLos **deícticos** de tiempo y lugar también se transponen: `hoy` pasa a `ese día`, `mañana` a `al día siguiente`, `ayer` a `el día anterior`, `aquí` a `allí`. Omitir esta transposición es uno de los errores más frecuentes, ya que produce un discurso ambiguo respecto al momento de referencia.\n\nEl verbo introductorio no siempre es `decir`: verbos como `sugerir`, `insistir en`, `pedir` o `exigir` reclaman subjuntivo en la subordinada, puesto que introducen un mandato o una petición y no una simple afirmación: *insistió en que llegáramos puntuales*, *nos pidió que no dijéramos nada*.\n\nUn recurso de nivel avanzado, muy presente en la narrativa literaria y periodística, es el **estilo indirecto libre**, que reproduce el pensamiento o las palabras de un personaje sin verbo introductorio ni marcas de subordinación explícitas, fundiendo la voz del narrador con la del personaje: *¿qué iba a hacer ahora? No tenía ni idea de por dónde empezar*.\n\nDominar estos matices permite reformular con precisión no solo el contenido de lo dicho, sino también la actitud —duda, mandato, ruego— con la que se dijo.",
    "examples": [
      "Me confesó que llevaba meses pensando en cambiar de trabajo.",
      "El director exigió que se revisaran todos los contratos antes del viernes.",
      "Nos explicó que, al día siguiente, saldría muy temprano hacia la costa.",
      "Ella lo miró en silencio: ¿cómo iba a explicarle todo lo que había pasado?"
    ],
    "related": [
      "es-narracion-tiempos-pasado",
      "es-subjuntivo-sustantivas",
      "es-matices-modo-verbal"
    ]
  },
  {
    "id": "es-subjuntivo-relativas",
    "topic": "relative-clauses",
    "level": "C1",
    "language": "es",
    "title": "El subjuntivo en las oraciones de relativo: antecedentes desconocidos o inexistentes",
    "summary": "El modo verbal dentro de una subordinada de relativo depende de si el antecedente se refiere a algo real y concreto o a algo hipotético, desconocido o negado.",
    "body": "Cuando el antecedente de una oración de relativo es un elemento **conocido, concreto o específico**, la subordinada va en indicativo, porque el hablante afirma su existencia con certeza: *tengo un compañero que habla cuatro idiomas*. Aquí se presupone que ese compañero existe realmente y se le atribuye una cualidad verificada.\n\nCuando, en cambio, el antecedente es **desconocido, indeterminado o meramente deseado**, la subordinada exige subjuntivo, porque no se afirma su existencia, sino que se busca o se imagina: *busco un compañero que hable cuatro idiomas*. La diferencia entre ambos ejemplos no está en el vocabulario, sino en si el hablante conoce ya a una persona concreta con esa cualidad.\n\nEste mismo mecanismo se aplica de forma sistemática cuando el antecedente se **niega explícitamente**: la negación convierte la existencia en algo inexistente, y el subjuntivo es entonces obligatorio: *no hay nadie que sepa resolver este problema*, *no existe ningún método que garantice el éxito total*.\n\nLas construcciones con **cuantificadores indefinidos** (`cualquiera que`, `quienquiera que`, `lo que sea que`) siguen el mismo principio de indeterminación y se combinan casi siempre con subjuntivo: *quienquiera que haya sido el responsable, deberá dar explicaciones*.\n\nEste contraste modal, sutil pero sistemático, permite al hablante avanzado señalar con un solo verbo si está describiendo una realidad constatada o formulando una condición todavía abierta.",
    "examples": [
      "Necesitamos un piso que tenga al menos tres habitaciones y buena luz natural.",
      "Conozco a alguien que podría echarte una mano con la mudanza.",
      "No hay ninguna solución que convenza a todas las partes por igual.",
      "Cualquier persona que llegue tarde deberá esperar fuera hasta el descanso."
    ],
    "related": [
      "es-relativos-avanzados",
      "es-subjuntivo-adverbiales",
      "es-oraciones-complejas"
    ]
  },
  {
    "id": "es-relativos-avanzados",
    "topic": "relative-clauses",
    "level": "C1",
    "language": "es",
    "title": "Las oraciones de relativo avanzadas: relativos compuestos y preposición más relativo",
    "summary": "Más allá de «que», el español dispone de una serie de pronombres y adverbios relativos que permiten precisar la referencia, incorporar preposiciones y remitir a ideas completas.",
    "body": "Cuando el antecedente exige una preposición, `que` se combina con el artículo determinado para formar `el que`, `la que`, `los que`, `las que`, o bien se sustituye por `el cual` y sus variantes, más habitual en registros formales: *la persona con la que hablé ayer*, *el edificio en el cual se firmó el tratado*.\n\nEl relativo neutro `lo que` —y, en registro más culto, `lo cual`— no remite a un sustantivo concreto, sino a **toda una idea o proposición anterior**: *llegó una hora tarde, lo que provocó que perdiéramos la reserva*. Confundirlo con `que` sin artículo es un error habitual, ya que este último necesita siempre un antecedente nominal explícito.\n\nEl posesivo relativo `cuyo` concuerda en género y número con el sustantivo que le sigue —el objeto poseído—, nunca con el poseedor: *el escritor cuyas novelas se publicaron póstumamente*, donde `cuyas` concuerda con `novelas`, no con `escritor`. Su uso, cada vez más restringido al registro escrito formal, distingue con claridad al hablante de nivel avanzado.\n\nLos adverbios relativos `donde`, `adonde`, `cuando` y `como` introducen subordinadas de relativo referidas a lugar, dirección, tiempo y modo respectivamente, y pueden sustituir a construcciones más pesadas con preposición más `que`: *la ciudad donde nací* equivale a *la ciudad en la que nací*.\n\nSaber alternar estas formas evita la repetición monótona de `que` y permite construir subordinadas más precisas y menos ambiguas en textos de cierta extensión.",
    "examples": [
      "El proyecto, cuyo presupuesto se había duplicado, fue finalmente aprobado por el consejo.",
      "No entendió del todo la explicación, lo cual generó cierta confusión entre los asistentes.",
      "Visitamos el pueblo donde pasaron su infancia mis abuelos.",
      "Los compañeros con los que colaboré aquel año siguen siendo mis mejores amigos."
    ],
    "related": [
      "es-subjuntivo-relativas",
      "es-oraciones-complejas",
      "es-conectores-discurso-complejo"
    ]
  },
  {
    "id": "es-oraciones-complejas",
    "topic": "clauses",
    "level": "C1",
    "language": "es",
    "title": "Estructuras de oraciones complejas: coordinación, yuxtaposición y subordinación",
    "summary": "Las oraciones compuestas del español se organizan en tres grandes mecanismos de enlace, cada uno con una relación lógica y un grado de dependencia distintos entre las cláusulas.",
    "body": "Una oración compuesta puede construirse mediante tres mecanismos. La **coordinación** une cláusulas de igual jerarquía sintáctica con nexos como `y`, `pero`, `o`, `sino`, `así que`, dando lugar a relaciones copulativas, adversativas, disyuntivas o consecutivas: *estudió toda la noche, pero el examen le resultó más difícil de lo esperado*.\n\nLa **yuxtaposición** enlaza cláusulas sin conector explícito, apoyándose únicamente en la puntuación o la entonación: *llegó, vio, venció*. Es un recurso estilístico que exige del lector reconstruir la relación lógica implícita entre las partes.\n\nLa **subordinación**, mecanismo más complejo, convierte una cláusula en constituyente de otra. Las subordinadas se clasifican en tres tipos según la función que desempeñan: las **sustantivas** funcionan como sujeto, complemento directo u otros complementos nominales (*me sorprende que no haya llamado*); las **adjetivas o de relativo** modifican a un sustantivo (*el libro que me prestaste*); y las **adverbiales** aportan circunstancias de tiempo, causa, finalidad, condición, concesión o consecuencia (*llegó tarde porque perdió el tren*).\n\nUn escrito de nivel avanzado combina estos tres mecanismos dentro de un mismo periodo, subordinando cláusulas dentro de cláusulas coordinadas: *aunque sabía que llegaría tarde, decidió terminar la reunión, porque consideraba que el asunto era urgente y no podía posponerse*.\n\nLa selección del nexo adecuado —y del modo verbal que este exige— es lo que distingue una redacción madura de una simplemente correcta.",
    "examples": [
      "Aunque el informe estaba casi terminado, prefirió revisarlo una vez más antes de enviarlo.",
      "Llovía a cántaros; decidimos, de todos modos, salir a caminar bajo el paraguas.",
      "El hecho de que nadie lo mencionara no significa que el problema no existiera.",
      "Trabajó con tanto ahínco que consiguió el ascenso antes de lo previsto."
    ],
    "related": [
      "es-subjuntivo-sustantivas",
      "es-subjuntivo-adverbiales",
      "es-relativos-avanzados",
      "es-conectores-discurso-complejo"
    ]
  },
  {
    "id": "es-matices-modo-verbal",
    "topic": "verbs",
    "level": "C1",
    "language": "es",
    "title": "Matices en la elección del modo verbal: indicativo, subjuntivo e imperativo",
    "summary": "El modo verbal no es un rasgo léxico fijo de cada estructura, sino una elección del hablante que refleja su actitud respecto a la certeza, la voluntad o la relevancia de lo que dice.",
    "body": "En español, el **modo** no depende exclusivamente de una lista de verbos o conjunciones que lo «exigen»; en muchas estructuras el hablante puede elegir entre indicativo y subjuntivo, y esa elección modifica el significado de la oración. Con `aunque`, por ejemplo, el indicativo presenta el obstáculo como un hecho asumido, mientras que el subjuntivo lo presenta como irrelevante o meramente hipotético para la decisión que se toma.\n\nVerbos como `sentir` o `temer` ilustran esta flexibilidad: con subjuntivo expresan una reacción emocional ante un hecho presupuesto (*siento que no puedas venir*), mientras que con indicativo, en ciertos contextos, se aproximan más a una percepción o creencia (*siento que algo no va bien*), matiz que distingue el sentimiento puro de la intuición o sospecha.\n\nEl **imperativo**, por su parte, solo existe en formas propias para la segunda persona afirmativa (`habla`, `venid`); en todos los demás casos —negativo, formal, o con pronombres de tercera persona— recurre a las formas del presente de subjuntivo: *no hables tan alto*, *hable usted más despacio*, *que pase el siguiente*. Este préstamo de formas no es casual: tanto la orden negada como la orden indirecta comparten con el subjuntivo el rasgo de no asertar un hecho, sino de intentar influir sobre una conducta.\n\nEn las peticiones corteses, el imperfecto de subjuntivo de `querer` (`quisiera`) suaviza la petición precisamente porque el subjuntivo, al alejarse de la afirmación directa, atenúa la imposición sobre el interlocutor: *quisiera pedirle un favor* resulta más cortés que *quiero pedirle un favor*.\n\nEn definitiva, el modo verbal en español funciona como un indicador pragmático de la actitud del hablante —certeza, deseo, cortesía, irrelevancia— más que como una simple regla mecánica asociada a determinadas palabras.",
    "examples": [
      "Aunque tiene razón en parte, no pienso cambiar de decisión por eso.",
      "Siento mucho que las cosas no hayan salido como esperabas.",
      "No cojas ese atajo de noche; es demasiado peligroso.",
      "Quisiera hacerle una pregunta antes de que termine la conferencia."
    ],
    "related": [
      "es-subjuntivo-sustantivas",
      "es-voz-pasiva-avanzada",
      "es-narracion-tiempos-pasado"
    ]
  },
  {
    "id": "es-subjuntivo-adverbiales",
    "topic": "subjunctive",
    "level": "C1",
    "language": "es",
    "title": "El subjuntivo en las oraciones subordinadas adverbiales",
    "summary": "En las subordinadas de tiempo, finalidad, concesión y condición, la elección del modo verbal marca si la circunstancia se presenta como un hecho real o como una eventualidad todavía no verificada.",
    "body": "Las subordinadas **temporales** referidas al futuro exigen siempre subjuntivo, ya que la acción todavía no se ha realizado y su cumplimiento es, por definición, incierto: *cuando termines, avísame*. En cambio, si la referencia es a un hecho habitual o pasado, se emplea indicativo: *cuando termino, siempre aviso*; *cuando terminé, avisé*.\n\nLas subordinadas **finales** introducidas por `para que`, `a fin de que` o `con el objeto de que` requieren subjuntivo de forma sistemática, puesto que expresan una finalidad todavía no alcanzada: *hablé más despacio para que me entendieran bien*.\n\nEl contraste más productivo en el nivel avanzado aparece en las **concesivas** con `aunque`: si el hablante presenta el obstáculo como un hecho real y conocido, usa indicativo (*aunque llueve, saldremos igual*); si lo presenta como una posibilidad hipotética o simplemente irrelevante para su decisión, usa subjuntivo (*aunque llueva, saldremos igual*). El significado cambia según el grado de certeza, no según una regla fija de vocabulario.\n\nCiertos nexos condicionales y modales exigen subjuntivo de manera invariable, independientemente del contexto: `a menos que`, `a no ser que`, `con tal de que`, `siempre que` (en su valor condicional) y `sin que`: *no firmaré el contrato a menos que se revisen antes las cláusulas*.\n\nComprender estas oposiciones permite matizar con precisión el grado de realidad, expectativa o irrelevancia que se atribuye a cada circunstancia dentro del periodo compuesto.",
    "examples": [
      "En cuanto recibas la confirmación, reenvíame el correo, por favor.",
      "Aunque insistieron mucho, no logramos convencerla de que cambiara de opinión.",
      "Te dejo la llave de repuesto por si acaso pierdes la tuya.",
      "Seguiré con el proyecto con tal de que me den el tiempo necesario."
    ],
    "related": [
      "es-subjuntivo-sustantivas",
      "es-subjuntivo-relativas",
      "es-deseos-hipoteticos-pasado"
    ]
  },
  {
    "id": "es-subjuntivo-sustantivas",
    "topic": "subjunctive",
    "level": "C1",
    "language": "es",
    "title": "El subjuntivo en las oraciones subordinadas sustantivas",
    "summary": "La elección entre indicativo y subjuntivo en las subordinadas sustantivas depende de si el verbo principal presenta la información como un hecho asertado o como algo deseado, dudoso o valorado.",
    "body": "Las oraciones subordinadas sustantivas introducidas por `que` funcionan como complemento directo del verbo principal. Cuando este verbo expresa **voluntad, deseo, ruego o mandato** (`querer`, `desear`, `pedir`, `exigir`), la subordinada exige subjuntivo siempre que el sujeto cambie: *quiero que vengas*, frente al infinitivo cuando el sujeto es el mismo: *quiero venir*.\n\nLos verbos de **sentimiento o valoración** (`alegrarse de`, `sentir`, `es una lástima que`, `me sorprende que`) también rigen subjuntivo, porque no asertan el hecho, sino que expresan una reacción emocional ante él: *me alegra que hayas aprobado*, donde el hecho de aprobar se presupone, pero lo que se comunica es la reacción, no la información en sí.\n\nEl contraste más revelador aparece con los verbos de **pensamiento y percepción** (`creer`, `pensar`, `suponer`): en forma afirmativa rigen indicativo, porque el hablante asume la veracidad de lo dicho (*creo que tiene razón*); pero al negarse, la afirmación se convierte en una posibilidad no confirmada y el verbo pasa a subjuntivo: *no creo que tenga razón*.\n\nEste mismo principio explica por qué, en preguntas retóricas o dubitativas, `creer` y `pensar` pueden admitir subjuntivo aun sin negación explícita: *¿tú crees que sea buena idea?*, donde el hablante ya muestra su propia duda al formular la pregunta.\n\nEn definitiva, el modo en estas subordinadas no depende de una lista cerrada de verbos, sino del grado de certeza o de la actitud —deseo, valoración, duda— con la que el hablante presenta la información.",
    "examples": [
      "Es imprescindible que todos los miembros del equipo estén informados antes del lunes.",
      "No creo que haya sido buena idea posponer la reunión otra vez.",
      "Me molesta que sigan llegando tarde a pesar de las advertencias.",
      "Dudo mucho que consigan terminar el proyecto en el plazo previsto."
    ],
    "related": [
      "es-oraciones-complejas",
      "es-subjuntivo-adverbiales",
      "es-subjuntivo-relativas"
    ]
  },
  {
    "id": "es-condicionales-mixtas-y-alternativas-a-si",
    "topic": "conditionals",
    "level": "C2",
    "language": "es",
    "title": "Condicionales mixtas y alternativas estructurales a si",
    "summary": "Un dominio nativo del condicional incluye periodos con referencias temporales cruzadas y recursos que expresan hipótesis sin recurrir jamás a la conjunción si.",
    "body": "Las gramáticas de nivel intermedio enseñan tres tipos de condicional, pero el uso real combina con frecuencia tiempos de distinto plano temporal en una misma oración: una condición pasada con consecuencia presente, o una condición presente con consecuencia pasada.\n\nEn *Si hubiera estudiado medicina, ahora sería médico*, la prótasis mira al pasado y la apódosis, al presente. En *Si fuera más disciplinado, no habría suspendido el examen*, ocurre lo contrario. Esta mezcla no es un error, sino la forma natural de razonar sobre causas y efectos que se proyectan en el tiempo.\n\nExisten además construcciones que expresan condición sin la conjunción `si`. El gerundio puede funcionar como prótasis (*Viviendo así, acabarás enfermo*); `de` + infinitivo compuesto sustituye a una condicional pasada de forma más compacta (*De haberlo sabido, habría venido*); y `como` + subjuntivo introduce una condición con matiz de advertencia o amenaza (*Como llegues tarde, te quedas sin plaza*).\n\nEstas alternativas no son intercambiables libremente: la construcción con `de` resulta habitual en la prensa y en el discurso oral culto por su economía, mientras que la inversión del subjuntivo sin `si` (*De haber sabido...*) pertenece a un registro más elevado, casi literario.\n\nReconocer estas variantes —y no solo producir el condicional canónico— es señal de una competencia gramatical plenamente asentada.",
    "examples": [
      "De haber sabido que llovería, habría traído paraguas.",
      "Si hubiese aceptado el puesto, hoy viviría en otro país.",
      "Como sigas así, te vas a arrepentir.",
      "A no ser que cambien de opinión, la reunión se cancelará."
    ],
    "related": [
      "es-el-subjuntivo-en-la-expresion-de-la-irrealidad",
      "es-subordinacion-concesiva-y-consecutiva-avanzada"
    ]
  },
  {
    "id": "es-pasiva-refleja-e-impersonalidad-con-se",
    "topic": "passive",
    "level": "C2",
    "language": "es",
    "title": "La pasiva refleja y las construcciones impersonales con se",
    "summary": "El se pasivo-reflejo y el se impersonal comparten forma superficial pero difieren en concordancia y en la posibilidad de expresar un agente, una distinción que genera ambigüedad incluso entre hablantes nativos.",
    "body": "La partícula `se` participa en dos construcciones que se confunden con frecuencia porque comparten apariencia superficial: la pasiva refleja y la impersonal con `se`. Distinguirlas exige atender a la concordancia verbal, no solo al significado.\n\nEn la pasiva refleja, el sustantivo que sigue al verbo es su sujeto gramatical, y el verbo concuerda con él en número: *Se venden pisos* (plural, porque *pisos* es el sujeto), *Se vende piso* (singular). Esta construcción es equivalente, en significado, a una pasiva con `ser` (*Los pisos son vendidos*), aunque mucho más natural en español.\n\nEn la impersonal con `se`, en cambio, no hay sujeto gramatical explícito y el verbo permanece siempre en tercera persona del singular, independientemente de lo que siga: *Se vive bien en esta ciudad*, *Se trabaja mucho en esta empresa*. Aquí no hay nada que concuerde con el verbo porque no hay paciente sintáctico, solo una generalización sobre las personas.\n\nLa ambigüedad surge cuando el complemento es una persona: *Se contrató a los mejores candidatos* no admite la concordancia plural (*se contrataron a los mejores candidatos* resulta agramatical para muchos hablantes) porque la `a` personal bloquea la lectura de sujeto paciente y fuerza la interpretación impersonal, con los candidatos como objeto directo humano.\n\nEsta distinción, aparentemente técnica, tiene consecuencias reales de estilo: la pasiva refleja permite omitir el agente sin que el texto suene evasivo, un recurso muy explotado en el lenguaje periodístico y administrativo.",
    "examples": [
      "Se alquilan habitaciones amplias y luminosas.",
      "Se vive con calma en los pueblos de la sierra.",
      "Se contrató a los mejores candidatos tras un largo proceso de selección.",
      "Se prohíbe fumar en todas las instalaciones del edificio."
    ],
    "related": [
      "es-ser-y-estar-matices-aspectuales-avanzados",
      "es-subordinacion-concesiva-y-consecutiva-avanzada"
    ]
  },
  {
    "id": "es-oraciones-de-relativo-cultas-cuyo-y-el-cual",
    "topic": "relative-clauses",
    "level": "C2",
    "language": "es",
    "title": "Oraciones de relativo cultas: cuyo, el cual y la elipsis del antecedente",
    "summary": "El registro culto dispone de relativos poco frecuentes en el habla espontánea, como cuyo o el cual, además de construcciones que omiten por completo el antecedente sin perder claridad.",
    "body": "El relativo `cuyo` expresa posesión y concuerda en género y número con el sustantivo poseído, no con el antecedente ni con el poseedor: *el autor cuya novela ganó el premio* (concuerda con *novela*, no con *autor*). Este relativo ha caído en desuso en el habla oral, sustituido por perífrasis como *el autor, cuya novela...* frente a *el autor que su novela...*, esta última considerada un error incluso en registros informales.\n\n`El cual`, `la cual`, `los cuales` y `las cuales` se emplean sobre todo tras preposiciones, especialmente las de más de una sílaba, donde `que` o `quien` resultarían ambiguos o forzados: *el proyecto mediante el cual se financió la investigación*, *la asociación a través de la cual llegó la ayuda*. Con preposiciones monosilábicas (*a*, *de*, *en*, *con*), `que` suele preferirse en el habla, mientras que `el cual` marca un registro más formal incluso en esos contextos.\n\nLa elipsis del antecedente es otro recurso culto: `quien` y `el que` pueden funcionar sin antecedente explícito, incorporando su significado (*persona que*) dentro de la propia forma relativa: *Quien mucho abarca, poco aprieta*; *El que avisa no es traidor*. Esta estructura, de sabor sentencioso, es habitual en refranes y en máximas.\n\nFinalmente, `lo cual` retoma como antecedente toda una proposición anterior, no un sustantivo puntual, y se distingue así de `lo que`, que puede introducir una relativa libre sin antecedente previo: *Aprobó el examen, lo cual alegró a toda la familia* frente a *Lo que dijo no tiene sentido*.",
    "examples": [
      "El científico cuyas investigaciones cambiaron la medicina moderna nunca recibió el reconocimiento merecido.",
      "Se creó un fondo mediante el cual se financian becas para estudiantes sin recursos.",
      "Quien siembra vientos recoge tempestades.",
      "Rechazó el ascenso, lo cual desconcertó a sus superiores."
    ],
    "related": [
      "es-elipsis-y-sustitucion-textual",
      "es-conectores-argumentativos-de-registro-culto"
    ]
  },
  {
    "id": "es-subordinacion-concesiva-y-consecutiva-avanzada",
    "topic": "clauses",
    "level": "C2",
    "language": "es",
    "title": "Subordinación concesiva y consecutiva más allá de aunque y por eso",
    "summary": "El español culto dispone de conectores concesivos y consecutivos que permiten construir periodos complejos, con matices de intensidad y modo que aunque y por eso no alcanzan a expresar.",
    "body": "La subordinación concesiva expresa un obstáculo que, pese a existir, no impide que se cumpla lo dicho en la oración principal. Más allá de `aunque`, el registro culto recurre a `a pesar de que`, `por más que`, `si bien` y `aun cuando`, cada uno con matices propios: `por más que` intensifica el esfuerzo o la reiteración de la acción concesiva (*Por más que insistió, no logró convencerlo*), mientras que `si bien` introduce la concesión con un tono más analítico, propio del ensayo.\n\nLa elección entre indicativo y subjuntivo tras estos nexos sigue el mismo principio que rige `aunque`: el indicativo presenta el obstáculo como un hecho conocido y verificado; el subjuntivo lo presenta como hipotético, desconocido o simplemente no asumido por el hablante como cierto.\n\nLa subordinación consecutiva, por su parte, expresa una consecuencia que se deriva de una causa o de un grado de intensidad. `De modo que` y `de manera que` introducen una consecuencia lógica directa; `tanto... que` y `tan... que` gradúan la intensidad de la causa (*Habló tan bajo que nadie lo entendió*); y `de ahí que`, ya mencionado entre los conectores argumentativos, exige obligatoriamente subjuntivo porque presenta la consecuencia como una inferencia del hablante, no como un hecho constatado directamente.\n\nCombinar varios de estos nexos en un mismo periodo —una concesiva seguida de una consecutiva— es habitual en la prosa argumentativa madura y exige mantener la coherencia modal a lo largo de toda la oración.",
    "examples": [
      "Por más que se esforzó, no consiguió terminar el informe a tiempo.",
      "Si bien los datos son preliminares, apuntan a una tendencia clara.",
      "Habló con tanta pasión que convenció incluso a los más escépticos.",
      "Aun cuando lloviera, la excursión seguiría adelante."
    ],
    "related": [
      "es-conectores-argumentativos-de-registro-culto",
      "es-el-subjuntivo-en-la-expresion-de-la-irrealidad"
    ]
  },
  {
    "id": "es-formacion-culta-de-palabras",
    "topic": "word-formation",
    "level": "C2",
    "language": "es",
    "title": "Formación culta de palabras: prefijos y sufijos de registro elevado",
    "summary": "El español dispone de un estrato de derivación culta, de origen grecolatino, que permite crear términos abstractos y técnicos y que se opone a los recursos derivativos más coloquiales.",
    "body": "Junto a los sufijos de uso cotidiano, el español conserva un estrato derivativo de origen grecolatino que produce el vocabulario abstracto y técnico propio de la prosa culta y académica. Reconocerlo y saber emplearlo activamente distingue una redacción sofisticada de una simplemente correcta.\n\nLos sufijos `-ción` / `-sión` forman sustantivos de acción a partir de verbos (*implementar → implementación*); `-idad` forma sustantivos abstractos de cualidad a partir de adjetivos (*complejo → complejidad*); `-ismo` designa doctrinas, movimientos o actitudes (*idealismo*, *pragmatismo*); e `-ista` forma el nombre de quien practica o defiende algo (*idealista*).\n\nEntre los prefijos cultos, `pre-` y `post-` sitúan un hecho en el tiempo respecto a otro (*preindustrial*, *posmoderno*); `anti-` marca oposición (*antisistema*); `macro-` y `micro-` gradúan la escala de un fenómeno (*macroeconomía*, *microgestión*); y `extra-` indica exceso o exterioridad (*extraoficial*).\n\nEste registro contrasta con la derivación más coloquial, que emplea sufijos como `-azo` para intensificar o dar valor aumentativo-golpe (*portazo*, *cañonazo*) o `-ísimo` para el superlativo enfático (*carísimo*). Ninguno de estos últimos resultaría inadecuado en un texto técnico, pero tampoco aporta la precisión conceptual que exige.\n\nEl dominio de la derivación culta permite, además, acuñar términos nuevos con naturalidad —una habilidad que solo se adquiere tras una exposición prolongada a la prosa académica y periodística de calidad.",
    "examples": [
      "La sobreexplotación de recursos plantea un problema de sostenibilidad global.",
      "Su discurso resultó marcadamente antisistema.",
      "La macroeconomía y la microeconomía analizan la realidad desde escalas distintas.",
      "El periodo posindustrial trajo consigo una reconfiguración del mercado laboral."
    ],
    "related": [
      "es-connotacion-y-matices-lexicos",
      "es-registros-de-lengua-y-marcadores-gramaticales"
    ]
  },
  {
    "id": "es-connotacion-y-matices-lexicos",
    "topic": "collocations",
    "level": "C2",
    "language": "es",
    "title": "Connotación y matices en la elección entre sinónimos próximos",
    "summary": "Palabras aparentemente sinónimas difieren en connotación, intensidad y combinaciones habituales, y elegir la correcta es una marca decisiva de dominio nativo del léxico.",
    "body": "El diccionario puede presentar *flaco*, *delgado* y *esbelto* como sinónimos, pero ningún hablante nativo los usa indistintamente. *Delgado* es neutro y descriptivo; *esbelto* añade una connotación estética positiva; *flaco*, en muchos contextos, sugiere delgadez excesiva o incluso preocupante. La diferencia no está en el referente, sino en la valoración implícita.\n\nLo mismo ocurre con los verbos que designan la muerte: *morir* es el término neutro; *fallecer* pertenece a un registro formal y eufemístico, propio de esquelas y comunicados; *palmarla* o *estirar la pata* son coloquiales, casi irreverentes, e inapropiados en un contexto de duelo real.\n\nLa combinación habitual de una palabra con otras —su colocación— también restringe su uso más allá del significado puro. Se dice *cometer un error* pero no *hacer un error*; se dice *tomar una decisión* pero no *coger una decisión* en la mayoría de los registros estándar. Estas restricciones no derivan de una regla lógica, sino del uso consolidado, y solo la exposición extensa al idioma las hace intuitivas.\n\nUn hablante de nivel C2 no solo reconoce el significado denotativo de un término, sino que anticipa la reacción del interlocutor ante su connotación: elegir *económico* en lugar de *barato* en una conversación de ventas, por ejemplo, evita la sugerencia implícita de baja calidad que *barato* puede transmitir.\n\nEste tipo de precisión léxica es, junto con el control del registro, uno de los aspectos más difíciles de automatizar y uno de los que más distingue a un hablante casi nativo.",
    "examples": [
      "Prefiero un producto económico a uno simplemente barato.",
      "La familia comunicó que su padre había fallecido esa misma mañana.",
      "Cometió un error de cálculo que nadie detectó a tiempo.",
      "Es delgada, pero de una delgadez que preocupa a su médico."
    ],
    "related": [
      "es-modismos-y-coloquialismos-restricciones-de-registro",
      "es-formacion-culta-de-palabras"
    ]
  },
  {
    "id": "es-conectores-argumentativos-de-registro-culto",
    "topic": "discourse",
    "level": "C2",
    "language": "es",
    "title": "Conectores argumentativos y marcadores del discurso de registro culto",
    "summary": "Más allá de pero y por eso, el español culto dispone de un repertorio de conectores que estructuran la argumentación, matizan el contraste y organizan el texto con precisión.",
    "body": "Un texto argumentativo de nivel nativo se distingue menos por el vocabulario que por la red de conectores que organiza las ideas y guía al lector a través de ellas. Estos marcadores no añaden información proposicional: señalan la relación lógica entre segmentos del discurso.\n\nPara retomar un argumento tras una digresión o para introducir un contraste matizado, se recurre a `ahora bien` o `dicho esto`, ambos más suaves que `pero` porque reconocen el valor de lo dicho antes de contraargumentar. `No obstante` y `con todo` cumplen una función similar en registro más formal, típico del ensayo académico.\n\nPara reformular o precisar lo ya expresado, `dicho de otro modo`, `es decir` y `en otras palabras` permiten reescribir una idea con mayor claridad sin repetir literalmente el enunciado anterior. Para introducir una conclusión que se desprende naturalmente de lo expuesto, `así las cosas`, `de ahí que` (seguido de subjuntivo) y `en consecuencia` marcan una relación causal explícita.\n\nAlgunos marcadores cumplen una función metadiscursiva, es decir, comentan la propia organización del texto: `cabe señalar`, `conviene precisar` o `huelga decir` anuncian el estatus de lo que sigue —una precisión necesaria, una obviedad, una advertencia— antes incluso de que el contenido aparezca.\n\nUsar estos conectores con precisión, evitando la acumulación mecánica, es uno de los rasgos más fiables de un dominio verdaderamente avanzado del español escrito.",
    "examples": [
      "El proyecto es ambicioso; ahora bien, los plazos previstos resultan poco realistas.",
      "Cabe señalar que ninguno de los estudios citados controla la variable socioeconómica.",
      "La empresa redujo costes; de ahí que los beneficios hayan aumentado este trimestre.",
      "No se trata, dicho sea de paso, de un fenómeno exclusivo de las grandes ciudades."
    ],
    "related": [
      "es-subordinacion-concesiva-y-consecutiva-avanzada",
      "es-elipsis-y-sustitucion-textual"
    ]
  },
  {
    "id": "es-modismos-y-coloquialismos-restricciones-de-registro",
    "topic": "idioms",
    "level": "C2",
    "language": "es",
    "title": "Modismos y coloquialismos: significado no composicional y restricciones de registro",
    "summary": "Los modismos españoles no se traducen palabra por palabra y, además, llevan asociada una restricción de registro y de variedad geográfica que conviene conocer antes de emplearlos.",
    "body": "Un modismo es una combinación fija cuyo significado no se deduce de la suma de sus palabras: *meter la pata* no habla de pies ni de introducir nada, sino de cometer un error embarazoso. Comprender esta no composicionalidad es el primer paso; el segundo, más difícil, es saber en qué contexto resulta apropiado usarla.\n\nMuchos modismos pertenecen inequívocamente al registro coloquial y resultarían fuera de lugar en un informe, una carta formal o un discurso institucional: *tomar el pelo* (burlarse de alguien), *estar en las nubes* (estar distraído) o *no dar pie con bola* (equivocarse repetidamente) pertenecen a la conversación cotidiana, no a la prosa técnica.\n\nOtros modismos, en cambio, han pasado al registro estándar y aparecen incluso en la prensa seria: *poner las cartas sobre la mesa*, *dar la talla* o *quedarse en el tintero* se emplean con naturalidad en contextos bastante formales, señal de que la frontera entre coloquial y estándar es gradual, no binaria.\n\nA esto se suma la variación geográfica: expresiones habituales en España (*flipar*, *molar*) pueden sonar extrañas o directamente desconocidas en gran parte de Hispanoamérica, y viceversa (*qué chévere*, *ni de vainas*). Un hablante de nivel C2 no solo entiende estos modismos, sino que calibra su uso según el interlocutor y el contexto geográfico y social.\n\nEl error más frecuente al aprender modismos no es desconocerlos, sino aplicarlos en el registro equivocado.",
    "examples": [
      "Metí la pata al mencionar su divorcio delante de toda la familia.",
      "En la reunión, por fin puso las cartas sobre la mesa.",
      "Llevaba media hora hablando y yo estaba en las nubes.",
      "Ese comentario se quedó en el tintero por prudencia."
    ],
    "related": [
      "es-registros-de-lengua-y-marcadores-gramaticales",
      "es-connotacion-y-matices-lexicos"
    ]
  },
  {
    "id": "es-elipsis-y-sustitucion-textual",
    "topic": "style",
    "level": "C2",
    "language": "es",
    "title": "La elipsis y los mecanismos de sustitución para evitar la redundancia",
    "summary": "Un texto elegante en español evita repetir palabras mediante la elipsis y un repertorio de formas sustitutivas que un hablante no nativo suele infrautilizar.",
    "body": "La redundancia léxica es uno de los rasgos que delatan una prosa no nativa. El español culto dispone de dos recursos complementarios para evitarla: la elipsis, que omite un elemento recuperable por el contexto, y la sustitución, que lo reemplaza por una forma más económica.\n\nLa elipsis verbal es especialmente productiva en estructuras coordinadas: *Juan compró el pan; María, la leche* omite el verbo *compró* en la segunda cláusula porque el contexto lo recupera sin ambigüedad. La coma sustituye entonces a la conjunción o al verbo elidido, y su presencia es obligatoria para señalar el vacío estructural.\n\nEntre los mecanismos de sustitución nominal, la construcción `el de` / `la de` / `los de` permite retomar un sustantivo ya mencionado sin repetirlo: *Mi coche es más rápido que el de mi hermano*. El neutro `lo` cumple una función similar con referentes no nominales, es decir, con ideas o proposiciones completas: *Lo dijo, y lo dijo sin dudar* retoma toda la acción anterior, no un sustantivo concreto.\n\nEl relativo `lo cual`, distinto de `lo que` en su uso más habitual, retoma también una proposición entera como antecedente, y resulta especialmente útil para encadenar una consecuencia sin repetir el enunciado previo: *Rechazó la oferta, lo cual sorprendió a todos*.\n\nEmplear estos recursos con naturalidad —sin caer en la elipsis excesiva, que oscurece el sentido— es uno de los indicadores más finos de fluidez real en la escritura.",
    "examples": [
      "Pedro llegó temprano; su hermana, tarde.",
      "Este vino es mejor que el de la otra bodega.",
      "Decidió renunciar, lo cual nadie esperaba.",
      "Lo prometió, y lo cumplió sin que nadie se lo recordara."
    ],
    "related": [
      "es-conectores-argumentativos-de-registro-culto",
      "es-oraciones-de-relativo-cultas-cuyo-y-el-cual"
    ]
  },
  {
    "id": "es-registros-de-lengua-y-marcadores-gramaticales",
    "topic": "style",
    "level": "C2",
    "language": "es",
    "title": "Registros de lengua y sus marcadores gramaticales",
    "summary": "El español distingue formal, estándar y coloquial no solo por el vocabulario, sino por opciones gramaticales concretas: pronombres de tratamiento, construcciones impersonales y desviaciones toleradas.",
    "body": "Modular el registro en español exige algo más que elegir palabras cultas o informales: implica decisiones gramaticales sistemáticas que un hablante nativo aplica de forma casi automática y que un aprendiz de nivel C2 debe controlar conscientemente.\n\nEl pronombre de tratamiento marca la formalidad de manera explícita. `Usted` exige la tercera persona verbal y suele acompañarse de estructuras más elaboradas (*¿Sería tan amable de...?*); `tú` o `vos`, según la zona, permiten construcciones más directas. En textos administrativos, la impersonalidad sustituye por completo el trato directo: *Se ruega abstenerse de fumar* evita nombrar al destinatario.\n\nEn el registro más informal, algunas desviaciones respecto a la norma académica —sin ser incorrectas en sentido comunicativo— funcionan como marcadores sociolectales: el `dequeísmo` (*pienso de que...*) y el `queísmo` (*me acuerdo que...*, en lugar de *me acuerdo de que...*) se oyen con frecuencia en el habla espontánea, pero se evitan sistemáticamente en la escritura cuidada.\n\nEl `leísmo` referido a persona (*le vi ayer*, por *lo vi ayer*) está aceptado por la norma en ciertas zonas de España y funciona casi como un rasgo de registro estándar allí, mientras que en gran parte de Hispanoamérica se percibe como desviación.\n\nReconocer estos marcadores permite no solo producir el registro adecuado, sino también interpretar correctamente el nivel de formalidad y el origen geográfico de quien habla.",
    "examples": [
      "¿Sería tan amable de indicarme dónde queda la estación?",
      "Se ruega no acceder a esta zona sin autorización.",
      "Pienso que deberíamos posponer la reunión (frente al coloquial pienso de que...).",
      "Le vi salir de la reunión visiblemente enfadado."
    ],
    "related": [
      "es-modismos-y-coloquialismos-restricciones-de-registro",
      "es-connotacion-y-matices-lexicos"
    ]
  },
  {
    "id": "es-ser-y-estar-matices-aspectuales-avanzados",
    "topic": "verbs",
    "level": "C2",
    "language": "es",
    "title": "Ser y estar: matices aspectuales que persisten en el nivel avanzado",
    "summary": "Más allá de la oposición esencia/estado, ser y estar cambian el significado mismo de ciertos adjetivos y expresan distinciones aspectuales que solo un uso muy fino permite dominar.",
    "body": "La distinción entre `ser` y `estar` se enseña temprano como esencia frente a estado transitorio, pero esa regla resulta insuficiente para explicar los usos más sofisticados que persisten en errores incluso en hablantes de nivel avanzado.\n\nCon ciertos adjetivos, `ser` y `estar` no marcan permanencia frente a temporalidad, sino que cambian por completo el significado de la palabra: *ser listo* significa ser inteligente; *estar listo*, estar preparado. *Ser rico* indica riqueza económica; *estar rico*, que algo sabe bien. *Ser verde* describe un color; *estar verde*, falta de madurez, ya sea literal o figurada.\n\nLa construcción `estar + gerundio` añade otra capa aspectual: no describe un estado, sino una acción en curso observada desde dentro de su desarrollo, con un matiz casi evidencial. *Está lloviendo* no es intercambiable con *llueve*: la primera implica que el hablante constata el hecho en este preciso momento, quizá mirando por la ventana.\n\nFinalmente, `ser + participio` construye la pasiva propiamente dicha, centrada en la acción y su agente (*El edificio fue diseñado por un arquitecto famoso*), mientras que `estar + participio` describe el estado resultante de una acción ya concluida, sin foco en quién la realizó (*El edificio está diseñado con criterios sostenibles*). Confundir ambas construcciones altera sutilmente el foco informativo de la oración.\n\nEstos matices no dependen de reglas cerradas, sino de la interacción entre el verbo copulativo y el significado léxico del adjetivo o participio que lo acompaña.",
    "examples": [
      "Es muy listo, pero nunca está listo a tiempo para nada.",
      "El café está buenísimo esta mañana.",
      "Estaba lloviendo cuando salimos de casa.",
      "La reforma está terminada, aunque todavía no ha sido inaugurada oficialmente."
    ],
    "related": [
      "es-pasiva-refleja-e-impersonalidad-con-se",
      "es-connotacion-y-matices-lexicos"
    ]
  },
  {
    "id": "es-el-subjuntivo-en-la-expresion-de-la-irrealidad",
    "topic": "subjunctive",
    "level": "C2",
    "language": "es",
    "title": "El subjuntivo en la expresión de la irrealidad y el deseo",
    "summary": "A este nivel, el reto no es saber cuándo aparece el subjuntivo, sino dominarlo en oraciones sin verbo principal y en la correlación temporal completa entre sus formas simples y compuestas.",
    "body": "Al alcanzar el nivel C2, el subjuntivo deja de ser una cuestión de reconocimiento —tras verbos de deseo, duda o influencia— para convertirse en una herramienta de matiz fino, especialmente en cláusulas independientes y en la correlación de tiempos.\n\nCon `ojalá` el subjuntivo es obligatorio y la elección entre presente (*ojalá llueva*) e imperfecto (*ojalá lloviera*) no depende de la gramática, sino del grado de esperanza que el hablante atribuye al hecho. Con `quizá` o `tal vez`, la alternancia subjuntivo/indicativo tampoco es una regla cerrada: refleja cuánta convicción quiere transmitir quien habla.\n\nLa construcción `que` + subjuntivo, sin verbo matriz explícito, funciona como elipsis de un verbo performativo tácito (*deseo que...*, *ordeno que...*): *Que tengas suerte*, *Que en paz descanse*. Un hablante nativo la produce sin pensar en la elipsis subyacente; reconstruirla conscientemente ayuda a fijar el matiz.\n\nEn cuanto a la correlación temporal, el pretérito perfecto de subjuntivo (`haya + participio`) marca anterioridad respecto a un presente, mientras que el pluscuamperfecto (`hubiera` o `hubiese + participio`) la marca respecto a un pasado. Las formas en `-ra` y `-se` son intercambiables en casi todo contexto, salvo que `-ra` conserva, en registro literario, un uso adicional como sustituto estilístico del pluscuamperfecto de indicativo.\n\nDominar estos matices —y no solo la alternancia básica— es lo que separa una prosa correcta de una prosa verdaderamente nativa.",
    "examples": [
      "Ojalá hubiera llegado a tiempo; quizá todavía estemos a tiempo de arreglarlo.",
      "Que Dios te bendiga, hijo mío.",
      "No es que no quisiera ayudarte, es que no pude.",
      "Con tal de que hubieses avisado, lo habríamos entendido de otro modo."
    ],
    "related": [
      "es-condicionales-mixtas-y-alternativas-a-si",
      "es-subordinacion-concesiva-y-consecutiva-avanzada"
    ]
  }
];
