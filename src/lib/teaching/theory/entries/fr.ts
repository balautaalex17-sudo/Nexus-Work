import type { TheoryEntry } from "../types";

// The full A1–C2 FRENCH grammar syllabus (Learn · Théorie), the French
// counterpart of the English THEORY_ENTRIES. Same shape; every entry carries
// language: "fr" so the registry only ever shows it to a French learner. Ids are
// "fr-*"-namespaced (globally unique) and cross-links resolve within French only.
// Metalanguage is French — the notebook explains French grammar in French, exactly
// as the English notebook explains English in English. Light markdown only
// (paragraphs, **bold**, *italic*, `code`, "- " lists); NEVER raw HTML
// (isSafeEntry / scripts/check-theory.mjs enforce this). Authored from a standard
// A1→C2 French curriculum; flagged for a native-speaker proofread before the jury.

export const FR_THEORY_ENTRIES: TheoryEntry[] = [
  {
    "id": "fr-articles-definis-indefinis",
    "topic": "articles",
    "level": "A1",
    "language": "fr",
    "title": "Les articles définis et indéfinis",
    "summary": "Les articles définis (le, la, les) désignent une chose précise et les articles indéfinis (un, une, des) désignent une chose non précisée. Ils s'accordent en genre et en nombre avec le nom.",
    "body": "En français, on met presque toujours un **article** devant le nom.\n\nLes **articles définis** désignent une personne ou une chose précise, déjà connue : `le` (masculin singulier), `la` (féminin singulier), `l'` (devant une voyelle ou un *h* muet), `les` (pluriel).\n\n- *Le professeur parle. La table est grande. Les enfants jouent.*\n\nLes **articles indéfinis** désignent une chose non précisée, non identifiée : `un` (masculin singulier), `une` (féminin singulier), `des` (pluriel).\n\n- *J'ai un chat. Elle achète une robe. Il y a des livres sur la table.*\n\nDevant un nom qui commence par une **voyelle** ou un **h muet**, `le` et `la` deviennent `l'` : *l'ami, l'école, l'hôtel*.",
    "examples": [
      "Le chien de mon voisin est très gentil.",
      "J'ai vu un film hier soir.",
      "Les fleurs du jardin sont belles."
    ],
    "related": [
      "fr-genre-des-noms",
      "fr-pluriel-des-noms",
      "fr-adjectifs-demonstratifs"
    ]
  },
  {
    "id": "fr-genre-des-noms",
    "topic": "nouns",
    "level": "A1",
    "language": "fr",
    "title": "Le genre des noms",
    "summary": "En français, tous les noms sont soit masculins soit féminins. Il n'existe pas de règle absolue, mais certaines terminaisons donnent des indices utiles.",
    "body": "Chaque nom français a un **genre** : **masculin** ou **féminin**. Ce genre n'est pas toujours logique, il faut souvent l'apprendre avec le nom.\n\nCertaines terminaisons aident à deviner le genre. Sont souvent **masculins** les noms terminés par `-age`, `-ment`, `-eau` : *le fromage, le mouvement, le bureau*.\n\nSont souvent **féminins** les noms terminés par `-tion`, `-sion`, `-ée`, `-ure` : *la nation, la télévision, l'année, la voiture*.\n\nPour les personnes, le féminin s'ajoute souvent avec un `-e` : *un ami → une amie*, *un étudiant → une étudiante*. D'autres changent complètement : *un homme → une femme*.\n\nLe genre détermine le choix de l'article (`le/la`, `un/une`) et l'accord de l'adjectif.",
    "examples": [
      "Le café est chaud, la soupe est froide.",
      "C'est une bonne idée.",
      "Mon frère est étudiant et ma sœur est étudiante aussi."
    ],
    "related": [
      "fr-articles-definis-indefinis",
      "fr-accord-des-adjectifs",
      "fr-pluriel-des-noms"
    ]
  },
  {
    "id": "fr-pluriel-des-noms",
    "topic": "nouns",
    "level": "A1",
    "language": "fr",
    "title": "Le pluriel des noms",
    "summary": "En général, on forme le pluriel des noms en ajoutant un -s au singulier. Certains noms suivent des règles particulières.",
    "body": "La règle générale : on ajoute un `-s` au nom singulier pour former le pluriel : *un livre → des livres*, *une table → des tables*.\n\nQuelques cas particuliers :\n\n- Les noms terminés par `-s`, `-x` ou `-z` ne changent pas : *un pays → des pays*, *une voix → des voix*.\n- Les noms terminés par `-eau` ou `-eu` prennent un `-x` : *un bateau → des bateaux*, *un jeu → des jeux*.\n- Beaucoup de noms terminés par `-al` deviennent `-aux` : *un animal → des animaux*, *un cheval → des chevaux*.\n\nLe pluriel change souvent aussi l'article : `le/la` → `les`, `un/une` → `des`.",
    "examples": [
      "J'ai deux frères et trois sœurs.",
      "Les journaux sont sur la table.",
      "Il y a beaucoup d'animaux dans ce parc."
    ],
    "related": [
      "fr-genre-des-noms",
      "fr-articles-definis-indefinis"
    ]
  },
  {
    "id": "fr-pronoms-sujets",
    "topic": "pronouns",
    "level": "A1",
    "language": "fr",
    "title": "Les pronoms sujets",
    "summary": "Les pronoms sujets remplacent le nom qui fait l'action du verbe : je, tu, il/elle/on, nous, vous, ils/elles.",
    "body": "Les **pronoms sujets** sont : `je`, `tu`, `il`/`elle`/`on`, `nous`, `vous`, `ils`/`elles`.\n\n- `je` = la première personne (moi)\n- `tu` = une seule personne, de façon familière\n- `il` = un homme ou un nom masculin ; `elle` = une femme ou un nom féminin\n- `on` = utilisé très souvent à l'oral pour dire *nous* (\"On y va !\" = \"Nous y allons !\")\n- `nous` = plusieurs personnes, dont soi-même\n- `vous` = plusieurs personnes, ou une seule personne de façon polie (le vouvoiement)\n- `ils` = plusieurs hommes ou noms masculins ; `elles` = plusieurs femmes ou noms féminins\n\n`Je` devient `j'` devant une voyelle ou un *h* muet : *j'aime, j'habite*.",
    "examples": [
      "Je m'appelle Marie et tu t'appelles comment ?",
      "Nous habitons à Paris, et vous, où habitez-vous ?",
      "Ils travaillent le matin et elles travaillent le soir."
    ],
    "related": [
      "fr-etre-avoir-present",
      "fr-present-verbes-er",
      "fr-adjectifs-possessifs"
    ]
  },
  {
    "id": "fr-present-verbes-er",
    "topic": "tenses",
    "level": "A1",
    "language": "fr",
    "title": "Le présent des verbes réguliers en -er",
    "summary": "Les verbes réguliers en -er, comme parler, forment leur présent avec les terminaisons -e, -es, -e, -ons, -ez, -ent.",
    "body": "La majorité des verbes français se terminent par `-er` à l'infinitif (*parler, aimer, habiter, regarder*...). Pour former le **présent**, on enlève `-er` et on ajoute les terminaisons suivantes :\n\n- je parl`e`\n- tu parl`es`\n- il/elle/on parl`e`\n- nous parl`ons`\n- vous parl`ez`\n- ils/elles parl`ent`\n\nAttention : les terminaisons `-e`, `-es`, `-e` et `-ent` se prononcent de la même façon (le son n'est pas entendu), seule l'écriture change.",
    "examples": [
      "Je parle français et j'apprends l'anglais.",
      "Nous habitons dans une petite maison.",
      "Elle regarde la télévision tous les soirs."
    ],
    "related": [
      "fr-pronoms-sujets",
      "fr-present-verbes-ir-re",
      "fr-negation-ne-pas"
    ]
  },
  {
    "id": "fr-present-verbes-ir-re",
    "topic": "tenses",
    "level": "A1",
    "language": "fr",
    "title": "Le présent des verbes réguliers en -ir et -re",
    "summary": "Les verbes en -ir, comme finir, et en -re, comme attendre, ont leurs propres terminaisons régulières au présent.",
    "body": "Les verbes réguliers en `-ir` (type *finir*) forment le présent ainsi :\n\n- je fin`is`\n- tu fin`is`\n- il/elle/on fin`it`\n- nous fin`issons`\n- vous fin`issez`\n- ils/elles fin`issent`\n\nLes verbes réguliers en `-re` (type *attendre*) forment le présent ainsi :\n\n- j'attend`s`\n- tu attend`s`\n- il/elle/on attend (pas de terminaison écrite)\n- nous attend`ons`\n- vous attend`ez`\n- ils/elles attend`ent`\n\nD'autres verbes très courants comme *choisir* (comme *finir*) ou *vendre*, *entendre*, *répondre* (comme *attendre*) suivent le même modèle.",
    "examples": [
      "Tu finis tes devoirs avant le dîner.",
      "Nous attendons le bus depuis dix minutes.",
      "Elle répond toujours vite aux messages."
    ],
    "related": [
      "fr-present-verbes-er",
      "fr-pronoms-sujets",
      "fr-aller-faire-present"
    ]
  },
  {
    "id": "fr-etre-avoir-present",
    "topic": "verbs",
    "level": "A1",
    "language": "fr",
    "title": "Les verbes être et avoir au présent",
    "summary": "Être et avoir sont deux verbes irréguliers essentiels : être exprime l'identité ou l'état, avoir exprime la possession.",
    "body": "`Être` et `avoir` sont irréguliers et très utilisés.\n\n**Être** :\n\n- je `suis`\n- tu `es`\n- il/elle/on `est`\n- nous `sommes`\n- vous `êtes`\n- ils/elles `sont`\n\n**Avoir** :\n\n- j'`ai`\n- tu `as`\n- il/elle/on `a`\n- nous `avons`\n- vous `avez`\n- ils/elles `ont`\n\nOn utilise `être` pour dire qui on est, où on est, ou comment on est : *Je suis étudiant. Elle est contente.* On utilise `avoir` pour la possession ou l'âge : *J'ai un vélo. Elle a vingt ans.*",
    "examples": [
      "Je suis fatigué, j'ai besoin de dormir.",
      "Nous sommes en France et nous avons deux enfants.",
      "Tu as raison, elle est très gentille."
    ],
    "related": [
      "fr-pronoms-sujets",
      "fr-aller-faire-present",
      "fr-negation-ne-pas"
    ]
  },
  {
    "id": "fr-aller-faire-present",
    "topic": "verbs",
    "level": "A1",
    "language": "fr",
    "title": "Les verbes aller et faire au présent",
    "summary": "Aller et faire sont deux verbes irréguliers très fréquents, utilisés pour le mouvement, les activités et le futur proche.",
    "body": "**Aller** :\n\n- je `vais`\n- tu `vas`\n- il/elle/on `va`\n- nous `allons`\n- vous `allez`\n- ils/elles `vont`\n\n**Faire** :\n\n- je `fais`\n- tu `fais`\n- il/elle/on `fait`\n- nous `faisons`\n- vous `faites`\n- ils/elles `font`\n\n`Aller` exprime un déplacement (*Je vais à l'école*) mais sert aussi à former le **futur proche** : `aller` + infinitif : *Je vais manger, elle va partir.*\n\n`Faire` exprime une action ou une activité : *Il fait du sport. Nous faisons la cuisine.*",
    "examples": [
      "Demain, nous allons visiter le musée.",
      "Elle fait ses devoirs après l'école.",
      "Vous allez au cinéma ce soir ?"
    ],
    "related": [
      "fr-etre-avoir-present",
      "fr-pronoms-sujets",
      "fr-prepositions-de-lieu"
    ]
  },
  {
    "id": "fr-negation-ne-pas",
    "topic": "negation",
    "level": "A1",
    "language": "fr",
    "title": "La négation ne… pas",
    "summary": "Pour rendre une phrase négative, on place ne avant le verbe et pas après. Devant une voyelle, ne devient n'.",
    "body": "Pour dire qu'une chose n'est **pas** vraie, on entoure le verbe avec `ne` et `pas` : `ne` + verbe + `pas`.\n\n- *Je parle anglais.* → *Je ne parle pas anglais.*\n- *Il est content.* → *Il n'est pas content.*\n\nDevant une **voyelle** ou un **h muet**, `ne` devient `n'` : *je n'aime pas, elle n'habite pas ici*.\n\nÀ l'oral, dans une conversation familière, le `ne` est souvent supprimé : *\"Je sais pas\"* au lieu de *\"Je ne sais pas\"*. Mais à l'écrit, il faut toujours garder le `ne`.",
    "examples": [
      "Je ne comprends pas cette phrase.",
      "Elle n'aime pas le café.",
      "Nous ne sommes pas fatigués."
    ],
    "related": [
      "fr-present-verbes-er",
      "fr-etre-avoir-present",
      "fr-questions-est-ce-que"
    ]
  },
  {
    "id": "fr-questions-est-ce-que",
    "topic": "questions",
    "level": "A1",
    "language": "fr",
    "title": "Poser une question : est-ce que, l'inversion et l'intonation",
    "summary": "Il existe trois façons de poser une question en français : avec est-ce que, par inversion du sujet et du verbe, ou simplement avec l'intonation.",
    "body": "Il y a trois manières de poser une question **fermée** (réponse oui/non) en français.\n\n1. Avec **l'intonation** (à l'oral, très courant) : on garde l'ordre normal de la phrase et on monte la voix à la fin : *Tu viens ?*\n\n2. Avec **est-ce que** : on ajoute `est-ce que` devant la phrase affirmative : *Est-ce que tu viens ?*\n\n3. Avec **l'inversion** : on inverse le sujet et le verbe, reliés par un trait d'union (plus formel, surtout à l'écrit) : *Viens-tu ? Avez-vous fini ?*\n\nAvec `il`/`elle`/`on` et un verbe en `-e`, on ajoute un `-t-` pour faciliter la prononciation : *Parle-t-il français ?*",
    "examples": [
      "Est-ce que vous parlez français ?",
      "Avez-vous des questions ?",
      "Tu aimes ce film ?"
    ],
    "related": [
      "fr-mots-interrogatifs",
      "fr-negation-ne-pas",
      "fr-pronoms-sujets"
    ]
  },
  {
    "id": "fr-mots-interrogatifs",
    "topic": "questions",
    "level": "A1",
    "language": "fr",
    "title": "Les mots interrogatifs",
    "summary": "Où, quand, comment, pourquoi, combien, qui et que sont des mots interrogatifs qui servent à demander une information précise.",
    "body": "Les **mots interrogatifs** servent à demander une information précise, pas seulement oui ou non.\n\n- `où` = un lieu : *Où habites-tu ?*\n- `quand` = un moment : *Quand est-ce que tu pars ?*\n- `comment` = une manière : *Comment vas-tu ?*\n- `pourquoi` = une raison (on répond avec `parce que`) : *Pourquoi es-tu triste ?*\n- `combien` = une quantité : *Combien coûte ce livre ?*\n- `qui` = une personne : *Qui est cette femme ?*\n- `que`/`qu'` = une chose : *Que fais-tu ? Qu'est-ce que tu manges ?*\n\nOn place souvent le mot interrogatif au début de la phrase, suivi de `est-ce que` ou de l'inversion.",
    "examples": [
      "Où est-ce que tu vas ce week-end ?",
      "Pourquoi tu ne réponds pas ?",
      "Combien de frères et sœurs as-tu ?"
    ],
    "related": [
      "fr-questions-est-ce-que",
      "fr-prepositions-de-lieu"
    ]
  },
  {
    "id": "fr-accord-des-adjectifs",
    "topic": "adjectives",
    "level": "A1",
    "language": "fr",
    "title": "L'accord des adjectifs",
    "summary": "Les adjectifs s'accordent en genre et en nombre avec le nom qu'ils décrivent : on ajoute -e au féminin et -s au pluriel.",
    "body": "En français, l'**adjectif** s'accorde toujours avec le nom qu'il décrit : en **genre** (masculin/féminin) et en **nombre** (singulier/pluriel).\n\nAu féminin, on ajoute souvent un `-e` : *grand → grande*, *content → contente*. Si l'adjectif se termine déjà par `-e`, il ne change pas : *un livre facile, une leçon facile*.\n\nAu pluriel, on ajoute souvent un `-s` : *grand → grands*, *grande → grandes*.\n\nCertains adjectifs sont irréguliers : *beau → belle*, *nouveau → nouvelle*, *blanc → blanche*.\n\nEn général, l'adjectif se place **après** le nom (*une voiture rouge*), mais quelques adjectifs courts et fréquents se placent **avant** (*grand, petit, bon, beau, jeune, vieux*) : *un petit chat, une bonne idée*.",
    "examples": [
      "Elle porte une jolie robe bleue.",
      "Ce sont de grands appartements modernes.",
      "Il a un nouveau vélo rouge."
    ],
    "related": [
      "fr-genre-des-noms",
      "fr-adjectifs-possessifs",
      "fr-adjectifs-demonstratifs"
    ]
  },
  {
    "id": "fr-adjectifs-possessifs",
    "topic": "adjectives",
    "level": "A1",
    "language": "fr",
    "title": "Les adjectifs possessifs",
    "summary": "Les adjectifs possessifs (mon, ma, mes, ton, ta, tes...) indiquent à qui appartient une chose et s'accordent avec le nom possédé.",
    "body": "Les **adjectifs possessifs** indiquent la possession. Ils s'accordent avec le nom qui suit, PAS avec la personne qui possède.\n\n- pour **moi** : `mon` (masc.), `ma` (fém.), `mes` (pluriel) → *mon frère, ma sœur, mes parents*\n- pour **toi** : `ton`, `ta`, `tes` → *ton livre, ta maison, tes amis*\n- pour **lui/elle** : `son`, `sa`, `ses` → *son chat, sa voiture, ses enfants*\n- pour **nous** : `notre`, `notre`, `nos` → *notre ville, nos idées*\n- pour **vous** : `votre`, `votre`, `vos` → *votre travail, vos questions*\n- pour **eux/elles** : `leur`, `leur`, `leurs` → *leur maison, leurs enfants*\n\nAttention : devant un nom féminin qui commence par une voyelle, on utilise `mon`, `ton`, `son` (pas `ma/ta/sa`) pour faciliter la prononciation : *mon amie*, *ton école*.",
    "examples": [
      "Mon père et ma mère habitent à Lyon.",
      "C'est ton sac ou son sac ?",
      "Nous aimons notre quartier et nos voisins."
    ],
    "related": [
      "fr-genre-des-noms",
      "fr-pronoms-sujets",
      "fr-adjectifs-demonstratifs"
    ]
  },
  {
    "id": "fr-adjectifs-demonstratifs",
    "topic": "determiners",
    "level": "A1",
    "language": "fr",
    "title": "Les adjectifs démonstratifs",
    "summary": "Ce, cet, cette et ces servent à montrer une personne ou une chose précise ; ils s'accordent en genre et en nombre avec le nom.",
    "body": "Les **adjectifs démonstratifs** montrent ou désignent quelque chose de précis, comme le mot *this/that* en anglais.\n\n- `ce` devant un nom masculin singulier : *ce livre*\n- `cet` devant un nom masculin singulier qui commence par une voyelle ou un *h* muet : *cet homme, cet arbre*\n- `cette` devant un nom féminin singulier : *cette femme*\n- `ces` devant un nom pluriel (masculin ou féminin) : *ces livres, ces femmes*\n\nPour préciser \"celui-ci\" ou \"celui-là\", on peut ajouter `-ci` ou `-là` après le nom : *ce livre-ci* (proche), *ce livre-là* (loin).",
    "examples": [
      "Regarde cette photo, elle est magnifique.",
      "Cet hôtel est très confortable.",
      "Ces enfants jouent dans le parc tous les jours."
    ],
    "related": [
      "fr-articles-definis-indefinis",
      "fr-accord-des-adjectifs",
      "fr-genre-des-noms"
    ]
  },
  {
    "id": "fr-prepositions-de-lieu",
    "topic": "prepositions",
    "level": "A1",
    "language": "fr",
    "title": "Les prépositions de lieu",
    "summary": "Les prépositions de lieu comme à, dans, sur, sous, chez, devant et derrière situent une personne ou une chose dans l'espace.",
    "body": "Les **prépositions de lieu** indiquent où se trouve une personne ou une chose.\n\n- `à` = un lieu, souvent une ville : *Il habite à Paris.*\n- `dans` = à l'intérieur d'un espace : *Le chat est dans la boîte.*\n- `sur` = au-dessus d'une surface : *Le livre est sur la table.*\n- `sous` = en dessous : *Le chat dort sous la table.*\n- `chez` = au domicile ou au lieu de travail de quelqu'un : *Je vais chez le médecin.*\n- `devant` = en face de : *La voiture est devant la maison.*\n- `derrière` = à l'arrière de : *Le jardin est derrière la maison.*\n\n`À` se combine avec l'article défini : `à + le → au`, `à + les → aux` : *Je vais au marché, ils vont aux États-Unis.*",
    "examples": [
      "Les clés sont sur la table, dans la cuisine.",
      "Ce soir, je dîne chez mes grands-parents.",
      "L'école est devant la boulangerie et derrière la banque."
    ],
    "related": [
      "fr-aller-faire-present",
      "fr-articles-definis-indefinis",
      "fr-mots-interrogatifs"
    ]
  },
  {
    "id": "fr-passe-compose",
    "topic": "tenses",
    "level": "A2",
    "language": "fr",
    "title": "Le passé composé",
    "summary": "Le passé composé sert à parler d'actions terminées dans le passé. Il se forme avec l'auxiliaire avoir ou être au présent, suivi du participe passé.",
    "body": "Le **passé composé** est le temps le plus courant pour raconter des actions passées et terminées. Il se forme avec un **auxiliaire** au présent (`avoir` ou `être`) suivi du **participe passé** du verbe.\n\nLa majorité des verbes se conjuguent avec `avoir` :\n\n- *J'ai parlé avec le professeur.*\n- *Nous avons fini le travail.*\n\nUn petit groupe de verbes (souvent des verbes de mouvement comme *aller*, *venir*, *partir*, *sortir*, *rester*, *tomber*) utilisent `être`. Dans ce cas, le **participe passé s'accorde** avec le sujet, comme un adjectif :\n\n- *Il est parti tôt.* / *Elle est partie tôt.*\n- *Ils sont allés au cinéma.* / *Elles sont allées au cinéma.*\n\nPour former le participe passé, on utilise généralement les terminaisons `-é` (verbes en *-er*), `-i` (verbes en *-ir*) ou `-u` (beaucoup de verbes en *-re*), mais il existe aussi des formes irrégulières comme *fait*, *dit*, *pris* ou *mis*.",
    "examples": [
      "Hier soir, j'ai regardé un film avec ma sœur.",
      "Elle est née en France mais elle a grandi au Canada.",
      "Nous avons visité trois pays pendant les vacances."
    ],
    "related": [
      "fr-imparfait",
      "fr-verbes-pronominaux",
      "fr-futur-proche"
    ]
  },
  {
    "id": "fr-imparfait",
    "topic": "tenses",
    "level": "A2",
    "language": "fr",
    "title": "L'imparfait",
    "summary": "L'imparfait décrit des habitudes, des descriptions ou des actions en train de se dérouler dans le passé, sans indiquer leur fin.",
    "body": "L'**imparfait** sert à décrire le passé sans montrer de limite précise. On l'utilise pour :\n\n- Les **habitudes** passées : *Quand j'étais petit, je jouais dans le jardin tous les jours.*\n- Les **descriptions** (personnes, lieux, sentiments) : *Il faisait beau et les oiseaux chantaient.*\n- Une action **en cours** quand une autre action arrive : *Je dormais quand le téléphone a sonné.*\n\nLa formation est régulière pour presque tous les verbes : on prend le radical de la première personne du pluriel au présent (*nous parl-ons*) et on ajoute les terminaisons `-ais, -ais, -ait, -ions, -iez, -aient`. Seul le verbe `être` a un radical irrégulier : *j'étais, tu étais, il était...*\n\nLa différence avec le **passé composé** est importante : le passé composé montre une action précise et terminée, l'imparfait montre le décor ou la répétition.",
    "examples": [
      "Quand j'avais dix ans, j'habitais à la montagne.",
      "Il pleuvait beaucoup ce jour-là.",
      "Nous mangions quand elle est arrivée."
    ],
    "related": [
      "fr-passe-compose",
      "fr-futur-proche"
    ]
  },
  {
    "id": "fr-futur-proche",
    "topic": "tenses",
    "level": "A2",
    "language": "fr",
    "title": "Le futur proche",
    "summary": "Le futur proche exprime une action qui va bientôt se passer. Il se forme avec le verbe aller au présent suivi d'un infinitif.",
    "body": "Le **futur proche** est la manière la plus simple et la plus courante de parler du futur en français, surtout à l'oral. Il se forme avec :\n\n`aller` (au présent) + **infinitif**\n\n- *je vais partir*\n- *tu vas manger*\n- *elle va téléphoner*\n- *nous allons voyager*\n\nOn l'utilise pour une action **proche dans le temps** ou **déjà décidée** :\n\n- *Ce soir, je vais regarder un film.*\n- *Il va pleuvoir, prends un parapluie.*\n\nÀ la forme négative, `ne` et `pas` entourent le verbe `aller` : *Je **ne** vais **pas** sortir ce soir.*",
    "examples": [
      "Demain, nous allons visiter le musée.",
      "Attention, tu vas tomber !",
      "Ils vont déménager le mois prochain."
    ],
    "related": [
      "fr-passe-compose",
      "fr-imparfait"
    ]
  },
  {
    "id": "fr-verbes-pronominaux",
    "topic": "verbs",
    "level": "A2",
    "language": "fr",
    "title": "Les verbes pronominaux",
    "summary": "Les verbes pronominaux (comme se lever ou s'appeler) se conjuguent avec un pronom réfléchi qui correspond au sujet.",
    "body": "Les **verbes pronominaux** sont accompagnés d'un pronom réfléchi qui varie selon le sujet : `me, te, se, nous, vous, se`. Ce pronom se place juste avant le verbe.\n\nExemple avec *se lever* :\n\n- *je **me** lève*\n- *tu **te** lèves*\n- *il/elle **se** lève*\n- *nous **nous** levons*\n- *vous **vous** levez*\n- *ils/elles **se** lèvent*\n\nBeaucoup expriment une action que l'on fait sur soi-même (*se laver*, *s'habiller*, *se coucher*) ou une action réciproque (*ils **se** parlent tous les jours*).\n\nAu **passé composé**, tous les verbes pronominaux utilisent l'auxiliaire `être`, et le participe passé s'accorde généralement avec le sujet :\n\n- *Elle **s'est** levée à sept heures.*\n- *Ils **se sont** rencontrés à Paris.*\n\nÀ la forme négative, `ne` se place avant le pronom réfléchi : *Je **ne** me lève **pas** tôt le dimanche.*",
    "examples": [
      "Je me réveille à sept heures tous les matins.",
      "Elle s'est habillée rapidement avant de sortir.",
      "Nous nous voyons souvent le week-end."
    ],
    "related": [
      "fr-passe-compose",
      "fr-verbes-irreguliers-frequents"
    ]
  },
  {
    "id": "fr-verbes-irreguliers-frequents",
    "topic": "verbs",
    "level": "A2",
    "language": "fr",
    "title": "Les verbes irréguliers fréquents",
    "summary": "Des verbes comme venir, prendre, mettre, dire, vouloir et pouvoir sont très utilisés mais ont une conjugaison irrégulière à apprendre par cœur.",
    "body": "Certains verbes très fréquents ne suivent pas les conjugaisons régulières en *-er*, *-ir* ou *-re*. Il faut apprendre leurs formes directement.\n\nAu **présent** :\n\n- *venir* : je viens, tu viens, il vient, nous venons, vous venez, ils viennent\n- *prendre* : je prends, tu prends, il prend, nous prenons, vous prenez, ils prennent\n- *mettre* : je mets, tu mets, il met, nous mettons, vous mettez, ils mettent\n- *dire* : je dis, tu dis, il dit, nous disons, vous dites, ils disent\n- *vouloir* : je veux, tu veux, il veut, nous voulons, vous voulez, ils veulent\n- *pouvoir* : je peux, tu peux, il peut, nous pouvons, vous pouvez, ils peuvent\n\nAu **participe passé**, ces verbes sont aussi irréguliers : *venu* (venir), *pris* (prendre), *mis* (mettre), *dit* (dire), *voulu* (vouloir), *pu* (pouvoir).\n\n- *Elle **est venue** avec son frère.*\n- *J'**ai pris** le train de huit heures.*",
    "examples": [
      "Tu peux m'aider avec ce sac, s'il te plaît ?",
      "Ils ont mis leurs manteaux avant de sortir.",
      "Qu'est-ce que tu veux manger ce soir ?"
    ],
    "related": [
      "fr-verbes-pronominaux",
      "fr-passe-compose"
    ]
  },
  {
    "id": "fr-adverbes-maniere-frequence",
    "topic": "adverbs",
    "level": "A2",
    "language": "fr",
    "title": "Les adverbes de manière et de fréquence",
    "summary": "Les adverbes précisent comment ou à quelle fréquence une action se produit. Beaucoup se forment en ajoutant -ment à l'adjectif féminin.",
    "body": "Les **adverbes de manière** répondent à la question *comment ?*. Beaucoup se forment à partir de l'**adjectif au féminin** + le suffixe `-ment` :\n\n- *lent → lente → lentement*\n- *heureux → heureuse → heureusement*\n- *doux → douce → doucement*\n\nCertains adjectifs qui se terminent déjà par une voyelle utilisent leur forme masculine : *vrai → vraiment*, *poli → poliment*.\n\nLes **adverbes de fréquence** indiquent à quelle fréquence une action se produit : `toujours, souvent, parfois, quelquefois, rarement, jamais`. Ils se placent généralement **après le verbe** au présent, ou entre l'auxiliaire et le participe passé au passé composé :\n\n- *Je **vais souvent** au cinéma.*\n- *Elle a **toujours** aimé la musique.*\n\nAttention : `jamais` s'utilise avec `ne` : *Je **ne** mange **jamais** de viande.*",
    "examples": [
      "Il conduit prudemment en ville.",
      "Nous allons rarement au restaurant.",
      "Elle parle doucement pour ne pas réveiller le bébé."
    ],
    "related": [
      "fr-negation",
      "fr-comparatif-superlatif"
    ]
  },
  {
    "id": "fr-comparatif-superlatif",
    "topic": "comparatives",
    "level": "A2",
    "language": "fr",
    "title": "Le comparatif et le superlatif",
    "summary": "Le comparatif compare deux éléments avec plus... que ou moins... que ; le superlatif exprime le degré maximum ou minimum avec le/la plus...",
    "body": "Le **comparatif** compare deux personnes, objets ou actions. On utilise :\n\n- `plus... que` (supériorité) : *Marie est **plus grande que** Paul.*\n- `moins... que` (infériorité) : *Ce livre est **moins intéressant que** l'autre.*\n- `aussi... que` (égalité) : *Il court **aussi vite que** son frère.*\n\nAttention, l'adjectif *bon* a une forme irrégulière au comparatif de supériorité : `meilleur(e)` et non *plus bon*. *Ce gâteau est **meilleur que** le précédent.*\n\nLe **superlatif** exprime le degré le plus haut ou le plus bas dans un groupe. On utilise `le/la/les plus...` ou `le/la/les moins...` :\n\n- *C'est **le plus grand** immeuble de la ville.*\n- *Elle est **la moins patiente** de la classe.*\n\nLà encore, *bon* devient `le/la meilleur(e)` au superlatif : *C'est **le meilleur** restaurant du quartier.*",
    "examples": [
      "Cette voiture est plus rapide que la mienne.",
      "Il est le plus jeune de la famille.",
      "Ce quartier est moins bruyant que le centre-ville."
    ],
    "related": [
      "fr-adverbes-maniere-frequence",
      "fr-accord-des-adjectifs"
    ]
  },
  {
    "id": "fr-pronoms-cod-coi",
    "topic": "pronouns",
    "level": "A2",
    "language": "fr",
    "title": "Les pronoms compléments (COD et COI)",
    "summary": "Les pronoms COD (me, te, le, la, nous, vous, les) et COI (me, te, lui, nous, vous, leur) remplacent un nom déjà mentionné pour éviter les répétitions.",
    "body": "Le **complément d'objet direct (COD)** répond à la question *qui ?* ou *quoi ?* sans préposition : *je vois **Marc*** → *je **le** vois*.\n\nPronoms COD : `me, te, le/la, nous, vous, les`\n\n- *Tu regardes **la télé** ? → Oui, je **la** regarde.*\n- *Il connaît **mes parents**. → Il **les** connaît.*\n\nLe **complément d'objet indirect (COI)** répond à la question *à qui ?* et suit un verbe construit avec `à` : *je parle **à ma sœur*** → *je **lui** parle*.\n\nPronoms COI : `me, te, lui, nous, vous, leur`\n\n- *J'écris **à mes amis**. → Je **leur** écris.*\n- *Elle téléphone **à sa mère**. → Elle **lui** téléphone.*\n\nCes pronoms se placent **juste avant le verbe conjugué** (ou avant l'infinitif s'il y en a un) :\n\n- *Je **ne le** vois **pas**.*\n- *Je vais **lui** parler demain.*",
    "examples": [
      "Ce cadeau, je l'ai acheté pour ma mère.",
      "Mes voisins sont sympathiques ; je leur parle souvent.",
      "Tu peux m'aider à porter ces sacs ?"
    ],
    "related": [
      "fr-pronoms-y-en",
      "fr-negation"
    ]
  },
  {
    "id": "fr-pronoms-y-en",
    "topic": "pronouns",
    "level": "A2",
    "language": "fr",
    "title": "Les pronoms y et en",
    "summary": "Le pronom y remplace un complément de lieu ou introduit par à ; le pronom en remplace un complément introduit par de ou une quantité.",
    "body": "Le pronom **y** remplace :\n\n- un **lieu** déjà mentionné, souvent introduit par `à, en, dans, sur, chez` : *Tu vas **à la piscine** ? → Oui, j'**y** vais.*\n- un complément introduit par `à` (chose, pas personne) : *Tu penses **à ton examen** ? → Oui, j'**y** pense.*\n\nLe pronom **en** remplace :\n\n- un complément introduit par `de` : *Tu parles **de ton voyage** ? → Oui, j'**en** parle.*\n- une **quantité** ou un nom précédé d'un article partitif ou indéfini : *Tu veux **du café** ? → Oui, j'**en** veux.* / *Tu as **des frères** ? → Oui, j'**en** ai deux.*\n\nComme les autres pronoms, `y` et `en` se placent **avant le verbe conjugué** :\n\n- *Je **n'y** vais **pas** aujourd'hui.*\n- *Il **en** a acheté trois.*",
    "examples": [
      "Le cinéma ? On y va samedi soir.",
      "Des légumes, j'en mange tous les jours.",
      "Elle a besoin de vacances : elle en parle sans arrêt."
    ],
    "related": [
      "fr-pronoms-cod-coi",
      "fr-articles-partitifs"
    ]
  },
  {
    "id": "fr-prepositions-temps",
    "topic": "prepositions",
    "level": "A2",
    "language": "fr",
    "title": "Les prépositions de temps",
    "summary": "Depuis, pendant, pour, en, il y a et dans expriment des relations de temps différentes : durée, moment précis ou point de départ.",
    "body": "Ces prépositions expriment le temps de façons différentes :\n\n- **depuis** : indique le point de départ d'une action qui continue. *J'habite ici **depuis** deux ans.* (et je suis toujours là)\n- **pendant** : indique la durée complète d'une action, souvent terminée. *J'ai vécu à Lyon **pendant** deux ans.*\n- **pour** : indique une durée prévue, décidée à l'avance. *Je pars à Paris **pour** une semaine.*\n- **en** : indique le temps nécessaire pour finir une action. *J'ai fini ce livre **en** trois jours.*\n- **il y a** : situe une action passée par rapport à maintenant. *Il est parti **il y a** une heure.*\n- **dans** : situe une action future par rapport à maintenant. *Le train part **dans** dix minutes.*\n\nComparez : *Il **est parti** il y a une heure* (passé) et *Il **partira** dans une heure* (futur).",
    "examples": [
      "Je fais du yoga depuis six mois.",
      "Elle a étudié le français pendant trois ans.",
      "Nous serons en vacances dans deux semaines."
    ],
    "related": [
      "fr-passe-compose",
      "fr-quantite"
    ]
  },
  {
    "id": "fr-articles-partitifs",
    "topic": "articles",
    "level": "A2",
    "language": "fr",
    "title": "Les articles partitifs",
    "summary": "Du, de la, de l' et des expriment une quantité indéterminée, souvent avec la nourriture et les boissons.",
    "body": "Les **articles partitifs** indiquent une **quantité indéterminée** d'une chose qu'on ne peut pas compter facilement, souvent de la nourriture ou une matière :\n\n- `du` + nom masculin : *du pain, du fromage*\n- `de la` + nom féminin : *de la confiture, de la patience*\n- `de l'` + nom commençant par une voyelle : *de l'eau, de l'argent*\n- `des` + nom pluriel : *des fruits, des légumes*\n\n- *Je voudrais **du** pain et **de la** confiture, s'il vous plaît.*\n- *Elle boit **de l'**eau tous les matins.*\n\nÀ la forme **négative**, tous les articles partitifs deviennent `de` (ou `d'` devant une voyelle) :\n\n- *Je mange **du** fromage. → Je **ne** mange **pas de** fromage.*\n- *Il boit **de l'**eau. → Il **ne** boit **pas d'**eau.*",
    "examples": [
      "Au petit-déjeuner, je mange du pain avec de la confiture.",
      "Tu veux de l'eau ou du jus d'orange ?",
      "Nous n'avons plus de lait à la maison."
    ],
    "related": [
      "fr-quantite",
      "fr-negation"
    ]
  },
  {
    "id": "fr-negation",
    "topic": "negation",
    "level": "A2",
    "language": "fr",
    "title": "La négation (ne... jamais, ne... plus, ne... rien, ne... personne)",
    "summary": "Ces expressions négatives entourent le verbe pour dire qu'une action n'existe plus, jamais, ou concerne rien ni personne.",
    "body": "Comme `ne... pas`, ces expressions se placent normalement **autour du verbe conjugué** :\n\n- `ne... jamais` : jamais, aucune fois. *Je **ne** voyage **jamais** en avion.*\n- `ne... plus` : une action qui s'est arrêtée. *Il **ne** fume **plus**.*\n- `ne... rien` : aucune chose. *Je **n'**ai **rien** compris.*\n- `ne... personne` : aucune personne. *Elle **ne** connaît **personne** ici.*\n\nAu **passé composé**, `jamais`, `plus` et `rien` se placent entre l'auxiliaire et le participe passé, mais `personne` se place **après** le participe passé :\n\n- *Je **n'**ai **rien** mangé.*\n- *Je **n'**ai vu **personne**.*\n\n`Rien` et `personne` peuvent aussi être **sujets** de la phrase : *`**Personne ne** répond.` / `**Rien ne** fonctionne.`*",
    "examples": [
      "Je n'ai plus faim, merci.",
      "Il ne fait jamais ses devoirs le vendredi.",
      "Nous n'avons rien vu d'intéressant au marché."
    ],
    "related": [
      "fr-pronoms-cod-coi",
      "fr-conjonctions"
    ]
  },
  {
    "id": "fr-quantite",
    "topic": "quantifiers",
    "level": "A2",
    "language": "fr",
    "title": "Les expressions de quantité",
    "summary": "Beaucoup de, peu de, trop de et assez de expriment une quantité et sont toujours suivies de de/d', sans article.",
    "body": "Les **expressions de quantité** se construisent avec `de` (ou `d'` devant une voyelle), **sans article partitif** :\n\n- `beaucoup de` : une grande quantité. *Il y a **beaucoup de** monde ici.*\n- `peu de` : une petite quantité. *J'ai **peu de** temps aujourd'hui.*\n- `trop de` : une quantité excessive. *Tu manges **trop de** sucre.*\n- `assez de` : une quantité suffisante. *Nous avons **assez d'**argent pour ce voyage.*\n- `un peu de` : une petite quantité, souvent positive. *Ajoute **un peu de** sel.*\n\nRemarquez que ces expressions fonctionnent aussi avec les noms non comptables (*beaucoup de patience*) et les noms pluriels (*beaucoup de livres*).\n\nOn peut aussi utiliser ces expressions seules, sans nom, en remplaçant la quantité par le pronom `en` : *Tu as des amis ici ? → Oui, j'**en** ai **beaucoup**.*",
    "examples": [
      "Il y a trop de bruit dans cette rue.",
      "Elle a peu d'expérience mais beaucoup de motivation.",
      "Nous avons assez de chaises pour tout le monde."
    ],
    "related": [
      "fr-articles-partitifs",
      "fr-pronoms-y-en"
    ]
  },
  {
    "id": "fr-conjonctions",
    "topic": "conjunctions",
    "level": "A2",
    "language": "fr",
    "title": "Les conjonctions de base",
    "summary": "Et, mais, ou, donc, car, parce que et quand relient deux idées ou expliquent une cause, une conséquence ou un moment.",
    "body": "Les **conjonctions** relient deux mots, groupes de mots ou phrases :\n\n- `et` : ajoute une information. *J'aime le café **et** le thé.*\n- `mais` : introduit une opposition. *Il est fatigué **mais** il continue de travailler.*\n- `ou` : présente un choix. *Tu préfères le train **ou** l'avion ?*\n- `donc` : introduit une conséquence. *Il pleut, **donc** je reste à la maison.*\n- `car` : introduit une explication (registre un peu plus soutenu que *parce que*). *Elle est contente, **car** elle a réussi son examen.*\n- `parce que` : répond à la question *pourquoi ?*. *Je suis en retard **parce que** j'ai raté le bus.*\n- `quand` : indique le moment. *Je t'appellerai **quand** j'arriverai.*\n\nAttention à la différence entre `parce que` (répond à *pourquoi ?*) et `donc` (introduit un résultat, pas une cause).",
    "examples": [
      "Je voudrais un café ou un thé, s'il vous plaît.",
      "Il n'est pas venu parce qu'il était malade.",
      "Elle a beaucoup travaillé, donc elle a réussi."
    ],
    "related": [
      "fr-negation",
      "fr-prepositions-temps"
    ]
  },
  {
    "id": "fr-passe-compose-vs-imparfait",
    "topic": "tenses",
    "level": "B1",
    "language": "fr",
    "title": "Passé composé vs imparfait",
    "summary": "Le passé composé raconte des actions ponctuelles et achevées, tandis que l'imparfait décrit un contexte, une habitude ou une action en cours dans le passé. Le choix entre les deux dépend du point de vue que l'on adopte sur l'action.",
    "body": "En français, le passé composé et l'imparfait ne sont pas interchangeables : ils expriment deux visions différentes du passé.\n\nLe **passé composé** présente une action comme un événement précis, avec un début et une fin, souvent unique : *Elle est entrée dans le café et a commandé un thé.*\n\nL'**imparfait** décrit le décor, une situation continue, ou une habitude répétée sans limite précise : *Il pleuvait ce jour-là* (description), *Quand j'étais enfant, je jouais au foot tous les samedis* (habitude).\n\nDans un récit, on combine souvent les deux : l'imparfait plante le décor, le passé composé fait avancer l'action.\n\n- *Il faisait nuit* (imparfait, description) *quand le téléphone a sonné* (passé composé, événement).\n- *Nous habitions à Lyon* (imparfait, situation durable) *quand nous avons déménagé* (passé composé, changement).",
    "examples": [
      "Je regardais la télévision quand mon frère est arrivé.",
      "Le samedi, nous allions toujours au marché ensemble.",
      "Soudain, la porte s'est ouverte et un homme est entré."
    ],
    "related": [
      "fr-plus-que-parfait",
      "fr-futur-simple"
    ]
  },
  {
    "id": "fr-plus-que-parfait",
    "topic": "tenses",
    "level": "B1",
    "language": "fr",
    "title": "Le plus-que-parfait",
    "summary": "Le plus-que-parfait exprime une action passée qui s'est déroulée avant une autre action passée. Il se forme avec l'auxiliaire à l'imparfait suivi du participe passé.",
    "body": "Le **plus-que-parfait** sert à indiquer qu'une action était déjà terminée au moment où une autre action, elle-même passée, s'est produite. C'est le passé « du passé ».\n\nFormation : **auxiliaire (avoir ou être) à l'imparfait** + **participe passé**.\n\n- *J'avais déjà mangé quand tu es arrivé.*\n- *Elle était partie avant que nous le sachions.*\n\nLes mêmes règles d'accord du participe passé s'appliquent qu'au passé composé (accord avec le sujet pour les verbes en `être`, accord avec le COD placé avant pour les verbes en `avoir`).\n\nOn utilise souvent le plus-que-parfait dans des phrases avec deux actions passées, pour marquer clairement laquelle est antérieure à l'autre : *Quand je suis arrivé à la gare, le train était déjà parti.*",
    "examples": [
      "Elle m'a dit qu'elle avait fini son rapport la veille.",
      "Nous avions réservé la chambre avant de partir en vacances.",
      "Il ne savait pas que ses parents avaient déménagé."
    ],
    "related": [
      "fr-passe-compose-vs-imparfait",
      "fr-discours-rapporte"
    ]
  },
  {
    "id": "fr-discours-rapporte",
    "topic": "reported-speech",
    "level": "B1",
    "language": "fr",
    "title": "Le discours rapporté",
    "summary": "Le discours rapporté permet de rapporter les paroles de quelqu'un sans les citer directement. Il entraîne souvent des changements de temps, de pronoms et de repères de temps ou de lieu.",
    "body": "Pour rapporter les paroles de quelqu'un au passé, on utilise un verbe introducteur (*dire*, *expliquer*, *répondre*) suivi de `que`, et les temps changent selon une logique de concordance :\n\n- Présent → imparfait : *« Je travaille. »* → *Il a dit qu'il travaillait.*\n- Passé composé → plus-que-parfait : *« J'ai fini. »* → *Elle a dit qu'elle avait fini.*\n- Futur simple → conditionnel présent : *« Je viendrai. »* → *Il a dit qu'il viendrait.*\n\nLes pronoms personnels et possessifs changent aussi selon le point de vue : *« Mon frère vient. »* → *Il a dit que son frère venait.*\n\nCertains repères temporels changent également : *aujourd'hui* → *ce jour-là*, *demain* → *le lendemain*, *hier* → *la veille*.",
    "examples": [
      "Elle m'a dit qu'elle arriverait vers midi.",
      "Il a expliqué qu'il n'avait pas reçu le message la veille.",
      "Mes collègues ont annoncé qu'ils changeraient de bureau le lendemain."
    ],
    "related": [
      "fr-plus-que-parfait",
      "fr-conditionnel-present"
    ]
  },
  {
    "id": "fr-futur-simple",
    "topic": "tenses",
    "level": "B1",
    "language": "fr",
    "title": "Le futur simple",
    "summary": "Le futur simple exprime une action à venir, une prévision ou une promesse. Il se forme généralement à partir de l'infinitif du verbe suivi de terminaisons spécifiques.",
    "body": "Le **futur simple** annonce un fait futur, une intention ferme, une prévision ou même un ordre poli.\n\nPour la plupart des verbes, on ajoute les terminaisons `-ai, -as, -a, -ons, -ez, -ont` directement à l'**infinitif** : *parler* → *je parlerai* ; *finir* → *tu finiras*.\n\nLes verbes en `-re` perdent le `e` final avant d'ajouter la terminaison : *prendre* → *il prendra*.\n\nCertains verbes ont un radical irrégulier qu'il faut mémoriser : *être* → *je serai*, *avoir* → *j'aurai*, *aller* → *j'irai*, *faire* → *je ferai*, *pouvoir* → *je pourrai*, *voir* → *je verrai*, *venir* → *je viendrai*.\n\nLe futur simple s'emploie aussi après *quand*, *dès que*, *lorsque* pour parler d'une action future, contrairement à l'anglais qui utilise le présent : *Quand tu arriveras, appelle-moi.*",
    "examples": [
      "Nous partirons en voyage l'été prochain.",
      "Dès que j'aurai les résultats, je te préviendrai.",
      "Ils déménageront à Marseille dans deux mois."
    ],
    "related": [
      "fr-conditionnel-present",
      "fr-passe-compose-vs-imparfait"
    ]
  },
  {
    "id": "fr-conditionnel-present",
    "topic": "conditionals",
    "level": "B1",
    "language": "fr",
    "title": "Le conditionnel présent",
    "summary": "Le conditionnel présent exprime une hypothèse, une politesse ou une conséquence imaginaire. Il se forme comme le futur simple, mais avec les terminaisons de l'imparfait.",
    "body": "Le **conditionnel présent** se forme à partir du même radical que le futur simple, auquel on ajoute les terminaisons de l'**imparfait** (`-ais, -ais, -ait, -ions, -iez, -aient`) : *je parlerais*, *tu finirais*, *il prendrait*.\n\nOn l'utilise pour :\n\n- **Formuler une demande polie** : *Pourriez-vous m'aider ?*\n- **Exprimer un souhait ou un désir** : *J'aimerais visiter le Japon.*\n- **Donner un conseil** : *Tu devrais te reposer.*\n- **Exprimer la conséquence d'une hypothèse (si + imparfait)** : *Si j'avais plus de temps, je voyagerais davantage.*\n\nDans une phrase hypothétique de type *si + imparfait, conditionnel présent*, le résultat est présenté comme possible mais non réel dans le présent.",
    "examples": [
      "Si j'étais toi, je changerais de travail.",
      "Voudriez-vous un café ?",
      "Si nous avions plus d'argent, nous achèterions une maison."
    ],
    "related": [
      "fr-futur-simple",
      "fr-discours-rapporte"
    ]
  },
  {
    "id": "fr-pronoms-relatifs-simples",
    "topic": "relative-clauses",
    "level": "B1",
    "language": "fr",
    "title": "Les pronoms relatifs simples",
    "summary": "Les pronoms relatifs qui, que, où et dont permettent de relier deux phrases en évitant la répétition d'un nom. Chacun a une fonction grammaticale précise dans la proposition relative.",
    "body": "Les pronoms relatifs simples remplacent un nom déjà mentionné et introduisent une proposition subordonnée relative.\n\n- **Qui** remplace le **sujet** du verbe qui suit : *J'ai un ami qui habite à Paris.*\n- **Que** remplace le **complément d'objet direct** : *Le livre que je lis est passionnant.*\n- **Où** remplace un complément de **lieu** ou de **temps** : *La ville où je suis né a beaucoup changé.* / *Le jour où je l'ai rencontré, il pleuvait.*\n- **Dont** remplace un complément introduit par la préposition **de** (verbe + de, nom + de, adjectif + de) : *Le film dont je te parle sort demain.* / *C'est un sujet dont elle a peur.*\n\nAttention à ne pas confondre `que` (objet direct, pas de préposition) et `dont` (toujours lié à `de`).",
    "examples": [
      "Voici la maison où j'ai grandi.",
      "C'est un projet dont nous sommes fiers.",
      "La personne qui m'a appelé ne s'est pas présentée."
    ],
    "related": [
      "fr-clauses-impersonnelles",
      "fr-double-pronoms"
    ]
  },
  {
    "id": "fr-double-pronoms",
    "topic": "pronouns",
    "level": "B1",
    "language": "fr",
    "title": "La place et l'ordre des doubles pronoms compléments",
    "summary": "Lorsqu'une phrase contient deux pronoms compléments, ils suivent un ordre précis selon leur type et leur position par rapport au verbe. Cet ordre change à l'impératif affirmatif.",
    "body": "Quand une phrase contient un complément d'objet direct et un complément d'objet indirect, tous deux remplacés par des pronoms, ils se placent devant le verbe conjugué dans cet ordre :\n\n**me / te / se / nous / vous** → **le / la / les** → **lui / leur** → **y** → **en**\n\n- *Il me le donne.* (me + le)\n- *Elle nous les envoie.* (nous + les)\n- *Je le lui explique.* (le + lui)\n- *Elle leur en parle.* (leur + en)\n\nÀ l'**impératif affirmatif**, les pronoms se placent après le verbe, reliés par un trait d'union, et l'ordre change : **objet direct** avant **objet indirect** (*Donne-le-moi !*), et `me`/`te` deviennent `moi`/`toi`.\n\n- *Donne-le-moi !*\n- *Envoyez-la-leur !*\n\nÀ l'impératif négatif, l'ordre habituel est conservé devant le verbe : *Ne me le donne pas.*",
    "examples": [
      "Tu as des questions ? Pose-les-moi directement.",
      "Ce document est confidentiel : ne le leur montre pas.",
      "Elle me l'a promis hier soir."
    ],
    "related": [
      "fr-pronoms-relatifs-simples",
      "fr-negations"
    ]
  },
  {
    "id": "fr-subjonctif-present",
    "topic": "subjunctive",
    "level": "B1",
    "language": "fr",
    "title": "Le subjonctif présent (introduction)",
    "summary": "Le subjonctif présent exprime un doute, un souhait, une obligation ou une émotion, contrairement à l'indicatif qui présente les faits comme certains. Il s'emploie surtout après certaines expressions suivies de que.",
    "body": "Le **subjonctif présent** se forme, pour la plupart des verbes, à partir du radical de la 3e personne du pluriel du présent de l'indicatif (*ils parlent* → *parl-*) + les terminaisons `-e, -es, -e, -ions, -iez, -ent`.\n\n- *que je parle, que tu finisses, qu'il prenne, que nous allions, que vous soyez, qu'ils aient*\n\nQuelques verbes très fréquents sont irréguliers : *être* (*que je sois*), *avoir* (*que j'aie*), *aller* (*que j'aille*), *faire* (*que je fasse*), *pouvoir* (*que je puisse*), *savoir* (*que je sache*), *vouloir* (*que je veuille*).\n\nOn emploie le subjonctif après `que` dans plusieurs contextes :\n\n- **Le souhait / la volonté** : *Je veux que tu viennes.*\n- **L'obligation** : *Il faut que nous partions.*\n- **Le sentiment** : *Je suis content qu'elle réussisse.*\n- **Le doute** : *Je ne pense pas qu'il ait raison.*\n\nAvec les verbes exprimant une certitude (*penser, croire, être sûr que*) à la forme affirmative, on utilise l'indicatif, pas le subjonctif.",
    "examples": [
      "Il faut que tu fasses attention.",
      "Je suis surpris que vous ne soyez pas venus.",
      "Elle aimerait que nous restions plus longtemps."
    ],
    "related": [
      "fr-clauses-impersonnelles",
      "fr-voix-passive"
    ]
  },
  {
    "id": "fr-clauses-impersonnelles",
    "topic": "clauses",
    "level": "B1",
    "language": "fr",
    "title": "Les verbes et tournures impersonnels",
    "summary": "Les tournures impersonnelles utilisent le sujet neutre il et servent souvent à exprimer une nécessité, une possibilité ou un jugement. Beaucoup sont suivies du subjonctif quand elles sont complétées par que.",
    "body": "Les tournures impersonnelles se construisent avec le pronom **il** qui ne représente aucune personne précise ; il est purement grammatical.\n\nParmi les plus fréquentes :\n\n- **Il faut que** + subjonctif : *Il faut que nous partions tôt.*\n- **Il est nécessaire que** + subjonctif : *Il est nécessaire qu'elle signe le document.*\n- **Il est possible que** + subjonctif : *Il est possible qu'il pleuve demain.*\n- **Il est important que** + subjonctif : *Il est important que vous compreniez la règle.*\n\nCertaines tournures impersonnelles expriment un fait certain et sont suivies de l'**indicatif**, pas du subjonctif : *Il est vrai que*, *Il est certain que*, *Il paraît que*.\n\nQuand la tournure impersonnelle est suivie d'un **infinitif** (sans sujet exprimé), on utilise directement l'infinitif sans `que` : *Il faut partir tôt.* Cette forme est plus générale, sans préciser qui doit agir.",
    "examples": [
      "Il est essentiel que tout le monde soit informé.",
      "Il faut réserver les billets à l'avance.",
      "Il se peut que le vol soit retardé."
    ],
    "related": [
      "fr-subjonctif-present",
      "fr-voix-passive"
    ]
  },
  {
    "id": "fr-voix-passive",
    "topic": "passive",
    "level": "B1",
    "language": "fr",
    "title": "La voix passive (introduction)",
    "summary": "La voix passive met en valeur l'action subie par le sujet plutôt que celui qui l'accomplit. Elle se forme avec être suivi du participe passé, et l'agent est introduit par par.",
    "body": "À la **voix passive**, le sujet de la phrase subit l'action au lieu de l'accomplir. On la forme avec **être** conjugué au temps voulu + **participe passé**, ce dernier s'accordant toujours avec le sujet.\n\n- *Le voleur a été arrêté par la police.* (passé composé passif)\n- *Cette maison est construite en pierre.* (présent passif)\n- *Le rapport sera publié la semaine prochaine.* (futur passif)\n\nL'**agent**, c'est-à-dire celui qui fait réellement l'action, est introduit par **par** : *Le tableau a été peint par un artiste célèbre.*\n\nQuand l'agent n'est pas précisé ou n'a pas d'importance, on peut l'omettre : *Les billets sont vendus en ligne.*\n\nLa voix passive se rencontre surtout dans les textes formels, journalistiques ou administratifs ; à l'oral, on préfère souvent la voix active ou le pronom **on**.",
    "examples": [
      "Le nouveau pont sera inauguré en juin.",
      "Ces produits sont fabriqués en France.",
      "La décision a été prise par le conseil d'administration."
    ],
    "related": [
      "fr-subjonctif-present",
      "fr-clauses-impersonnelles"
    ]
  },
  {
    "id": "fr-connecteurs-logiques",
    "topic": "discourse",
    "level": "B1",
    "language": "fr",
    "title": "Les connecteurs logiques",
    "summary": "Les connecteurs logiques structurent un texte en marquant les relations entre les idées : opposition, conséquence ou ordre chronologique. Ils rendent l'expression écrite et orale plus claire et plus cohérente.",
    "body": "Les connecteurs logiques relient des phrases ou des paragraphes en indiquant la relation logique entre les idées.\n\n**Opposition / concession** :\n\n- **Cependant**, **pourtant** : introduisent un contraste, souvent en tête ou milieu de phrase. *Il pleuvait ; pourtant, nous sommes sortis.*\n- **En revanche** : oppose deux faits de manière plus neutre. *Le premier film était décevant ; en revanche, le second était excellent.*\n\n**Organisation chronologique / énumération** :\n\n- **D'abord** : introduit le premier élément d'une liste ou d'un raisonnement.\n- **Ensuite** : marque la suite logique ou temporelle.\n- **Enfin** : conclut une énumération ou marque la dernière étape.\n\nExemple structuré : *D'abord, nous avons visité le musée. Ensuite, nous avons déjeuné dans un petit restaurant. Enfin, nous sommes rentrés à l'hôtel.*\n\nCes connecteurs se placent généralement en début de phrase et sont suivis d'une virgule à l'écrit.",
    "examples": [
      "Le projet est ambitieux ; cependant, le budget reste limité.",
      "D'abord, lisez les instructions ; ensuite, remplissez le formulaire ; enfin, envoyez-le.",
      "Il est très occupé ; en revanche, il trouve toujours du temps pour ses amis."
    ],
    "related": [
      "fr-lettre-formelle-informelle",
      "fr-negations"
    ]
  },
  {
    "id": "fr-negations",
    "topic": "negation",
    "level": "B1",
    "language": "fr",
    "title": "Les négations (ne… aucun, ne… que, ne… nulle part)",
    "summary": "Au-delà de ne... pas, le français possède plusieurs formes de négation qui expriment l'absence totale, la restriction ou l'exclusion d'un lieu. Chacune se place selon les mêmes règles que ne... pas.",
    "body": "Les négations composées encadrent le verbe conjugué de la même façon que **ne... pas**, avec `ne` avant le verbe et le second élément après.\n\n- **Ne... aucun(e)** : nie totalement l'existence d'un élément, et s'accorde en genre avec le nom qu'il accompagne. *Je n'ai aucune idée.* / *Il n'a fait aucun effort.*\n- **Ne... que** : exprime une **restriction**, pas une négation totale ; elle signifie « seulement ». *Elle n'a que vingt ans.* (= elle a seulement vingt ans) *Nous n'avons que deux jours pour finir.*\n- **Ne... nulle part** : nie un lieu. *Je ne le trouve nulle part.*\n\nAux temps composés, `ne` se place avant l'auxiliaire, et le second élément de la négation se place généralement après l'auxiliaire, sauf `aucun` et `nulle part` qui se placent souvent après le participe passé ou en fin de proposition : *Je n'ai trouvé cette information nulle part.* / *Il n'a reçu aucune réponse.*",
    "examples": [
      "Elle ne mange que des légumes le soir.",
      "Nous n'avons aucun problème avec cette décision.",
      "J'ai cherché mes clés partout, mais je ne les ai retrouvées nulle part."
    ],
    "related": [
      "fr-double-pronoms",
      "fr-verbes-preposition"
    ]
  },
  {
    "id": "fr-verbes-preposition",
    "topic": "prepositions",
    "level": "B1",
    "language": "fr",
    "title": "Les verbes suivis d'une préposition (à / de + infinitif)",
    "summary": "De nombreux verbes français exigent une préposition, à ou de, avant un infinitif qui suit. Le choix de la préposition dépend du verbe et doit être appris avec lui.",
    "body": "Beaucoup de verbes français se construisent avec **à** ou **de** devant un infinitif complément. Il n'existe pas de règle universelle : la préposition dépend du verbe et s'apprend avec lui.\n\n**Verbes + à + infinitif** :\n\n- *commencer à, réussir à, apprendre à, s'habituer à, hésiter à*\n- *Elle apprend à conduire.* / *Il a réussi à convaincre ses parents.*\n\n**Verbes + de + infinitif** :\n\n- *décider de, essayer de, oublier de, arrêter de, avoir envie de, avoir besoin de*\n- *Nous avons décidé de déménager.* / *N'oublie pas de fermer la porte.*\n\nCertains verbes ne prennent **aucune préposition** devant l'infinitif (*vouloir, pouvoir, devoir, aimer, espérer, aller*) : *Je veux partir.* / *Il aime voyager.*\n\nEn cas de doute, il est utile de mémoriser le verbe avec sa préposition dans une expression, plutôt que d'essayer de deviner une règle.",
    "examples": [
      "J'ai enfin réussi à comprendre cette leçon de grammaire.",
      "Ils ont oublié d'éteindre les lumières en partant.",
      "Elle s'habitue peu à peu à vivre dans une grande ville."
    ],
    "related": [
      "fr-negations",
      "fr-gerondif-infinitif"
    ]
  },
  {
    "id": "fr-gerondif-infinitif",
    "topic": "gerunds-infinitives",
    "level": "B1",
    "language": "fr",
    "title": "Le gérondif et l'infinitif",
    "summary": "Le gérondif exprime une action simultanée à une autre, souvent la manière ou la cause, tandis que l'infinitif complète un verbe ou remplace une proposition. Ces deux formes verbales n'ont pas de sujet propre exprimé.",
    "body": "Le **gérondif** se forme avec **en** + le radical de la 1re personne du pluriel au présent + **-ant** : *nous parlons* → *en parlant* ; *nous finissons* → *en finissant*. Il indique qu'une action se déroule en même temps qu'une autre, réalisée par le même sujet.\n\n- **Simultanéité** : *Elle écoute de la musique en travaillant.*\n- **Manière** : *Il a réussi en persévérant.*\n- **Cause** : *En prenant le train, nous avons évité les embouteillages.*\n\nL'**infinitif** complète souvent un verbe conjugué, avec ou sans préposition selon le verbe (voir la fiche sur les verbes suivis d'une préposition), et peut aussi remplacer une proposition complète après certaines expressions impersonnelles sans sujet précis : *Il est important de bien dormir.*\n\nÀ ne pas confondre : le gérondif suppose que le sujet de l'action principale et celui de l'action simultanée sont **identiques**, contrairement à certaines propositions avec `pendant que` qui permettent des sujets différents.",
    "examples": [
      "Il téléphone souvent en conduisant, ce qui est dangereux.",
      "En arrivant plus tôt, tu éviteras la foule.",
      "Elle a appris l'espagnol en regardant des séries."
    ],
    "related": [
      "fr-verbes-preposition",
      "fr-subjonctif-present"
    ]
  },
  {
    "id": "fr-lettre-formelle-informelle",
    "topic": "style",
    "level": "B1",
    "language": "fr",
    "title": "La lettre formelle et informelle",
    "summary": "Le registre d'une lettre change selon le destinataire : formules de politesse, vouvoiement et vocabulaire soutenu pour une lettre formelle, ton plus direct et tutoiement pour une lettre informelle. Chaque registre a ses propres formules d'ouverture et de clôture.",
    "body": "En français, la forme d'une lettre dépend fortement du **registre** attendu selon le destinataire.\n\n**Lettre formelle** (administration, employeur, personne inconnue) :\n\n- Ouverture : *Madame, Monsieur,* ou *Madame la Directrice,*\n- On utilise le **vouvoiement** et un vocabulaire soutenu, sans abréviations.\n- Clôture : *Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.* ou plus simplement *Veuillez agréer, Madame, Monsieur, mes salutations distinguées.*\n\n**Lettre informelle** (ami, famille) :\n\n- Ouverture : *Salut Julien,* ou *Coucou,*\n- On utilise le **tutoiement**, des phrases plus courtes et un vocabulaire courant.\n- Clôture : *Grosses bises,* *À bientôt,* *Amicalement,*\n\nDans les deux registres, il faut rester cohérent du début à la fin : on ne mélange pas le tutoiement informel avec une formule de politesse très soutenue, ni l'inverse.",
    "examples": [
      "Madame, Monsieur, je me permets de vous écrire au sujet de ma candidature.",
      "Salut Camille, comment vas-tu depuis notre dernière rencontre ?",
      "Veuillez agréer, Monsieur, l'expression de mes salutations distinguées."
    ],
    "related": [
      "fr-connecteurs-logiques",
      "fr-discours-rapporte"
    ]
  },
  {
    "id": "fr-systeme-temps-indicatif",
    "topic": "tenses",
    "level": "B2",
    "language": "fr",
    "title": "Le système des temps de l'indicatif",
    "summary": "L'indicatif regroupe tous les temps qui présentent une action comme réelle ou certaine. Au niveau B2, il faut savoir choisir le bon temps selon la chronologie et l'aspect de l'action.",
    "body": "L'indicatif comprend le **présent**, le **passé composé**, l'**imparfait**, le **plus-que-parfait**, le **futur simple**, le **futur antérieur** et le **passé simple** (littéraire). Le choix du temps dépend de deux facteurs : la **chronologie** (avant, pendant, après un repère) et l'**aspect** (action ponctuelle, habituelle, en cours, ou achevée avant une autre).\n\nÀ l'oral et à l'écrit courant :\n\n- Le **passé composé** raconte un fait ponctuel et achevé : *Il a fermé la porte.*\n- L'**imparfait** décrit un décor, une habitude ou une action en cours : *Il pleuvait quand elle est sortie.*\n- Le **plus-que-parfait** marque l'antériorité par rapport à un autre passé : *Il avait déjà mangé quand nous sommes arrivés.*\n- Le **futur antérieur** marque l'antériorité par rapport à un futur : *Quand tu auras fini, appelle-moi.*\n\nLe **passé simple** n'apparaît qu'à l'écrit littéraire ou historique, jamais à l'oral ni dans une conversation courante.",
    "examples": [
      "Quand je suis arrivé, elle avait déjà rangé toute la maison.",
      "Il travaillait tranquillement lorsque le téléphone a sonné.",
      "Dès que tu auras terminé ce rapport, nous pourrons le présenter au client."
    ],
    "related": [
      "fr-conditionnel-passe",
      "fr-discours-indirect"
    ]
  },
  {
    "id": "fr-conditionnel-passe",
    "topic": "conditionals",
    "level": "B2",
    "language": "fr",
    "title": "Le conditionnel passé",
    "summary": "Le conditionnel passé exprime un regret, un reproche ou une information non confirmée sur le passé. Il se forme avec l'auxiliaire au conditionnel présent suivi du participe passé.",
    "body": "Le **conditionnel passé** se forme avec `avoir` ou `être` au **conditionnel présent**, suivi du **participe passé** : *j'aurais aimé*, *elle serait partie*.\n\nOn l'emploie pour exprimer :\n\n- un **regret** ou un **reproche** : *Tu aurais dû me prévenir !*\n- une **hypothèse irréelle dans le passé** (structure *si + plus-que-parfait, conditionnel passé*) : *Si j'avais su, je ne serais pas venu.*\n- une **information non confirmée**, surtout dans la presse : *Selon des témoins, l'accident aurait fait plusieurs blessés.*\n\nNe confondez pas cette dernière valeur avec une certitude : l'usage du conditionnel signale explicitement que l'information vient d'une source tierce et n'est pas vérifiée par le locuteur.",
    "examples": [
      "Si j'avais eu ton numéro, je t'aurais appelé plus tôt.",
      "Vous auriez pu me le dire avant la réunion !",
      "D'après le journal, le gouvernement aurait décidé de reporter la réforme."
    ],
    "related": [
      "fr-systeme-temps-indicatif",
      "fr-subjonctif-emplois"
    ]
  },
  {
    "id": "fr-subjonctif-emplois",
    "topic": "subjunctive",
    "level": "B2",
    "language": "fr",
    "title": "Le subjonctif : les emplois principaux",
    "summary": "Le subjonctif exprime un fait envisagé, souhaité ou incertain plutôt qu'une réalité objective. Il apparaît surtout après certains verbes et certaines conjonctions.",
    "body": "Le **subjonctif** s'emploie dans une proposition subordonnée introduite par `que`, quand le verbe ou l'expression de la principale exprime :\n\n- la **volonté** ou le **souhait** : *Je veux qu'il vienne.*\n- le **doute** ou la **possibilité** : *Je doute qu'elle soit d'accord.*\n- la **nécessité** ou l'**obligation** : *Il faut que tu finisses ce dossier.*\n- l'**émotion** (peur, joie, regret, surprise) : *Je suis content que tu sois là.*\n\nÀ l'inverse, un fait présenté comme **certain** appelle l'indicatif : *Je pense qu'il **viendra*** (certitude) vs *Je ne pense pas qu'il **vienne*** (doute).\n\nCertains verbes de perception ou d'opinion (`penser`, `croire`, `espérer`) sont suivis de l'indicatif à la forme affirmative, mais du subjonctif à la forme négative ou interrogative, car le doute s'introduit alors dans la phrase.",
    "examples": [
      "Il faut absolument que nous partions avant midi.",
      "Je ne crois pas que ce projet soit réalisable dans ces délais.",
      "Nous sommes ravis que vous ayez accepté notre invitation."
    ],
    "related": [
      "fr-subjonctif-passe",
      "fr-conjonctions-subjonctif"
    ]
  },
  {
    "id": "fr-subjonctif-passe",
    "topic": "subjunctive",
    "level": "B2",
    "language": "fr",
    "title": "Le subjonctif passé",
    "summary": "Le subjonctif passé exprime une action antérieure à celle de la principale, dans un contexte qui exige le subjonctif. Il se forme avec l'auxiliaire au subjonctif présent suivi du participe passé.",
    "body": "Le **subjonctif passé** se forme avec `avoir` ou `être` au **subjonctif présent**, suivi du **participe passé** : *que j'aie fini*, *qu'elle soit partie*.\n\nOn l'utilise quand l'action de la subordonnée est **achevée avant** celle de la principale, dans un contexte qui appelle déjà le subjonctif :\n\n- *Je suis surpris qu'il **ait réussi** son examen.* (l'examen a eu lieu avant le moment où l'on exprime la surprise)\n- *Bien qu'elle **ait travaillé** toute la nuit, elle n'a pas terminé.*\n\nLe subjonctif ne marque donc pas ici un futur ou un présent, mais une antériorité : on compare le moment de l'action subordonnée à celui de la principale, jamais au moment de l'énonciation.",
    "examples": [
      "Je regrette que tu n'aies pas pu venir à la fête hier soir.",
      "C'est le meilleur film que j'aie vu cette année.",
      "Bien qu'il ait déjà présenté ses excuses, elle reste fâchée."
    ],
    "related": [
      "fr-subjonctif-emplois",
      "fr-conjonctions-subjonctif"
    ]
  },
  {
    "id": "fr-voix-passive-approfondissement",
    "topic": "passive",
    "level": "B2",
    "language": "fr",
    "title": "La voix passive : approfondissement",
    "summary": "Au-delà de la forme simple, la voix passive existe aussi aux temps composés et connaît des équivalents comme se faire + infinitif ou la tournure pronominale à sens passif.",
    "body": "La voix passive se forme avec `être` suivi du **participe passé**, qui s'accorde toujours avec le sujet. Aux **temps composés**, on ajoute simplement l'auxiliaire `avoir été` : *La lettre **a été envoyée** hier.* ; *Le contrat **avait été signé*** avant la réunion.\n\nQuand l'action touche une **personne** de façon négative ou surprenante, le français préfère souvent `se faire` + infinitif plutôt que le passif classique : *Il **s'est fait voler** son portable* (plus naturel que *son portable a été volé par quelqu'un*).\n\nEnfin, la **tournure pronominale à sens passif** s'emploie pour des généralités, surtout avec des objets ou des habitudes : *Ce vin **se boit** frais.* ; *Cela **ne se fait pas** ici.*\n\nDans tous les cas, plus l'agent est évident ou inutile à préciser, plus le français évite le passif classique au profit d'une tournure active ou pronominale : *On m'a informé* est bien plus courant que *J'ai été informé*.",
    "examples": [
      "Ce quartier a été entièrement rénové au cours des dix dernières années.",
      "Elle s'est fait rembourser son billet après l'annulation du vol.",
      "Les huîtres se mangent généralement crues, avec un peu de citron."
    ],
    "related": [
      "fr-systeme-temps-indicatif",
      "fr-discours-indirect"
    ]
  },
  {
    "id": "fr-discours-indirect",
    "topic": "reported-speech",
    "level": "B2",
    "language": "fr",
    "title": "Le discours indirect et la concordance des temps",
    "summary": "Le discours indirect rapporte les paroles de quelqu'un sans les citer mot pour mot, ce qui entraîne souvent un changement de temps verbal. La concordance dépend du temps du verbe introducteur.",
    "body": "Quand on rapporte des paroles au **discours indirect**, on transforme la phrase avec `que` (ou un mot interrogatif) et on adapte les pronoms, les repères de temps et de lieu, ainsi que le temps du verbe.\n\nSi le verbe introducteur est au **passé** (*il a dit que...*), la concordance des temps s'applique :\n\n- **présent** → **imparfait** : *« Je pars. »* → *Il a dit qu'il **partait**.*\n- **futur simple** → **conditionnel présent** : *« Je partirai demain. »* → *Il a dit qu'il **partirait*** le lendemain.\n- **passé composé** → **plus-que-parfait** : *« J'ai fini. »* → *Il a dit qu'il **avait fini**.*\n\nSi le verbe introducteur est au **présent** (*il dit que...*), le temps du discours rapporté ne change pas.\n\nLes marqueurs temporels changent aussi : *aujourd'hui* → *ce jour-là*, *demain* → *le lendemain*, *hier* → *la veille*, *maintenant* → *à ce moment-là*.",
    "examples": [
      "Elle a annoncé qu'elle déménagerait le mois suivant.",
      "Il m'a expliqué qu'il n'avait pas reçu mon message la veille.",
      "Le professeur a demandé si les étudiants avaient compris la leçon."
    ],
    "related": [
      "fr-systeme-temps-indicatif",
      "fr-conditionnel-passe"
    ]
  },
  {
    "id": "fr-pronoms-relatifs-composes",
    "topic": "relative-clauses",
    "level": "B2",
    "language": "fr",
    "title": "Les pronoms relatifs composés",
    "summary": "Les pronoms relatifs composés (lequel, auquel, duquel) remplacent un nom précédé d'une préposition. Ce qui, ce que et ce dont s'emploient quand l'antécédent n'est pas exprimé.",
    "body": "Les pronoms relatifs composés (`lequel`, `laquelle`, `lesquels`, `lesquelles`) s'accordent en genre et en nombre avec l'antécédent et se contractent avec les prépositions `à` et `de` :\n\n- `à` + `lequel` → **auquel**, `à` + `lesquels` → **auxquels**\n- `de` + `lequel` → **duquel**, `de` + `lesquels` → **desquels**\n\nOn les emploie après une préposition (`avec`, `pour`, `sans`, `grâce à`, etc.), surtout pour des choses : *Le projet **auquel** je pense...* ; *La raison **pour laquelle** il est parti...*\n\nQuand il n'y a **pas d'antécédent précis**, on utilise `ce qui` (sujet), `ce que` (complément d'objet direct) et `ce dont` (après un verbe construit avec `de`) :\n\n- *Dis-moi **ce qui** te dérange.*\n- *Je ne sais pas **ce que** tu veux dire.*\n- *C'est exactement **ce dont** j'avais besoin.*",
    "examples": [
      "Voici les documents auxquels vous devrez vous référer pour la réunion.",
      "Ce dont elle a le plus peur, c'est de décevoir sa famille.",
      "Je ne comprends pas ce qui a pu la mettre dans un état pareil."
    ],
    "related": [
      "fr-conjonctions-subjonctif",
      "fr-style-registre"
    ]
  },
  {
    "id": "fr-conjonctions-subjonctif",
    "topic": "conjunctions",
    "level": "B2",
    "language": "fr",
    "title": "Les conjonctions suivies du subjonctif",
    "summary": "Certaines conjonctions de subordination, comme bien que, afin que ou avant que, imposent systématiquement le subjonctif dans la proposition qu'elles introduisent.",
    "body": "Un groupe de conjonctions de subordination exige toujours le **subjonctif**, quel que soit le degré de certitude exprimé par le contexte. Les plus fréquentes se classent par valeur :\n\n- **concession** : `bien que`, `quoique` — *Bien qu'il **pleuve**, nous sortirons.*\n- **but** : `afin que`, `pour que` — *Je te l'explique **afin que** tu **comprennes**.*\n- **temps antérieur** : `avant que` (souvent avec `ne` explétif) — *Partez **avant qu'**il ne **fasse** nuit.*\n- **condition** : `à condition que`, `pourvu que` — *Tu peux sortir **pourvu que** tu **rentres*** tôt.\n- **crainte** : `de peur que`, `de crainte que`\n\nAttention à ne pas confondre `bien que` (+ subjonctif) avec `même si` (+ indicatif), qui expriment tous deux une concession mais suivent des règles grammaticales différentes.",
    "examples": [
      "Quoiqu'elle soit fatiguée, elle a insisté pour finir le travail.",
      "Nous partirons tôt afin que vous n'ayez pas à attendre.",
      "Il a fini son rapport avant que son chef ne le lui demande."
    ],
    "related": [
      "fr-subjonctif-emplois",
      "fr-subjonctif-passe"
    ]
  },
  {
    "id": "fr-adverbes-nuances",
    "topic": "adverbs",
    "level": "B2",
    "language": "fr",
    "title": "Les adverbes et locutions adverbiales nuancés",
    "summary": "Au niveau B2, certains adverbes permettent de nuancer une affirmation, d'exprimer une restriction ou de structurer une argumentation avec précision.",
    "body": "Les adverbes de nuance servent à moduler le degré de certitude, d'intensité ou de restriction d'une phrase, ce qui rend le discours plus précis et plus naturel :\n\n- **restriction** : `néanmoins`, `toutefois`, `cela dit` — introduisent une nuance après une affirmation.\n- **degré atténué** : `plutôt`, `assez`, `relativement` — *C'est **plutôt** compliqué.*\n- **certitude modérée** : `sans doute`, `apparemment`, `vraisemblablement` — *Il est **sans doute** déjà parti.*\n- **enchaînement logique** : `de ce fait`, `par conséquent`, `du coup` (plus familier) — relient une cause à sa conséquence.\n\nCertains adverbes comme `sans doute` ou `peut-être`, placés en tête de phrase, entraînent une **inversion du sujet** à l'écrit soigné : *Peut-être **viendra-t-elle*** demain. À l'oral, on préfère la structure sans inversion : *Peut-être **qu'elle viendra*** demain.",
    "examples": [
      "Ce quartier est plutôt calme, mais un peu excentré.",
      "Peut-être devrions-nous reporter la réunion à la semaine prochaine.",
      "Il n'a pas répondu à temps ; par conséquent, sa candidature n'a pas été retenue."
    ],
    "related": [
      "fr-inversion-style-soutenu",
      "fr-style-registre"
    ]
  },
  {
    "id": "fr-inversion-style-soutenu",
    "topic": "inversion",
    "level": "B2",
    "language": "fr",
    "title": "L'inversion du sujet dans un style soutenu",
    "summary": "Dans un registre soutenu, certains adverbes en début de phrase déclenchent l'inversion du sujet et du verbe. Cette construction est fréquente à l'écrit littéraire ou administratif.",
    "body": "Quand certains adverbes ouvrent la phrase, le français soutenu exige l'**inversion** du sujet, surtout à l'écrit : `peut-être`, `sans doute`, `aussi` (au sens de « c'est pourquoi »), `à peine`, `du moins`.\n\n- *Sans doute **a-t-il** raison.*\n- *À peine **était-elle** arrivée que le téléphone sonna.*\n- ***Aussi** décida-t-il de partir plus tôt.* (ici `aussi` signifie « c'est pourquoi », pas « également »)\n\nSi le sujet est un pronom, l'inversion est simple (verbe-pronom relié par un trait d'union). Si le sujet est un nom, on utilise l'**inversion complexe** : le nom reste avant le verbe, et un pronom de reprise est inversé après : *Sans doute **Marie a-t-elle** raison.*\n\nÀ l'oral courant, on évite l'inversion en reformulant avec `que` : *Peut-être **qu'il a*** raison.",
    "examples": [
      "Sans doute est-il déjà au courant de la situation.",
      "À peine avait-il fini de parler que tout le monde applaudissait.",
      "Aussi le directeur a-t-il décidé de revoir entièrement le projet."
    ],
    "related": [
      "fr-adverbes-nuances",
      "fr-style-registre"
    ]
  },
  {
    "id": "fr-expressions-idiomatiques",
    "topic": "idioms",
    "level": "B2",
    "language": "fr",
    "title": "Les expressions idiomatiques courantes",
    "summary": "Les expressions idiomatiques enrichissent le discours mais leur sens ne se déduit pas des mots pris isolément. Elles s'emploient surtout à l'oral et dans un registre courant.",
    "body": "Une **expression idiomatique** a un sens figuré qui ne correspond pas à la somme littérale de ses mots. Il est essentiel de les mémoriser en bloc, avec leur contexte d'emploi :\n\n- *Poser un lapin à quelqu'un* : ne pas venir à un rendez-vous sans prévenir.\n- *Avoir le cafard* : se sentir triste ou déprimé.\n- *Casser les pieds à quelqu'un* : ennuyer, importuner quelqu'un.\n- *Coûter les yeux de la tête* : être extrêmement cher.\n- *Mettre les pieds dans le plat* : aborder maladroitement un sujet délicat.\n\nCes expressions se rencontrent surtout à l'oral et dans un registre courant ou familier ; elles sont généralement à éviter dans un texte administratif ou académique, où l'on préfère un vocabulaire plus neutre et littéral.",
    "examples": [
      "Il m'a encore posé un lapin, c'est la troisième fois ce mois-ci !",
      "Depuis qu'il a perdu son travail, il a vraiment le cafard.",
      "Cette voiture d'occasion m'a coûté les yeux de la tête."
    ],
    "related": [
      "fr-style-registre",
      "fr-adverbes-nuances"
    ]
  },
  {
    "id": "fr-style-registre",
    "topic": "style",
    "level": "B2",
    "language": "fr",
    "title": "Le registre de langue : soutenu, courant, familier",
    "summary": "Le français distingue trois grands registres de langue selon le contexte de communication. Choisir le bon registre est essentiel pour s'adapter à la situation et à l'interlocuteur.",
    "body": "Le **registre soutenu** s'emploie à l'écrit formel, dans la littérature ou les discours officiels : vocabulaire précis, phrases complexes, inversion du sujet, subjonctif imparfait (très rare). Exemple : *Puis-je me permettre de vous solliciter ?*\n\nLe **registre courant** correspond à la langue standard, utilisée à l'oral comme à l'écrit dans la plupart des situations professionnelles et sociales : *Est-ce que je peux vous demander un service ?*\n\nLe **registre familier** s'utilise entre proches, à l'oral surtout : vocabulaire relâché, suppression du `ne` négatif, structures simplifiées. Exemple : *Tu peux m'aider, s'te plaît ?*\n\nÀ l'écrit formel (email professionnel, rapport, dissertation), il faut éviter les tournures familières, les abréviations et le tutoiement non justifié, et privilégier des connecteurs logiques précis (`néanmoins`, `en outre`, `par ailleurs`) plutôt que leurs équivalents familiers (`mais`, `en plus`, `à part ça`).",
    "examples": [
      "Nous vous serions reconnaissants de bien vouloir nous communiquer votre réponse dans les meilleurs délais.",
      "Tu peux me filer un coup de main ce week-end ?",
      "Pourriez-vous préciser les modalités de ce contrat ?"
    ],
    "related": [
      "fr-expressions-idiomatiques",
      "fr-essai-argumentatif"
    ]
  },
  {
    "id": "fr-essai-argumentatif",
    "topic": "style",
    "level": "B2",
    "language": "fr",
    "title": "Structurer et nuancer un essai argumentatif",
    "summary": "Un essai argumentatif présente et défend un point de vue à l'aide d'une structure claire et de connecteurs logiques. La nuance permet d'éviter les affirmations trop tranchées.",
    "body": "Un essai argumentatif suit généralement une structure en trois temps : une **introduction** qui présente le sujet et annonce la thèse, un **développement** organisé en paragraphes (chacun avec un argument et un exemple), et une **conclusion** qui synthétise et ouvre la réflexion.\n\nPour structurer les paragraphes, on utilise des **connecteurs logiques** :\n\n- addition : `de plus`, `en outre`, `par ailleurs`\n- opposition : `cependant`, `néanmoins`, `en revanche`\n- cause/conséquence : `en effet`, `par conséquent`, `c'est pourquoi`\n- conclusion : `en somme`, `en définitive`, `pour conclure`\n\nPour **nuancer** un point de vue plutôt que l'asséner, on emploie des tournures comme *il semblerait que*, *on peut penser que*, *dans une certaine mesure*, ou encore le conditionnel : *cette réforme **pourrait** avoir des effets positifs*. Cette prudence rhétorique renforce la crédibilité de l'argumentation, car elle montre que l'auteur reconnaît la complexité du sujet plutôt que de l'ignorer.",
    "examples": [
      "Il semblerait que cette mesure profite surtout aux grandes entreprises, au détriment des PME.",
      "Certes, cette solution présente des avantages ; néanmoins, elle soulève plusieurs questions éthiques.",
      "En définitive, il paraît essentiel de nuancer ce débat plutôt que d'adopter une position radicale."
    ],
    "related": [
      "fr-style-registre",
      "fr-adverbes-nuances"
    ]
  },
  {
    "id": "fr-subjonctif-maitrise-c1",
    "topic": "subjunctive",
    "level": "C1",
    "language": "fr",
    "title": "La maîtrise du subjonctif",
    "summary": "Le subjonctif s'emploie après certains verbes, locutions et conjonctions exprimant le doute, la volonté ou le sentiment. À un niveau avancé, il apparaît aussi dans les relatives et après le superlatif.",
    "body": "Au-delà des emplois de base (souhait, doute, obligation), le **subjonctif** se retrouve dans deux constructions plus subtiles.\n\nDans une **proposition relative**, le subjonctif s'impose quand l'antécédent est indéfini, hypothétique ou nié :\n\n- *Je cherche un employé qui **parle** couramment le japonais.* (on ne sait pas s'il existe)\n- *Il n'y a personne qui **puisse** résoudre ce problème.*\n\nOn compare avec l'indicatif lorsque l'antécédent est réel et connu : *J'ai un employé qui **parle** couramment le japonais.*\n\nAprès un **superlatif** (le seul, le premier, le dernier, le plus/moins + adjectif), le subjonctif exprime une appréciation subjective plutôt qu'un fait objectif :\n\n- *C'est le meilleur film que j'**aie** vu cette année.*\n- *C'est la seule solution qui **soit** vraiment efficace.*\n\nOn garde l'indicatif si l'on énonce un fait vérifiable et non une opinion : *C'est le premier livre qu'il **a écrit**.*",
    "examples": [
      "Nous recherchons un candidat qui possède une expérience internationale.",
      "C'est le pire scénario que j'aie jamais imaginé.",
      "Il n'existe aucune méthode qui garantisse un succès à cent pour cent."
    ],
    "related": [
      "fr-concordance-si-c1",
      "fr-nuances-negation-c1"
    ]
  },
  {
    "id": "fr-concordance-si-c1",
    "topic": "conditionals",
    "level": "C1",
    "language": "fr",
    "title": "La concordance des temps et les phrases hypothétiques avec « si »",
    "summary": "Les phrases avec « si » suivent trois systèmes selon le degré de réalité de l'hypothèse : réel, potentiel et irréel. La concordance des temps entre la subordonnée et la principale est stricte.",
    "body": "Le français distingue trois **systèmes hypothétiques** introduits par *si*, chacun avec sa propre concordance des temps.\n\n**1. Le réel** (condition réalisable au présent ou dans le futur) : `si` + présent, puis présent ou futur dans la principale.\n\n- *Si tu **pars** maintenant, tu **arrives** à l'heure.*\n\n**2. Le potentiel** (condition possible mais incertaine, au présent ou futur) : `si` + imparfait, puis conditionnel présent.\n\n- *Si j'**avais** plus de temps, je **voyagerais** davantage.*\n\n**3. L'irréel du passé** (condition non réalisée, dans le passé) : `si` + plus-que-parfait, puis conditionnel passé.\n\n- *Si nous **avions su**, nous **serions partis** plus tôt.*\n\nUne erreur fréquente à ce niveau est de mélanger les systèmes, par exemple en utilisant le conditionnel après *si* (**incorrect** : *si j'aurais su*) — cette forme est proscrite en français standard, contrairement à certains registres oraux régionaux.\n\nOn peut aussi combiner les systèmes 2 et 3 pour exprimer une conséquence présente d'une condition passée : *Si j'**avais économisé** davantage, je **serais** riche aujourd'hui.*",
    "examples": [
      "Si le contrat était signé, nous pourrions commencer les travaux dès lundi.",
      "Si elle avait accepté cette offre, sa carrière aurait pris une tout autre direction.",
      "Si tu continues à ce rythme, tu finiras le projet avant la date limite."
    ],
    "related": [
      "fr-subjonctif-maitrise-c1",
      "fr-temps-litteraires-c1"
    ]
  },
  {
    "id": "fr-temps-litteraires-c1",
    "topic": "tenses",
    "level": "C1",
    "language": "fr",
    "title": "Les temps littéraires : le passé simple et le passé antérieur",
    "summary": "Le passé simple et le passé antérieur sont réservés à l'écrit soigné et littéraire. Ils remplacent respectivement le passé composé et le plus-que-parfait dans un récit narratif au passé.",
    "body": "Le **passé simple** exprime une action ponctuelle et achevée dans un récit écrit ; il ne s'emploie pratiquement jamais à l'oral, où le passé composé le remplace.\n\n- *Napoléon **naquit** en 1769 et **mourut** en 1821.*\n- *Elle **ouvrit** la porte et **découvrit** la pièce vide.*\n\nLe **passé antérieur** marque une action achevée juste avant une autre action au passé simple, généralement introduite par une conjonction temporelle (*quand*, *dès que*, *après que*, *lorsque*) :\n\n- *Quand il **eut terminé** son discours, l'assemblée **applaudit**.*\n- *Dès qu'elle **eut fini** de lire la lettre, elle **comprit** la gravité de la situation.*\n\nCes deux temps se rencontrent dans la littérature, l'histoire, les biographies et certains discours officiels très soignés ; ils sont absents de la conversation courante et même de la plupart des écrits journalistiques modernes, où l'on préfère le passé composé et le plus-que-parfait.\n\nÀ la troisième personne du singulier et du pluriel, le passé simple reste reconnaissable même pour un lecteur qui ne l'emploie jamais activement : c'est surtout une compétence de **lecture** à ce niveau.",
    "examples": [
      "Le roi régna pendant quarante ans avant de céder le trône à son fils.",
      "Dès qu'il eut compris son erreur, il s'empressa de la corriger.",
      "Elle se leva, traversa la salle et disparut sans un mot."
    ],
    "related": [
      "fr-concordance-si-c1",
      "fr-inversion-style-c1"
    ]
  },
  {
    "id": "fr-inversion-style-c1",
    "topic": "inversion",
    "level": "C1",
    "language": "fr",
    "title": "L'inversion pour la mise en relief et le style soigné",
    "summary": "Dans un registre soutenu, certains adverbes en tête de phrase déclenchent l'inversion du sujet. Cette construction donne un ton plus littéraire ou formel à la phrase.",
    "body": "Lorsqu'un adverbe comme *peut-être*, *à peine*, *aussi* (au sens de « c'est pourquoi »), *sans doute* ou *ainsi* est placé en tête de phrase, le français soutenu impose ou favorise l'**inversion du sujet**.\n\nAvec un sujet pronominal, l'inversion est simple :\n\n- *Peut-être **viendra-t-il** demain.*\n- *À peine **était-elle** arrivée que le téléphone sonna.*\n- *Aussi **devons-nous** rester prudents.*\n\nAvec un sujet nominal, on utilise l'**inversion complexe** (reprise par un pronom) :\n\n- *Sans doute **Marie a-t-elle** raison.*\n\nSans inversion, ces phrases restent grammaticalement correctes mais sonnent moins soutenues : *Peut-être qu'il viendra demain* (avec *que*, plus courant à l'oral).\n\nCette inversion stylistique diffère de l'inversion interrogative : ici, elle ne transforme pas la phrase en question, mais souligne un ton littéraire, une nuance de logique ou une insistance. Elle est fréquente dans l'essai, l'article de fond et la prose littéraire, plus rare dans la conversation.",
    "examples": [
      "Sans doute aurait-il préféré rester chez lui ce soir-là.",
      "À peine eut-elle terminé son discours qu'une salve d'applaudissements retentit.",
      "Aussi convient-il d'examiner cette question avec la plus grande prudence."
    ],
    "related": [
      "fr-temps-litteraires-c1",
      "fr-mise-en-relief-c1"
    ]
  },
  {
    "id": "fr-mise-en-relief-c1",
    "topic": "clauses",
    "level": "C1",
    "language": "fr",
    "title": "La mise en relief : c'est… qui / c'est… que, ce qui… c'est",
    "summary": "Les constructions clivées permettent de mettre en valeur un élément précis de la phrase. Elles structurent l'information autour d'un point focal, souvent à l'écrit argumentatif.",
    "body": "Les **phrases clivées** isolent un élément pour le mettre en relief, en le plaçant après *c'est* et en reprenant le reste de la phrase par *qui* ou *que*.\n\n- Sujet mis en relief : *C'est **Marie** qui a proposé cette idée.*\n- Complément mis en relief : *C'est **cette solution** que nous devons adopter.*\n- Complément circonstanciel : *C'est **en 1998** que l'entreprise a été fondée.*\n\nUne variante, la construction **ce qui… c'est / ce que… c'est**, permet de mettre en relief un fait ou une idée entière, souvent en tête de phrase pour structurer un raisonnement :\n\n- *Ce qui m'inquiète, **c'est** le manque de communication entre les équipes.*\n- *Ce que je propose, **c'est** de repenser entièrement notre stratégie.*\n\nCette dernière construction est particulièrement utile à l'écrit argumentatif ou académique : elle permet d'annoncer un sujet avant de le développer, en donnant au lecteur le temps de se concentrer sur l'idée essentielle avant la formulation complète.\n\nOn évite de multiplier les phrases clivées dans un même paragraphe, sous peine d'alourdir le style ; elles sont plus efficaces employées avec parcimonie, au moment précis où l'on veut souligner un point.",
    "examples": [
      "C'est grâce à son insistance que le projet a finalement vu le jour.",
      "Ce qui frappe le plus dans ce rapport, c'est l'ampleur des inégalités régionales.",
      "Ce que nous devons éviter, c'est de reproduire les erreurs du passé."
    ],
    "related": [
      "fr-inversion-style-c1",
      "fr-connecteurs-discours-c1"
    ]
  },
  {
    "id": "fr-nuances-negation-c1",
    "topic": "negation",
    "level": "C1",
    "language": "fr",
    "title": "Les négations et restrictions nuancées",
    "summary": "Au-delà de « ne… pas », le français dispose de négations plus nuancées comme « ne… guère » et « ne… point », ainsi que d'un « ne » explétif qui n'a pas de valeur négative.",
    "body": "Le registre soutenu emploie des négations plus nuancées que *ne… pas*.\n\n**Ne… guère** signifie « pas beaucoup » ou « pas vraiment », avec une nuance d'atténuation :\n\n- *Il **ne** travaille **guère** ces derniers temps.* (il travaille peu)\n- *Cela **ne** me surprend **guère**.*\n\n**Ne… point** est une négation littéraire, plus catégorique et vieillie que *ne… pas*, fréquente dans la littérature classique et encore parfois à l'écrit soigné aujourd'hui :\n\n- *Je **ne** regrette **point** ma décision.*\n\nLe **« ne » explétif**, en revanche, n'a **aucune valeur négative** : il apparaît après certains verbes (*craindre*, *avoir peur*, *éviter*) et certaines conjonctions (*avant que*, *à moins que*, *de peur que*) dans un registre soutenu, purement pour des raisons stylistiques.\n\n- *Je crains qu'il **ne** pleuve demain.* (= je crains qu'il pleuve ; ce n'est pas une négation)\n- *Partez avant qu'il **ne** soit trop tard.*\n\nÀ l'oral courant, ce « ne » explétif disparaît souvent sans que le sens change : *Je crains qu'il pleuve demain* reste parfaitement correct. Confondre ce « ne » avec une vraie négation est une erreur d'interprétation fréquente chez les apprenants avancés.",
    "examples": [
      "Elle ne sort guère depuis son opération.",
      "Je n'ai point l'intention de renoncer à ce projet.",
      "Nous devons agir avant que la situation ne s'aggrave davantage."
    ],
    "related": [
      "fr-subjonctif-maitrise-c1",
      "fr-registre-style-c1"
    ]
  },
  {
    "id": "fr-nominalisation-c1",
    "topic": "word-formation",
    "level": "C1",
    "language": "fr",
    "title": "La nominalisation",
    "summary": "La nominalisation transforme un verbe ou un adjectif en nom, ce qui permet de condenser l'information et d'adopter un style plus formel, typique de l'écrit académique et administratif.",
    "body": "La **nominalisation** consiste à transformer un verbe ou un adjectif en nom, souvent au moyen de suffixes comme `-tion`, `-ment`, `-ance`, `-ité`, `-age`.\n\n- Verbe → nom : *décider* → *la **décision*** ; *développer* → *le **développement*** ; *analyser* → *l'**analyse*** ; *arriver* → *l'**arrivée***.\n- Adjectif → nom : *complexe* → *la **complexité*** ; *fragile* → *la **fragilité*** ; *efficace* → *l'**efficacité***.\n\nCe procédé permet de **condenser l'information** dans une phrase plus dense et plus formelle, typique du style académique, administratif ou journalistique :\n\n- Style verbal : *Le gouvernement a décidé de réduire les impôts, ce qui a permis de relancer l'économie.*\n- Style nominalisé : *La **décision** du gouvernement de réduire les impôts a permis une **relance** de l'économie.*\n\nLa nominalisation permet aussi de **transformer une proposition entière en groupe nominal**, utile pour construire des phrases complexes sans multiplier les subordonnées :\n\n- *Puisqu'il a démissionné, l'entreprise doit trouver un remplaçant.* → *La **démission** de son poste oblige l'entreprise à trouver un remplaçant.*\n\nÀ l'écrit académique, un usage excessif de la nominalisation peut cependant rendre le texte abstrait et difficile à suivre ; il convient d'alterner nominalisation et tournures verbales pour garder un texte lisible.",
    "examples": [
      "La mise en œuvre de cette réforme a suscité de nombreuses critiques.",
      "L'augmentation constante des prix inquiète les consommateurs.",
      "Sa réticence à collaborer a compliqué la négociation."
    ],
    "related": [
      "fr-registre-style-c1",
      "fr-connecteurs-discours-c1"
    ]
  },
  {
    "id": "fr-participe-present-gerondif-c1",
    "topic": "gerunds-infinitives",
    "level": "C1",
    "language": "fr",
    "title": "Le participe présent et le gérondif",
    "summary": "Le participe présent et le gérondif se forment de la même manière mais ont des valeurs différentes : le premier qualifie ou remplace une relative, le second exprime la manière ou la simultanéité.",
    "body": "Le **participe présent** (`-ant`) et le **gérondif** (`en` + `-ant`) partagent la même forme verbale mais ont des fonctions distinctes.\n\nLe **participe présent**, employé seul, fonctionne souvent comme un adjectif ou remplace une proposition relative ; il reste invariable dans son emploi verbal :\n\n- *Les étudiants **ayant** terminé leur examen peuvent sortir.* (= qui ont terminé)\n- *C'est une décision **surprenant** tout le monde.*\n\nLe **gérondif**, précédé de *en*, exprime la **simultanéité**, la **manière** ou la **condition**, et se rapporte obligatoirement au sujet de la proposition principale :\n\n- *Elle a répondu **en souriant**.* (manière)\n- *Il s'est blessé **en courant**.* (simultanéité)\n- ***En travaillant** davantage, tu réussirais.* (condition)\n\nUne confusion fréquente : le participe présent peut avoir son propre sujet, différent de celui de la principale (*Le temps **le permettant**, nous sortirons*), alors que le gérondif partage toujours le sujet de la principale — une règle qu'il est facile d'enfreindre par calque d'autres langues.\n\nOn ajoute parfois *tout* devant le gérondif pour insister sur la simultanéité ou une opposition : *Tout **en comprenant** ses raisons, je ne suis pas d'accord.*",
    "examples": [
      "Connaissant bien la région, elle nous a proposé un itinéraire original.",
      "Il a réussi son entretien en restant calme malgré la pression.",
      "Tout en respectant son point de vue, je maintiens ma position."
    ],
    "related": [
      "fr-nominalisation-c1",
      "fr-temps-litteraires-c1"
    ]
  },
  {
    "id": "fr-connecteurs-discours-c1",
    "topic": "discourse",
    "level": "C1",
    "language": "fr",
    "title": "Les connecteurs logiques avancés",
    "summary": "Des connecteurs comme « néanmoins », « toutefois », « par conséquent », « en dépit de » et « dans la mesure où » structurent l'argumentation à l'écrit soutenu en marquant nuance, cause ou concession.",
    "body": "Les connecteurs logiques avancés articulent les idées avec précision dans un texte argumentatif.\n\n**Opposition/concession nuancée :**\n\n- *Néanmoins* et *toutefois* introduisent une nuance ou une restriction, plus formels que *mais* : *Les résultats sont encourageants ; **néanmoins**, des efforts restent nécessaires.*\n- *En dépit de* (+ nom) exprime une concession, synonyme soutenu de *malgré* : ***En dépit de** ses efforts, il n'a pas obtenu le poste.*\n\n**Conséquence :**\n\n- *Par conséquent* introduit une conséquence logique et formelle : *Les ventes ont chuté ; **par conséquent**, l'entreprise a réduit ses effectifs.*\n\n**Cause/condition restrictive :**\n\n- *Dans la mesure où* introduit une cause perçue comme une condition ou une justification partielle : *Cette solution est acceptable **dans la mesure où** elle respecte le budget alloué.*\n\nCes connecteurs se distinguent de leurs équivalents courants (*mais*, *donc*, *parce que*) par leur registre plus soutenu et leur précision sémantique : *néanmoins* nuance sans contredire totalement, alors que *toutefois* introduit souvent une restriction plus ponctuelle. Un texte académique alterne judicieusement ces connecteurs pour éviter la répétition tout en gardant une logique argumentative claire.",
    "examples": [
      "Le projet a pris du retard ; toutefois, la qualité finale n'en a pas souffert.",
      "En dépit de la crise économique, l'entreprise a maintenu tous ses emplois.",
      "Cette mesure ne sera efficace que dans la mesure où elle s'accompagne d'un contrôle rigoureux."
    ],
    "related": [
      "fr-mise-en-relief-c1",
      "fr-nominalisation-c1"
    ]
  },
  {
    "id": "fr-registre-style-c1",
    "topic": "style",
    "level": "C1",
    "language": "fr",
    "title": "La précision du registre : soutenu, académique, familier",
    "summary": "Le choix du vocabulaire, des structures grammaticales et des tournures varie selon le registre de langue. Un locuteur avancé adapte consciemment son registre à la situation de communication.",
    "body": "Le **registre de langue** désigne l'ensemble des choix lexicaux et grammaticaux adaptés à une situation de communication donnée.\n\nLe **registre familier** se caractérise par l'omission du *ne* négatif (*je sais pas*), l'usage de *on* pour *nous*, des mots comme *bosser*, *bouquin*, *fric*, et une syntaxe relâchée (questions sans inversion : *Tu viens ?*).\n\nLe **registre courant** (neutre) est celui de la conversation standard, sans marque particulière : *je ne sais pas*, vocabulaire usuel, syntaxe correcte mais simple.\n\nLe **registre soutenu/académique** privilégie l'inversion du sujet dans les questions (*Viendrez-vous ?*), le subjonctif après certaines locutions, le passé simple à l'écrit narratif, la nominalisation, et un vocabulaire plus précis ou latinisant (*nonobstant*, *quant à*, *il convient de*, *effectuer* pour *faire*).\n\nUn même contenu change de forme selon le registre :\n\n- Familier : *Il a pas pu venir parce qu'il bossait.*\n- Courant : *Il n'a pas pu venir parce qu'il travaillait.*\n- Soutenu : *Il lui a été impossible de se joindre à nous, ses obligations professionnelles l'en ayant empêché.*\n\nLa compétence clé à ce niveau n'est pas seulement de reconnaître ces registres, mais de savoir **passer consciemment de l'un à l'autre** selon l'interlocuteur, le support (courriel professionnel, dissertation, conversation entre amis) et l'effet recherché.",
    "examples": [
      "Ce document, rédigé dans un style résolument administratif, use d'un vocabulaire particulièrement soutenu.",
      "Entre amis, on dit plutôt « t'inquiète » que « ne vous inquiétez pas ».",
      "Dans un rapport professionnel, on préférera « il convient de souligner » à « faut dire que »."
    ],
    "related": [
      "fr-nominalisation-c1",
      "fr-idiomes-proverbes-c1"
    ]
  },
  {
    "id": "fr-idiomes-proverbes-c1",
    "topic": "idioms",
    "level": "C1",
    "language": "fr",
    "title": "Les expressions idiomatiques et les proverbes",
    "summary": "Les expressions idiomatiques et les proverbes enrichissent l'expression orale et écrite en résumant une idée complexe en une formule imagée, souvent intraduisible littéralement.",
    "body": "Les **expressions idiomatiques** sont des groupes de mots dont le sens ne se déduit pas de la signification littérale de chaque mot ; elles doivent être apprises comme des unités globales.\n\n- *Poser un lapin à quelqu'un* : ne pas venir à un rendez-vous sans prévenir.\n- *Avoir le cafard* : se sentir triste ou déprimé.\n- *Casser les pieds à quelqu'un* : ennuyer, importuner quelqu'un.\n- *Mettre les points sur les i* : clarifier une situation de façon précise, parfois avec fermeté.\n\nLes **proverbes** condensent une sagesse populaire en une phrase figée, souvent utilisée telle quelle sans modification :\n\n- *Petit à petit, l'oiseau fait son nid.* (la patience et la persévérance mènent au succès)\n- *Il ne faut pas vendre la peau de l'ours avant de l'avoir tué.* (ne pas se réjouir trop tôt d'un succès incertain)\n- *L'habit ne fait pas le moine.* (il ne faut pas juger sur l'apparence)\n\nCes expressions sont fréquentes à l'oral et dans la presse, où elles ajoutent une touche d'humour, d'ironie ou de familiarité contrôlée à un discours par ailleurs formel. Leur maîtrise permet de sonner naturel plutôt que scolaire, mais un emploi excessif ou mal choisi peut sembler artificiel : il convient de les utiliser avec justesse, dans le bon contexte.",
    "examples": [
      "Il m'a encore posé un lapin ce soir, c'est la troisième fois ce mois-ci.",
      "Ne vendons pas la peau de l'ours avant de l'avoir tué : le contrat n'est pas encore signé.",
      "Petit à petit, l'oiseau fait son nid : après des années d'efforts, son entreprise commence enfin à prospérer."
    ],
    "related": [
      "fr-registre-style-c1",
      "fr-ecrit-academique-c1"
    ]
  },
  {
    "id": "fr-ecrit-academique-c1",
    "topic": "style",
    "level": "C1",
    "language": "fr",
    "title": "L'écrit académique : structurer une dissertation ou un rapport",
    "summary": "La dissertation et le rapport académiques suivent une structure rigoureuse en trois parties, avec une introduction qui annonce le plan, un développement argumenté et une conclusion qui synthétise sans répéter.",
    "body": "Un **écrit académique** structuré (dissertation, rapport, essai argumentatif) suit une architecture précise, indépendante du sujet traité.\n\nL'**introduction** comporte trois étapes : une accroche qui situe le sujet, une problématique formulée sous forme de question implicite ou explicite, et une annonce du plan qui informe le lecteur de la progression à venir : *Nous verrons, dans un premier temps, que… avant d'examiner, dans un second temps, …*\n\nLe **développement** s'organise généralement en deux ou trois parties, chacune introduite par une idée directrice et étayée par des arguments, des exemples concrets et, si pertinent, des références. Chaque partie s'articule à la suivante grâce à des **connecteurs logiques** (voir l'entrée sur les connecteurs avancés) et une phrase de transition qui rappelle l'idée précédente avant d'introduire la suivante.\n\nLa **conclusion** répond explicitement à la problématique posée en introduction, en synthétisant les arguments sans se contenter de les répéter, et peut s'ouvrir sur une perspective plus large ou une question connexe : *Ces éléments montrent que…, ce qui invite à s'interroger, plus largement, sur…*\n\nÀ ce niveau, il convient d'éviter le style trop direct de l'oral (*je pense que*, *à mon avis*) au profit de formulations plus distanciées et argumentées (*il apparaît que*, *l'on peut soutenir que*, *ces données suggèrent que*), sans pour autant sombrer dans un jargon inutilement complexe.",
    "examples": [
      "Nous examinerons, dans un premier temps, les causes économiques de ce phénomène, avant d'en analyser les conséquences sociales.",
      "Ces données suggèrent que la réforme, bien qu'imparfaite, a produit des effets globalement positifs.",
      "En définitive, cette analyse invite à repenser plus largement le rôle de l'État dans ce secteur."
    ],
    "related": [
      "fr-connecteurs-discours-c1",
      "fr-registre-style-c1"
    ]
  },
  {
    "id": "fr-systeme-verbal-nuances",
    "topic": "tenses",
    "level": "C2",
    "language": "fr",
    "title": "La maîtrise du système verbal : valeurs stylistiques des temps et des modes",
    "summary": "Au niveau C2, le choix d'un temps ou d'un mode ne relève plus seulement de la chronologie mais devient un outil stylistique. Un même fait peut être exprimé par plusieurs temps selon l'effet recherché : distance, ironie, emphase ou vivacité narrative.",
    "body": "À ce stade, il ne s'agit plus d'apprendre de nouveaux temps, mais de comprendre les **valeurs secondaires** qu'ils peuvent prendre en discours. Le **présent de narration** (ou présent historique) rend un événement passé plus vivant : *En 1789, le peuple prend la Bastille.* L'**imparfait dit « d'atténuation »** ou de politesse adoucit une demande : *Je voulais vous demander un service.* L'**imparfait hypocoristique**, typique de l'oral familier, sert à évoquer un jeu ou une fiction partagée : *Alors, moi j'étais le pirate et toi tu me poursuivais.*\n\nLe **futur** peut exprimer, hors de toute valeur temporelle, une **atténuation polie** (*Je vous demanderai un peu de patience*) ou, au contraire, une **injonction ferme** proche de l'impératif (*Vous vous tairez immédiatement !*). Le **conditionnel**, quant à lui, dépasse largement l'hypothèse : il sert à rapporter une information **non confirmée** dans la presse (*Le suspect serait en fuite*), à exprimer l'**indignation** (*Moi, j'accepterais cela ?!*) ou le **rêve éveillé** (*On serait sur une île déserte…*).\n\nEnfin, le passage au **subjonctif** au lieu de l'indicatif dans une subordonnée peut signaler un jugement, un doute ou une distance énonciative que l'indicatif ne permettrait pas d'exprimer aussi finement.",
    "examples": [
      "Le 14 juillet, la foule s'empare de la Bastille et le roi comprend que tout vacille.",
      "Je voulais savoir si vous seriez disponible cet après-midi.",
      "Selon plusieurs témoins, l'incident se serait produit vers minuit.",
      "Alors moi, j'étais la reine et toi tu m'apportais mon petit-déjeuner au lit !"
    ],
    "related": [
      "fr-discours-rapporte-libre",
      "fr-conditionnel-passe"
    ]
  },
  {
    "id": "fr-construction-causative",
    "topic": "verbs",
    "level": "C2",
    "language": "fr",
    "title": "Les constructions causatives : faire, se faire, se laisser + infinitif",
    "summary": "Les constructions causatives permettent d'exprimer qu'un sujet provoque, subit ou autorise une action accomplie par un autre agent, sans employer de subordonnée complète. Elles se distinguent par des nuances subtiles d'agentivité et de responsabilité.",
    "body": "La construction **faire + infinitif** (le « faire causatif ») indique que le sujet est à l'origine de l'action mais ne l'exécute pas lui-même : *Elle fait réparer sa voiture.* L'agent réel, s'il est exprimé, se construit avec `par` (s'il y a déjà un COD) ou `à` : *Elle fait réparer sa voiture par un mécanicien.* Un piège fréquent concerne l'**accord du participe passé** : avec `faire` causatif, le participe reste **invariable**, même si un pronom COD le précède : *La voiture qu'elle a fait réparer* (jamais *faite*).\n\nLa construction **se faire + infinitif** exprime que le sujet **subit** l'action, souvent avec une nuance négative ou passive : *Il s'est fait voler son portefeuille.* Ici encore, le participe *fait* est invariable.\n\nLa construction **se laisser + infinitif** implique un degré de **consentement passif** ou de résignation : *Elle s'est laissé convaincre* (invariable). Cette construction souligne que le sujet aurait pu résister mais ne l'a pas fait.\n\nOn distingue ces trois constructions par le degré d'implication du sujet : **agent volontaire et organisateur** (faire), **victime subissant l'action** (se faire), **consentement ou abandon** (se laisser).",
    "examples": [
      "Le directeur a fait refaire entièrement la façade de l'immeuble.",
      "Ils se sont fait surprendre par l'orage en pleine randonnée.",
      "Elle s'est laissé séduire par les promesses de ce vendeur trop habile.",
      "La maison qu'ils ont fait construire domine toute la vallée."
    ],
    "related": [
      "fr-accord-participe-passe-complexe",
      "fr-passif-avance"
    ]
  },
  {
    "id": "fr-accord-participe-passe-complexe",
    "topic": "verbs",
    "level": "C2",
    "language": "fr",
    "title": "L'accord complexe du participe passé",
    "summary": "Au-delà de la règle de base (accord avec avoir seulement si le COD est antéposé), certains cas restent difficiles : les verbes pronominaux, les participes suivis d'un infinitif, et les participes invariables par nature.",
    "body": "Avec l'auxiliaire **avoir**, le participe passé s'accorde avec le **COD antéposé**, c'est-à-dire placé avant le verbe : *Les lettres que j'ai reçues* (COD = *lettres*, antéposé par *que*) mais *J'ai reçu des lettres* (COD postposé, pas d'accord). Ce cas de base cache des difficultés : lorsque le participe est suivi d'un **infinitif**, l'accord ne se fait que si le COD antéposé est aussi le sujet logique de l'infinitif : *Les musiciens que j'ai entendus jouer* (les musiciens jouent → accord) mais *La sonate que j'ai entendu jouer* (la sonate ne joue pas, elle est jouée → invariable).\n\nPour les **verbes pronominaux**, trois cas se distinguent. D'abord, les pronominaux **réfléchis ou réciproques** : le participe s'accorde avec le COD si le pronom réfléchi est bien COD (*Ils se sont lavés* — *se* = COD) mais reste invariable si le pronom est COI (*Ils se sont lavé les mains* — *se* = COI, *les mains* = COD postposé). Ensuite, les pronominaux **essentiellement pronominaux** ou **de sens passif** (*s'enfuir, s'évanouir, se vendre*) s'accordent toujours avec le sujet : *Elle s'est évanouie.* *Ces livres se sont bien vendus.*\n\nEnfin, certains participes restent **invariables par construction** : après `faire` causatif, et dans des expressions figées comme *ci-joint*, *vu*, *étant donné* lorsqu'elles précèdent le nom : *Vu les circonstances, nous annulons la réunion.*",
    "examples": [
      "Les erreurs qu'elle a corrigées ont considérablement amélioré le texte.",
      "La chanson que je l'ai entendue chanter m'a bouleversé.",
      "Ils se sont écrit pendant des années avant de se rencontrer enfin.",
      "Vu les résultats obtenus, le comité a décidé de poursuivre le projet."
    ],
    "related": [
      "fr-construction-causative",
      "fr-passif-avance"
    ]
  },
  {
    "id": "fr-passif-avance",
    "topic": "passive",
    "level": "C2",
    "language": "fr",
    "title": "Les constructions passives et impersonnelles avancées",
    "summary": "Au-delà du passif canonique en être + participe passé, le français dispose de moyens alternatifs pour exprimer une action sans agent identifié ou pour déplacer le sujet réel : le pronom on, les tournures pronominales de sens passif, et les constructions impersonnelles.",
    "body": "Le **passif canonique** (`être` + participe passé, complément d'agent en `par` ou `de`) reste réservé à un registre plutôt formel et peut alourdir la phrase. Le français préfère souvent des solutions plus idiomatiques.\n\nLe pronom **on** permet d'exprimer une action sans désigner l'agent, avec une valeur proche du passif anglais : *On a découvert de nouvelles preuves* équivaut stylistiquement à *De nouvelles preuves ont été découvertes*, mais sonne plus naturel à l'oral comme à l'écrit courant.\n\nLes tournures **se + verbe** de sens passif expriment qu'une action se produit sans agent précis, souvent pour des propriétés générales ou des usages habituels : *Ce vin se boit frais.* *Cette expression ne s'emploie plus.* Cette construction est particulièrement fréquente pour décrire des usages, des habitudes ou des caractéristiques : *Le fromage se mange en fin de repas.*\n\nLes constructions **impersonnelles** avec `il` (sans référent) déplacent le sujet réel après le verbe, ce qui permet de mettre en relief l'information nouvelle : *Il a été décidé que la réunion serait reportée* ; *Il se peut qu'elle ait raison* ; *Il s'avère que le contrat était invalide*. Ce procédé, très employé dans le discours administratif, juridique et académique, permet une **désagentivisation** volontaire, souvent pour des raisons de diplomatie ou de neutralité rhétorique.",
    "examples": [
      "On m'a informé hier que le projet ne serait finalement pas retenu.",
      "Cette huile s'utilise aussi bien en cuisine qu'en cosmétique.",
      "Il a été établi que le document avait été falsifié.",
      "Il se dit, dans certains cercles, que le ministre songerait à démissionner."
    ],
    "related": [
      "fr-construction-causative",
      "fr-mise-en-relief-inversion"
    ]
  },
  {
    "id": "fr-subordination-enchassement",
    "topic": "clauses",
    "level": "C2",
    "language": "fr",
    "title": "Les subordonnées complexes et l'enchâssement des propositions",
    "summary": "Un discours de haut niveau articule plusieurs propositions subordonnées les unes dans les autres, créant des phrases denses où relatives, complétives et circonstancielles s'enchâssent selon une hiérarchie précise.",
    "body": "L'**enchâssement** désigne le fait qu'une proposition subordonnée puisse elle-même contenir une autre subordonnée, créant des phrases à plusieurs degrés de profondeur syntaxique. Une phrase complexe et maîtrisée articule souvent une **relative** à l'intérieur d'une **complétive**, elle-même dépendante d'une **circonstancielle** : *Je pense que l'homme dont vous parlez, bien qu'il ait longtemps nié les faits, finira par avouer.*\n\nCe type de construction exige une vigilance particulière sur trois points. D'abord, la **cohérence des modes** : chaque subordonnée impose son propre mode selon son verbe recteur ou sa conjonction (indicatif après *penser que* à la forme affirmative, subjonctif après *bien que*). Ensuite, la **clarté des rattachements** : plus les propositions s'enchâssent, plus il faut veiller à ce que chaque pronom relatif renvoie sans ambiguïté à son antécédent. Enfin, l'**équilibre rythmique** : une accumulation excessive de subordonnées nuit à la lisibilité et alourdit le style ; l'habileté consiste à doser l'enchâssement pour créer un effet de densité maîtrisée plutôt qu'une confusion syntaxique.\n\nÀ l'écrit soigné, cet enchâssement sert souvent à hiérarchiser l'information : l'idée principale reste portée par la proposition régissante, tandis que les subordonnées enchâssées apportent nuances, réserves ou précisions sans rompre le fil du raisonnement.",
    "examples": [
      "Le rapport que la commission a publié, alors même qu'il contredisait les attentes du gouvernement, a été largement salué par les experts.",
      "Je doute que la solution qu'il propose, aussi séduisante qu'elle paraisse, résiste à un examen approfondi.",
      "Ceux qui pensent que la crise, quelle qu'en soit l'ampleur, se résorbera d'elle-même se trompent lourdement.",
      "Elle a expliqué que le projet, dont elle avait pourtant vanté les mérites, ne verrait finalement jamais le jour."
    ],
    "related": [
      "fr-concession-opposition-avancee",
      "fr-discours-rapporte-libre"
    ]
  },
  {
    "id": "fr-concession-opposition-avancee",
    "topic": "conjunctions",
    "level": "C2",
    "language": "fr",
    "title": "La concession et l'opposition avancées",
    "summary": "Au niveau C2, la concession se manifeste par des tournures sophistiquées comme quelque… que, si… que, tout… que ou avoir beau + infinitif, qui expriment toutes qu'un fait, aussi vrai ou intense soit-il, n'empêche pas une conséquence contraire.",
    "body": "La structure **avoir beau + infinitif** exprime une concession sans recourir au subjonctif : le fait est présenté comme un effort vain. *Il a beau s'entraîner tous les jours, il ne progresse pas.* On note l'absence de conjonction : `avoir beau` porte à lui seul toute la valeur concessive.\n\nLes tournures **quelque… que**, **si… que** et **tout… que** exigent toutes le **subjonctif** dans la subordonnée et s'emploient devant un adjectif ou un adverbe : *Quelque talentueux qu'il soit, il devra encore beaucoup travailler.* *Si difficile que soit la tâche, elle reste réalisable.* La construction **tout… que**, plus littéraire, admet parfois l'indicatif lorsque le fait est présenté comme certain plutôt qu'hypothétique : *Tout compétent qu'il est (ou qu'il soit), il a commis une erreur.*\n\nOn distingue ces tournures de la **concession pure** (marquée par *bien que*, *quoique* + subjonctif) en ce qu'elles portent sur un **degré ou une intensité** (« aussi… que cela puisse être ») plutôt que sur un simple fait. La nuance stylistique est réelle : *quelque… que* et *si… que* relèvent d'un registre soutenu, presque littéraire, tandis qu'*avoir beau* reste d'usage courant et oral.\n\nEnfin, l'**opposition** (sans concession) se marque par *alors que*, *tandis que* (indicatif), qui mettent simplement en regard deux faits contrastés sans idée d'obstacle surmonté : *Il aime la montagne, alors que sa sœur préfère la mer.*",
    "examples": [
      "Elle a beau multiplier les explications, personne ne semble la comprendre.",
      "Quelque compliqué que soit ce dossier, nous devrons le traiter avant vendredi.",
      "Si brillante que fût sa démonstration, elle n'a convaincu personne dans la salle.",
      "Tout expérimenté qu'il est, il n'avait jamais rencontré un cas aussi rare."
    ],
    "related": [
      "fr-subordination-enchassement",
      "fr-mise-en-relief-inversion"
    ]
  },
  {
    "id": "fr-idiomatismes-jeux-de-mots",
    "topic": "idioms",
    "level": "C2",
    "language": "fr",
    "title": "L'usage idiomatique avancé et les jeux de mots",
    "summary": "La maîtrise idiomatique du français à un niveau proche du natif suppose de reconnaître les expressions figées détournées volontairement, les calembours et les allusions culturelles, souvent utilisés pour créer un effet humoristique ou critique.",
    "body": "Une expression **idiomatique figée** (*poser un lapin*, *avoir le cafard*, *mettre la charrue avant les bœufs*) peut être **détournée intentionnellement** à des fins stylistiques, un procédé fréquent dans la presse, la publicité ou la conversation spirituelle. Reconnaître ce détournement suppose de connaître d'abord la forme originale.\n\nLe **calembour** (jeu de mots fondé sur l'homophonie ou la polysémie) exploite la richesse sonore du français. Ce type d'humour repose sur une **double lecture** simultanée du même énoncé, l'une littérale et l'autre figurée ou sonore.\n\nCertaines expressions relèvent aussi de l'**allusion culturelle**, renvoyant à un texte, une œuvre ou un événement partagé implicitement par les locuteurs (une citation classique, un titre de film détourné). Leur compréhension exige une compétence encyclopédique autant que linguistique.\n\nEnfin, à ce niveau, on distingue l'expression **figée** (dont le sens ne se déduit pas des mots pris isolément, comme *tomber dans les pommes*) de la **métaphore vive**, encore perçue comme une image, et du **cliché**, expression figée mais dévalorisée par l'usage excessif. Un locuteur de niveau C2 sait manier ces trois registres et percevoir quand une expression est employée au premier ou au second degré.",
    "examples": [
      "Ce journaliste a un vrai talent pour détourner les expressions toutes faites et faire mouche à chaque fois.",
      "« Qui vole un œuf vole un bœuf », dit-on — mais dans cette affaire, c'est plutôt tout le poulailler qui a disparu.",
      "Son discours regorgeait de calembours si subtils que seule la moitié de la salle a saisi la plaisanterie.",
      "En reprenant ce titre de film à contre-emploi, la publicité joue sur une référence que tout le monde reconnaît sans qu'elle soit jamais nommée."
    ],
    "related": [
      "fr-figures-de-style",
      "fr-style-registres"
    ]
  },
  {
    "id": "fr-figures-de-style",
    "topic": "style",
    "level": "C2",
    "language": "fr",
    "title": "Les figures de style : métaphore, litote, euphémisme, ironie",
    "summary": "Les figures de style permettent de dire plus, moins ou autrement que le sens littéral, en jouant sur l'image, l'atténuation ou le contraste entre ce qui est dit et ce qui est réellement pensé.",
    "body": "La **métaphore** établit une comparaison implicite, sans outil comparatif (« comme », « tel que ») : *Le temps est un voleur.* Elle diffère de la **comparaison** explicite (*Le temps passe comme un voleur*) en fusionnant directement les deux réalités comparées, ce qui produit un effet plus dense et souvent plus poétique ou percutant.\n\nLa **litote** consiste à dire **moins pour suggérer plus**, en niant le contraire de ce que l'on veut affirmer : *Ce n'est pas mauvais* (pour dire que c'est très bon) ; la célèbre réplique cornélienne *Va, je ne te hais point* signifie en réalité un amour profond. La litote atténue en apparence pour renforcer en réalité l'intensité du propos.\n\nL'**euphémisme**, à l'inverse, adoucit une réalité désagréable ou choquante en la formulant de façon plus douce : *Il nous a quittés* (pour *il est mort*), *un pays en voie de développement* (pour *pauvre*). L'euphémisme relève souvent d'une intention de politesse, de pudeur ou, dans certains contextes politiques, d'une volonté d'atténuer délibérément une réalité gênante.\n\nEnfin, l'**ironie** repose sur un **écart volontaire** entre ce qui est dit et ce qui est réellement pensé, l'énonciateur comptant sur son destinataire pour percevoir ce décalage grâce au contexte, au ton ou à une exagération manifeste : *Quelle merveilleuse journée !* dit sous une pluie battante. Contrairement au mensonge, l'ironie ne cherche pas à tromper mais à faire percevoir, par la contradiction même, le jugement réel du locuteur.",
    "examples": [
      "Cette ville est un labyrinthe où chaque rue ressemble à la précédente.",
      "Je ne suis pas mécontent du résultat, disons-le ainsi.",
      "Après cette restructuration, plusieurs postes ont été rendus disponibles.",
      "Bravo, quelle stratégie brillante : nous avons perdu notre meilleur client en une semaine."
    ],
    "related": [
      "fr-style-registres",
      "fr-idiomatismes-jeux-de-mots"
    ]
  },
  {
    "id": "fr-style-registres",
    "topic": "style",
    "level": "C2",
    "language": "fr",
    "title": "La maîtrise du style : littéraire, journalistique, académique",
    "summary": "Chaque registre d'écriture obéit à des conventions propres de syntaxe, de lexique et de ton. Savoir les distinguer et les adapter à son intention est une compétence caractéristique du niveau C2.",
    "body": "Le **style littéraire** privilégie la richesse lexicale, les figures de style, les phrases longues et rythmées, et une certaine liberté syntaxique (inversions, ellipses). Le temps narratif de référence reste le **passé simple** à l'écrit soutenu, accompagné de l'imparfait pour la description et le décor. La ponctuation y joue un rôle expressif fort (tirets, points de suspension).\n\nLe **style journalistique** vise la clarté et la densité informative : phrases généralement plus courtes, structure en pyramide inversée (l'information essentielle d'abord), usage fréquent du **conditionnel d'information non confirmée** (*Le suspect aurait avoué*) et d'un lexique concret, factuel, mais aussi de titres accrocheurs jouant parfois sur les figures de style.\n\nLe **style académique**, quant à lui, se caractérise par une syntaxe rigoureusement organisée (connecteurs logiques explicites : *par conséquent*, *néanmoins*, *dans cette perspective*), un lexique spécialisé et précis, l'évitement du « je » au profit du **on**, du **nous de modestie**, ou de tournures impersonnelles (*il convient de*, *il apparaît que*), ainsi qu'un usage fréquent du **conditionnel** ou de modalisateurs (*semble-t-il*, *sans doute*) pour nuancer une affirmation et respecter la prudence scientifique attendue du discours savant.\n\nLa compétence de niveau C2 consiste à **reconnaître ces marqueurs** dans un texte donné, mais surtout à savoir **passer consciemment de l'un à l'autre** selon la situation de communication, sans mélanger involontairement les registres.",
    "examples": [
      "Le vent se leva soudain, arrachant aux arbres leurs dernières feuilles, et la nuit tomba comme un rideau de deuil.",
      "Selon des sources proches du dossier, l'accord aurait été trouvé dans la nuit de mardi à mercredi.",
      "Il convient dès lors de s'interroger sur les limites méthodologiques de cette approche, qui semble, à certains égards, insuffisamment étayée.",
      "On ne saurait, dans le cadre de cette étude, prétendre épuiser l'ensemble des variables en jeu."
    ],
    "related": [
      "fr-figures-de-style",
      "fr-mise-en-relief-inversion"
    ]
  },
  {
    "id": "fr-discours-rapporte-libre",
    "topic": "reported-speech",
    "level": "C2",
    "language": "fr",
    "title": "Le discours rapporté libre et les nuances modales du récit",
    "summary": "Le discours rapporté libre (ou indirect libre) fusionne la voix du narrateur et celle du personnage sans marque de subordination explicite, créant une ambiguïté énonciative volontaire caractéristique du récit littéraire moderne.",
    "body": "Le **discours indirect** classique subordonne les paroles rapportées à un verbe introducteur (*Il a dit qu'il viendrait*) et applique la **concordance des temps** habituelle (présent → imparfait, futur → conditionnel, passé composé → plus-que-parfait). Le **discours direct** conserve, lui, les paroles exactes entre guillemets, avec leurs marques d'énonciation propres.\n\nLe **discours indirect libre**, en revanche, ne comporte **ni verbe introducteur ni subordination** : il reprend les temps et les pronoms du discours indirect (le récit reste à la troisième personne, au passé), mais conserve la **ponctuation expressive**, les **exclamations**, les **interrogations** et le **rythme** propres à la parole ou à la pensée du personnage. Le lecteur doit alors déduire, du seul contexte, que l'on quitte la voix neutre du narrateur pour épouser le point de vue intérieur d'un personnage : *Elle regarda la lettre. Comment avait-elle pu être aussi naïve ? Il ne reviendrait jamais.* Ici, aucune marque grammaticale explicite ne signale le changement de voix — seuls le contenu et le ton trahissent la pensée du personnage plutôt que celle du narrateur.\n\nCe procédé, largement exploité par le roman moderne, crée une **proximité psychologique** avec le personnage tout en conservant la structure narrative à la troisième personne, brouillant ainsi la frontière entre récit objectif et subjectivité intérieure. Sa reconnaissance exige une lecture attentive aux **indices temporels** (« maintenant », « hier », « demain » employés dans un contexte au passé) qui trahissent une pensée rapportée plutôt qu'une narration neutre.",
    "examples": [
      "Il relut le message une dernière fois. Tout cela n'avait décidément aucun sens.",
      "Elle hésitait devant la porte. Fallait-il vraiment entrer, après tout ce qui s'était passé ?",
      "Le vieil homme soupira. Demain, tout serait différent, se disait-il sans trop y croire.",
      "Marie referma le carnet. Jamais elle n'oserait avouer une telle chose à sa famille."
    ],
    "related": [
      "fr-systeme-verbal-nuances",
      "fr-subordination-enchassement"
    ]
  },
  {
    "id": "fr-mise-en-relief-inversion",
    "topic": "inversion",
    "level": "C2",
    "language": "fr",
    "title": "Les procédés rhétoriques et la mise en relief subtile",
    "summary": "Le français dispose de plusieurs moyens syntaxiques pour mettre un élément en valeur sans recourir systématiquement à c'est… qui/que : inversion du sujet, antéposition, et dislocation à gauche ou à droite.",
    "body": "La **mise en relief** de base repose sur *c'est… qui/que* (*C'est Paul qui a raison*), mais un niveau C2 emploie aussi des tournures plus subtiles. L'**inversion du sujet** après un adverbe ou une locution en tête de phrase (*à peine*, *aussi*, *peut-être*, *sans doute*) relève d'un registre soutenu : *À peine était-il arrivé qu'il repartait déjà.* *Aussi convient-il de rester prudent.* Cette inversion, dite « stylistique », marque le passage à un registre plus littéraire ou formel et signale un lien logique fort avec ce qui précède.\n\nL'**antéposition** consiste à placer en tête de phrase un élément normalement postposé (complément, adjectif, participe) pour le mettre en valeur : *Rare est le talent qui s'exprime avec autant de sobriété.* *Grande fut sa surprise en découvrant la nouvelle.* Ce procédé, plus littéraire, crée un effet d'emphase par le simple déplacement syntaxique.\n\nLa **dislocation à gauche** reprend en tête de phrase un élément ensuite repris par un pronom : *Ce dossier, je le connais par cœur.* La **dislocation à droite** fait l'inverse, le pronom annonçant l'élément rejeté en fin de phrase : *Il est redoutable, ce candidat.* Ces dislocations, très fréquentes à l'oral comme à l'écrit expressif, permettent de hiérarchiser l'information en distinguant le **thème** (ce dont on parle) du **rhème** (ce qu'on en dit) sans passer par une structure figée.\n\nEnsemble, ces procédés offrent une **palette rhétorique** bien plus riche que la seule tournure clivée, permettant de moduler finement l'emphase selon le registre visé.",
    "examples": [
      "Peut-être conviendrait-il de revoir entièrement notre stratégie avant la fin de l'année.",
      "Rares sont les artistes capables d'une telle constance dans l'exigence.",
      "Ce projet, personne ne l'avait vu venir avec une telle ampleur.",
      "Redoutable, ce silence qui suivit l'annonce des résultats."
    ],
    "related": [
      "fr-style-registres",
      "fr-figures-de-style"
    ]
  }
];
