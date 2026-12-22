/* Horus Heresy Reading Guide 4.0.0: the books.
   Edit this file to change the guide, then run: node tools/release.mjs <new version>

   PHASES   the parts, in order
   BOOKS    in reading order
     p   part            no  number on the spine ('+' = novella or extra)
     sot Siege of Terra  sc  The Scouring (they change the label on the number tile)
     r   entertainment out of 10 (null = too new to score)
     v   verdict: essential | recommended | optional | skip
     rg  Raven Guard content: l = lead | major | minor, n = what it is
   RG_ACTS  the Raven Guard path. ref = a book in BOOKS; own items have their own tick.
            in = the book that contains the story (finishing that book counts).
   ORDER    fixed order used by backup links. Add new ids at the end; never reorder or remove. */
export const PHASES = [
  { id: 'p1', num: 'Part I', title: 'The Fall', sub: 'Horus turns. Isstvaan III and the Dropsite Massacre.' },
  { id: 'p2', num: 'Part II', title: 'The War Widens', sub: 'Mars, Prospero, Lorgar and the secret war.' },
  { id: 'p3', num: 'Part III', title: 'Calth and the Shadow Crusade', sub: 'The Word Bearers and World Eaters strike Ultramar.' },
  { id: 'p4', num: 'Part IV', title: 'Imperium Secundus', sub: 'Guilliman’s second empire and the long middle of the war.' },
  { id: 'p5', num: 'Part V', title: 'The Road to Terra', sub: 'The last campaigns before the Siege.' },
  { id: 'p6', num: 'Part VI', title: 'The Siege of Terra', sub: 'The end of the Heresy.' },
  { id: 'p7', num: 'Part VII', title: 'The Scouring', sub: 'What comes after: the hunt for the traitors. A new series, still running.' }
];

export const BOOKS = [
  // ---- Part I
  { id: 'horus-rising', p: 'p1', no: 'I', t: 'Horus Rising', a: 'Dan Abnett', k: 'Novel', r: 10, v: 'essential', b: 'Horus at the height of the Great Crusade, seen through Garviel Loken. The best opening in the series.' },
  { id: 'false-gods', p: 'p1', no: 'II', t: 'False Gods', a: 'Graham McNeill', k: 'Novel', r: 8, v: 'essential', b: 'Davin, the wound and the bargain. The moment Horus turns.' },
  { id: 'galaxy-in-flames', p: 'p1', no: 'III', t: 'Galaxy in Flames', a: 'Ben Counter', k: 'Novel', r: 7, v: 'essential', b: 'Isstvaan III, the virus bombing and the purge of the loyalists. Plainer prose, unmissable plot.' },
  { id: 'eisenstein', p: 'p1', no: 'IV', t: 'The Flight of the Eisenstein', a: 'James Swallow', k: 'Novel', r: 8, v: 'essential', b: 'Nathaniel Garro runs the warning to Terra. Pacy, and it launches a character who carries the saga.' },
  { id: 'fulgrim', p: 'p1', no: 'V', t: 'Fulgrim', a: 'Graham McNeill', k: 'Novel', r: 7, v: 'essential', b: 'Fulgrim’s fall and the Dropsite Massacre on Isstvaan V. Slow middle, crucial ending.', rg: { l: 'minor', n: 'Corax in the first wave' } },
  { id: 'dropsite', p: 'p1', no: '+', t: 'Dropsite Massacre', a: 'John French', k: 'Novel (2025)', r: null, v: 'optional', b: 'A 2025 retelling of Isstvaan V through Maloghurst, Khârn, Castrmen Orth of the Iron Hands and Kaedes Nex, the Raven Guard’s Blood Crow. Read any time after Fulgrim.', rg: { l: 'major', n: 'Kaedes Nex' } },

  // ---- Part II
  { id: 'descent', p: 'p2', no: 'VI', t: 'Descent of Angels', a: 'Mitchel Scanlon', k: 'Novel', r: 5, v: 'skip', b: 'Caliban before the Heresy. Slow and barely touches the main story. Dark Angels fans only.' },
  { id: 'legion', p: 'p2', no: 'VII', t: 'Legion', a: 'Dan Abnett', k: 'Novel', r: 9, v: 'essential', b: 'The Alpha Legion and the Cabal. The final reveal reframes the whole war.' },
  { id: 'abyss', p: 'p2', no: 'VIII', t: 'Battle for the Abyss', a: 'Ben Counter', k: 'Novel', r: 2, v: 'skip', b: 'Widely rated the weakest in the series. Nothing in it is needed later.' },
  { id: 'mechanicum', p: 'p2', no: 'IX', t: 'Mechanicum', a: 'Graham McNeill', k: 'Novel', r: 8, v: 'recommended', b: 'The civil war on Mars. Titans, the Dark Mechanicum and Mars all matter later.' },
  { id: 'tales', p: 'p2', no: 'X', t: 'Tales of Heresy', a: 'Anthology', k: 'Anthology', r: 7, v: 'recommended', b: 'Best: Blood Games (the Custodes), The Last Church (the Emperor) and After Desh’ea (Khârn meets Angron).' },
  { id: 'fallen-angels', p: 'p2', no: 'XI', t: 'Fallen Angels', a: 'Mike Lee', k: 'Novel', r: 5, v: 'optional', b: 'Better than Descent of Angels. Read it if you want the Dark Angels thread that ends in Angels of Caliban.' },
  { id: 'thousand-sons', p: 'p2', no: 'XII', t: 'A Thousand Sons', a: 'Graham McNeill', k: 'Novel', r: 9, v: 'essential', b: 'Magnus, his warning and the road to Prospero. Read Prospero Burns straight after.' },
  { id: 'prospero-burns', p: 'p2', no: 'XV', t: 'Prospero Burns', a: 'Dan Abnett', k: 'Novel', r: 8, v: 'essential', b: 'The burning of Prospero from the Space Wolves’ side. Strange, layered and divisive.' },
  { id: 'nemesis', p: 'p2', no: 'XIII', t: 'Nemesis', a: 'James Swallow', k: 'Novel', r: 6, v: 'optional', b: 'An Assassinorum strike team sent after Horus. A fun thriller with little consequence.' },
  { id: 'first-heretic', p: 'p2', no: 'XIV', t: 'The First Heretic', a: 'Aaron Dembski-Bowden', k: 'Novel', r: 10, v: 'essential', b: 'Lorgar, Argel Tal and the real roots of the Heresy. One of the best in the saga.', rg: { l: 'minor', n: 'Corax duels Lorgar' } },
  { id: 'aurelian', p: 'p2', no: '+', t: 'Aurelian', a: 'Aaron Dembski-Bowden', k: 'Novella', r: 8, v: 'recommended', b: 'Lorgar alone in the Eye of Terror. Bridges The First Heretic and Betrayer. Also inside Eye of Terra.' },
  { id: 'age-of-darkness', p: 'p2', no: 'XVI', t: 'Age of Darkness', a: 'Anthology', k: 'Anthology', r: 7, v: 'recommended', b: 'Best: Savage Weapons (ADB), Rebirth (Wraight) and The Face of Treachery, the Raven Guard escape from Isstvaan.', rg: { l: 'major', n: 'The Face of Treachery' } },
  { id: 'outcast-dead', p: 'p2', no: 'XVII', t: 'The Outcast Dead', a: 'Graham McNeill', k: 'Novel', r: 5, v: 'optional', b: 'Terra when the news of Isstvaan lands. Atmospheric but meandering.' },
  { id: 'deliverance-lost', p: 'p2', no: 'XVIII', t: 'Deliverance Lost', a: 'Gav Thorpe', k: 'Novel', r: 6, v: 'recommended', b: 'Corax rebuilds his Legion with the Emperor’s gene-secrets while the Alpha Legion infiltrate. The core Raven Guard novel.', rg: { l: 'lead', n: 'Corax leads' } },

  // ---- Part III
  { id: 'know-no-fear', p: 'p3', no: 'XIX', t: 'Know No Fear', a: 'Dan Abnett', k: 'Novel', r: 10, v: 'essential', b: 'The betrayal at Calth, told almost in real time. Abnett at his sharpest.' },
  { id: 'primarchs', p: 'p3', no: 'XX', t: 'The Primarchs', a: 'Anthology', k: '4 novellas', r: 7, v: 'optional', b: 'Fulgrim (The Reflection Crack’d), Ferrus (Feat of Iron), the Lion (The Lion) and Alpharius (The Serpent Beneath). The last two feed later arcs.' },
  { id: 'fear-to-tread', p: 'p3', no: 'XXI', t: 'Fear to Tread', a: 'James Swallow', k: 'Novel', r: 7, v: 'recommended', b: 'Sanguinius and the Blood Angels at Signus. Referenced again and again later.' },
  { id: 'shadows', p: 'p3', no: 'XXII', t: 'Shadows of Treachery', a: 'Anthology', k: 'Anthology', r: 8, v: 'recommended', b: 'Prince of Crows (ADB), The Crimson Fist (French), The Lightning Tower (Abnett) and Raven’s Flight, Corax’s escape from Isstvaan V.', rg: { l: 'lead', n: 'Raven’s Flight' } },
  { id: 'angel-ext', p: 'p3', no: 'XXIII', t: 'Angel Exterminatus', a: 'Graham McNeill', k: 'Novel', r: 7, v: 'recommended', b: 'Fulgrim and Perturabo’s expedition into the Eye. The best Perturabo in the main series.', rg: { l: 'major', n: 'Sharrowkyn' } },
  { id: 'butchers-nails', p: 'p3', no: '+', t: 'Butcher’s Nails', a: 'Aaron Dembski-Bowden', k: 'Audio drama', r: 8, v: 'recommended', b: 'An hour-long drama with Lorgar and Angron after Isstvaan. Listen right before Betrayer. Also inside Legacies of Betrayal.' },
  { id: 'betrayer', p: 'p3', no: 'XXIV', t: 'Betrayer', a: 'Aaron Dembski-Bowden', k: 'Novel', r: 10, v: 'essential', b: 'Angron, Lorgar and the World Eaters burning Ultramar. Top three in the saga.' },
  { id: 'mark-of-calth', p: 'p3', no: 'XXV', t: 'Mark of Calth', a: 'Anthology', k: 'Anthology', r: 6, v: 'optional', b: 'The aftermath of Calth. Uneven; The Underworld War (ADB) is the pick.' },
  { id: 'honoured', p: 'p3', no: '+', t: 'The Honoured & The Unburdened', a: 'Rob Sanders / David Annandale', k: 'Novella pair', r: 6, v: 'optional', b: 'The underground war on Calth, one novella per side. Not collected in any numbered book.' },

  // ---- Part IV
  { id: 'vulkan-lives', p: 'p4', no: 'XXVI', t: 'Vulkan Lives', a: 'Nick Kyme', k: 'Novel', r: 5, v: 'optional', b: 'Curze holds Vulkan captive. Grim and repetitive; only needed for Vulkan’s arc.', rg: { l: 'minor', n: 'A false Corax' } },
  { id: 'unremembered', p: 'p4', no: 'XXVII', t: 'The Unremembered Empire', a: 'Dan Abnett', k: 'Novel', r: 8, v: 'essential', b: 'Guilliman’s Imperium Secundus, with Sanguinius, the Lion and Curze on Macragge.', rg: { l: 'minor', n: 'Verano Ebb’s squad' } },
  { id: 'brotherhood-storm', p: 'p4', no: '+', t: 'Brotherhood of the Storm', a: 'Chris Wraight', k: 'Novella', r: 8, v: 'recommended', b: 'The White Scars at Chondax. The direct prologue to Scars. Also inside Legacies of Betrayal.' },
  { id: 'scars', p: 'p4', no: 'XXVIII', t: 'Scars', a: 'Chris Wraight', k: 'Novel', r: 9, v: 'essential', b: 'Jaghatai Khan decides which side he is on. Sets up The Path of Heaven and Warhawk.' },
  { id: 'vengeful', p: 'p4', no: 'XXIX', t: 'Vengeful Spirit', a: 'Graham McNeill', k: 'Novel', r: 7, v: 'recommended', b: 'Horus at Molech. A slow start, but what Horus gains there drives the Siege.' },
  { id: 'pythos', p: 'p4', no: 'XXX', t: 'The Damnation of Pythos', a: 'David Annandale', k: 'Novel', r: 4, v: 'skip', b: 'Horror on a death world. Widely rated among the weakest.' },
  { id: 'legacies', p: 'p4', no: 'XXXI', t: 'Legacies of Betrayal', a: 'Anthology', k: 'Anthology', r: 7, v: 'optional', b: 'Shorts and audio scripts. Contains Brotherhood of the Storm, Butcher’s Nails and Heart of the Conqueror, plus two Raven Guard pieces.', rg: { l: 'major', n: 'The Divine Word, Kryptos' } },
  { id: 'deathfire', p: 'p4', no: 'XXXII', t: 'Deathfire', a: 'Nick Kyme', k: 'Novel', r: 6, v: 'optional', b: 'The Salamanders carry Vulkan’s body toward Nocturne. Vulkan arc only.' },
  { id: 'war-without-end', p: 'p4', no: 'XXXIII', t: 'War Without End', a: 'Anthology', k: 'Anthology', r: 6, v: 'optional', b: 'Twenty-one short pieces. Dip in; Lord of the Red Sands (ADB) is a highlight.' },
  { id: 'pharos', p: 'p4', no: 'XXXIV', t: 'Pharos', a: 'Guy Haley', k: 'Novel', r: 8, v: 'recommended', b: 'The Night Lords attack Sotha and the alien beacon that lights Imperium Secundus. Dantioch is a highlight.' },
  { id: 'eye-of-terra', p: 'p4', no: 'XXXV', t: 'Eye of Terra', a: 'Anthology', k: 'Anthology', r: 7, v: 'optional', b: 'Contains the Aurelian novella plus fifteen shorts. Skip it if you’ve heard Aurelian.' },
  { id: 'path-of-heaven', p: 'p4', no: 'XXXVI', t: 'The Path of Heaven', a: 'Chris Wraight', k: 'Novel', r: 9, v: 'essential', b: 'The White Scars fight their way toward Terra. Required before Warhawk.' },
  { id: 'silent-war', p: 'p4', no: 'XXXVII', t: 'The Silent War', a: 'Anthology', k: 'Anthology', r: 7, v: 'optional', b: 'Sisters of Silence, Malcador’s Knights-Errant and the novella The Purge.' },
  { id: 'angels-caliban', p: 'p4', no: 'XXXVIII', t: 'Angels of Caliban', a: 'Gav Thorpe', k: 'Novel', r: 7, v: 'recommended', b: 'Luther’s revolt on Caliban and the Lion’s war with Curze. Ends the Dark Angels’ Heresy arc.' },
  { id: 'praetorian', p: 'p4', no: 'XXXIX', t: 'Praetorian of Dorn', a: 'John French', k: 'Novel', r: 9, v: 'essential', b: 'The Alpha Legion strike at Terra and Dorn hunts them. A big reveal at the end.' },

  // ---- Part V
  { id: 'corax', p: 'p5', no: 'XL', t: 'Corax', a: 'Gav Thorpe', k: 'Collection', r: 7, v: 'recommended', b: 'Corax’s guerrilla war in three novellas (Soulforge, Ravenlord and Weregeld) and three short stories. Essential if you follow the Raven Guard.', rg: { l: 'lead', n: 'Corax leads' } },
  { id: 'master', p: 'p5', no: 'XLI', t: 'The Master of Mankind', a: 'Aaron Dembski-Bowden', k: 'Novel', r: 9, v: 'essential', b: 'The Emperor’s war in the Webway beneath the Palace. Changes how you read the Siege.' },
  { id: 'garro', p: 'p5', no: 'XLII', t: 'Garro', a: 'James Swallow', k: 'Collection', r: 7, v: 'recommended', b: 'Garro’s missions for Malcador, expanded from the audio dramas.' },
  { id: 'shattered', p: 'p5', no: 'XLIII', t: 'Shattered Legions', a: 'Anthology', k: 'Anthology', r: 7, v: 'optional', b: 'Iron Hands, Salamanders and Raven Guard survivors fighting on. The Seventh Serpent (McNeill) is the standout.', rg: { l: 'major', n: 'The Seventh Serpent' } },
  { id: 'crimson-king', p: 'p5', no: 'XLIV', t: 'The Crimson King', a: 'Graham McNeill', k: 'Novel', r: 7, v: 'optional', b: 'Magnus, shattered after Prospero, pulls himself back together. Sets up his part in the Siege.' },
  { id: 'tallarn', p: 'p5', no: 'XLV', t: 'Tallarn', a: 'John French', k: '4 novellas', r: 7, v: 'optional', b: 'The largest tank war in Imperial history, in four parts.' },
  { id: 'ruinstorm', p: 'p5', no: 'XLVI', t: 'Ruinstorm', a: 'David Annandale', k: 'Novel', r: 6, v: 'recommended', b: 'How Sanguinius gets to Terra and Guilliman doesn’t. Plot-important, prose so-so.', rg: { l: 'minor', n: 'one legionary' } },
  { id: 'old-earth', p: 'p5', no: 'XLVII', t: 'Old Earth', a: 'Nick Kyme', k: 'Novel', r: 6, v: 'optional', b: 'Vulkan’s road back to Terra while the Shattered Legions alliance frays.', rg: { l: 'major', n: 'Dalcoth & Norn' } },
  { id: 'burden', p: 'p5', no: 'XLVIII', t: 'The Burden of Loyalty', a: 'Anthology', k: 'Anthology', r: 7, v: 'optional', b: 'Perpetual (Abnett) is the standout. Also contains The Wolf King and Cybernetica.' },
  { id: 'wolfsbane', p: 'p5', no: 'XLIX', t: 'Wolfsbane', a: 'Guy Haley', k: 'Novel', r: 7, v: 'recommended', b: 'Russ hunts Horus. Explains the state Horus is in for Slaves to Darkness.' },
  { id: 'born-of-flame', p: 'p5', no: 'L', t: 'Born of Flame', a: 'Nick Kyme', k: 'Collection', r: 5, v: 'optional', b: 'Salamanders collection: Promethean Sun, Scorched Earth and Sons of the Forge.' },
  { id: 'slaves', p: 'p5', no: 'LI', t: 'Slaves to Darkness', a: 'John French', k: 'Novel', r: 9, v: 'essential', b: 'Horus gathers the traitor Primarchs for Terra. The last essential before the Siege.' },
  { id: 'heralds', p: 'p5', no: 'LII', t: 'Heralds of the Siege', a: 'Anthology', k: 'Anthology', r: 7, v: 'optional', b: 'The run-up to Terra. Includes The Board is Set and Thorpe’s two Raven Guard epilogues.', rg: { l: 'major', n: 'The Grey Raven, Valerius' } },
  { id: 'titandeath', p: 'p5', no: 'LIII', t: 'Titandeath', a: 'Guy Haley', k: 'Novel', r: 6, v: 'optional', b: 'The Titan war at Beta-Garmon. A big concept, unevenly delivered.' },
  { id: 'buried-dagger', p: 'p5', no: 'LIV', t: 'The Buried Dagger', a: 'James Swallow', k: 'Novel', r: 8, v: 'essential', b: 'Mortarion’s damnation and the origins of the Grey Knights. Sets up the Death Guard’s Siege. Finish it before The Solar War.' },

  // ---- Part VI
  { id: 'solar-war', p: 'p6', no: 'I', sot: 1, t: 'The Solar War', a: 'John French', k: 'Novel', r: 8, v: 'essential', b: 'Horus’s fleets break into the Sol System. Void war, and faces back from Horus Rising.' },
  { id: 'selenar', p: 'p6', no: '+', t: 'Sons of the Selenar', a: 'Graham McNeill', k: 'Novella', r: 7, v: 'optional', b: 'A Shattered Legions raid on Luna during the Solar War. Read straight after The Solar War.', rg: { l: 'major', n: 'Sharrowkyn' } },
  { id: 'lost-damned', p: 'p6', no: 'II', sot: 1, t: 'The Lost and the Damned', a: 'Guy Haley', k: 'Novel', r: 8, v: 'essential', b: 'The landings on Terra. Huge set pieces, plus the human cost on the ground.' },
  { id: 'first-wall', p: 'p6', no: 'III', sot: 1, t: 'The First Wall', a: 'Gav Thorpe', k: 'Novel', r: 7, v: 'essential', b: 'The battle for the Lion’s Gate space port. Slower, but it sets the board.' },
  { id: 'saturnine', p: 'p6', no: 'IV', sot: 1, t: 'Saturnine', a: 'Dan Abnett', k: 'Novel', r: 10, v: 'essential', b: 'Dorn’s gambit at the Saturnine Wall. A contender for the best book in the saga.' },
  { id: 'fury-magnus', p: 'p6', no: '+', t: 'Fury of Magnus', a: 'Graham McNeill', k: 'Novella', r: 7, v: 'recommended', b: 'Magnus strikes at the Palace. Set directly after Saturnine.' },
  { id: 'mortis', p: 'p6', no: 'V', sot: 1, t: 'Mortis', a: 'John French', k: 'Novel', r: 8, v: 'essential', b: 'The Siege at its bleakest: Mortarion’s plague, the Titan war and the Palace burning.' },
  { id: 'knight-grey', p: 'p6', no: '+', t: 'Garro: Knight of Grey', a: 'James Swallow', k: 'Novella', r: 7, v: 'recommended', b: 'Garro’s last mission, set between Mortis and Warhawk.' },
  { id: 'warhawk', p: 'p6', no: 'VI', sot: 1, t: 'Warhawk', a: 'Chris Wraight', k: 'Novel', r: 9, v: 'essential', b: 'Jaghatai Khan holds the Lion’s Gate. The White Scars’ ending, and a great one.' },
  { id: 'echoes', p: 'p6', no: 'VII', sot: 1, t: 'Echoes of Eternity', a: 'Aaron Dembski-Bowden', k: 'Novel', r: 10, v: 'essential', b: 'Sanguinius makes his stand against Angron. Many readers’ favourite of the Siege.', rg: { l: 'minor', n: 'Corax mentioned' } },
  { id: 'teatd1', p: 'p6', no: 'VIII.1', sot: 1, t: 'The End and the Death: Volume I', a: 'Dan Abnett', k: 'Novel', r: 8, v: 'essential', b: 'The last defence of the Sanctum begins. Abnett goes big and strange.' },
  { id: 'teatd2', p: 'p6', no: 'VIII.2', sot: 1, t: 'The End and the Death: Volume II', a: 'Dan Abnett', k: 'Novel', r: 8, v: 'essential', b: 'The road to the Vengeful Spirit. A slower middle, with huge reveals.', rg: { l: 'minor', n: 'Aerim Lur' } },
  { id: 'teatd3', p: 'p6', no: 'VIII.3', sot: 1, t: 'The End and the Death: Volume III', a: 'Dan Abnett', k: 'Novel', r: 9, v: 'essential', b: 'The Emperor and Horus. The ending the saga was built for.' },
  { id: 'era-of-ruin', p: 'p6', no: '+', t: 'Era of Ruin', a: 'Anthology', k: 'Anthology (2025)', r: null, v: 'recommended', b: 'Eight stories by the Siege authors, set during the last days and the aftermath. Read it straight after Volume III.' },

  // ---- Part VII
  { id: 'ashes-imperium', p: 'p7', no: 'I', sc: 1, t: 'Ashes of the Imperium', a: 'Chris Wraight', k: 'Novel (2025)', r: null, v: 'optional', b: 'The first days after the Siege. Dorn, Guilliman and Vulkan argue over what’s left while the traitors run.' },
  { id: 'wrath-of-terra', p: 'p7', no: 'II', sc: 1, t: 'Wrath of Terra', a: 'John French', k: 'Novel (2026)', r: null, v: 'optional', b: 'The reconquest of Mars, seen partly through Apollyon of the Blood Angels.' }
];

/* Raven Guard path. ref = a book in the guide; own items have their own tick.
   in = the guide book that contains it (finishing that book counts). */
export const RG_ACTS = [
  { num: 'Before', title: 'The Great Crusade', sub: 'Optional background. Not part of the Heresy itself.', items: [
    { id: 'lord-of-shadows', t: 'Corax: Lord of Shadows', a: 'Guy Haley', k: 'Primarchs series novel', role: 'lead',
      where: 'Standalone (The Primarchs series, book 10)', when: 'Any time. Best before Deliverance Lost.',
      x: 'Corax’s Great Crusade war against the Carinae void-cities. Character background for everything after.' },
    { id: 'night-haunter', t: 'Konrad Curze: The Night Haunter', a: 'Guy Haley', k: 'Primarchs series novel', role: 'minor',
      where: 'Standalone (The Primarchs series)', when: 'Any time. Optional.',
      x: 'Corax confronts Curze during the same campaign (chapters 5–6). Seeds their rivalry at Isstvaan.' }
  ] },
  { num: 'Act I', title: 'Isstvaan V', sub: 'The Dropsite Massacre and the escape.', items: [
    { ref: 'fulgrim', role: 'minor', when: 'Before Raven’s Flight.', x: 'Corax lands in the first wave. Told in passing.' },
    { ref: 'first-heretic', role: 'minor', when: 'Before Raven’s Flight.', x: 'Chapter 27: Corax nearly kills Lorgar until Curze intervenes.' },
    { ref: 'dropsite', role: 'major', when: 'Before Raven’s Flight, if you want the full battle first.', x: 'One of its leads is Kaedes Nex, the Raven Guard’s feared huntsman, known as the Blood Crow.' },
    { id: 'ravens-flight', t: 'Raven’s Flight', a: 'Gav Thorpe', k: 'Audio drama', role: 'lead', in: 'shadows',
      where: 'Shadows of Treachery (XXII), or the standalone 1-hour audio drama', when: 'Start here. Chronologically first, even though it sits in XXII.',
      x: 'Ninety-eight days of guerrilla war on Isstvaan V, ending in rescue.' },
    { id: 'face-of-treachery', t: 'The Face of Treachery', a: 'Gav Thorpe', k: 'Short story', role: 'major', in: 'age-of-darkness',
      where: 'Age of Darkness (XVI)', when: 'Straight after Raven’s Flight.',
      x: 'Branne’s rescue fleet runs the traitor blockade. An Alpha Legion agent tips the battle.' }
  ] },
  { num: 'Act II', title: 'Deliverance', sub: 'Rebuilding the Legion, and the price of it.', items: [
    { ref: 'deliverance-lost', role: 'lead', when: 'After The Face of Treachery.', x: 'Corax takes the Emperor’s gene-secrets home to make new legionaries. The Alpha Legion poison the work and the Raptors are born.' },
    { id: 'divine-word', t: 'The Divine Word', a: 'Gav Thorpe', k: 'Short story', role: 'major', in: 'legacies',
      where: 'Legacies of Betrayal (XXXI), or the standalone 43-minute audio', when: 'After Deliverance Lost (Thorpe’s own order).',
      x: 'Marcus Valerius, an Imperial Army officer fighting beside the Raven Guard, starts to doubt his scorn for the Emperor’s cult.' }
  ] },
  { num: 'Act III', title: 'The Shadow War', sub: 'All six pieces are in the Corax collection (XL), in this order.', items: [
    { id: 'soulforge', t: 'Soulforge', a: 'Gav Thorpe', k: 'Novella', role: 'lead', in: 'corax',
      where: 'Corax (XL)', when: 'After The Divine Word. The collection can follow Deliverance Lost directly.',
      x: 'Corax infiltrates the forge world Constanix II and learns more about his own nature.' },
    { id: 'shadowmasters', t: 'The Shadowmasters', a: 'Gav Thorpe', k: 'Short story', role: 'major', in: 'corax',
      where: 'Corax (XL)', when: 'Alongside Soulforge.',
      x: 'A Mor Deythan squad’s covert strike on Atlas, the same battle seen from the shadows.' },
    { id: 'ravenlord', t: 'Ravenlord', a: 'Gav Thorpe', k: 'Novella', role: 'lead', in: 'corax',
      where: 'Corax (XL)', when: 'After Soulforge.',
      x: 'Corax gathers loyalist strays, liberates the prison world Carandiru and purges a Fabius Bile laboratory.' },
    { id: 'value-of-fear', t: 'The Value of Fear', a: 'Gav Thorpe', k: 'Short story', role: 'major', in: 'corax',
      where: 'Corax (XL)', when: 'Alongside Ravenlord.',
      x: 'Raven Guard and a loyalist Night Lord put down an Alpha Legion rising on Carandiru.' },
    { id: 'raptor', t: 'Raptor', a: 'Gav Thorpe', k: 'Audio drama', role: 'lead', in: 'corax',
      where: 'Corax (XL)', when: 'After Ravenlord.',
      x: 'Navar Hef and the mutated Raptors meet a Space Wolves pack sent to judge Corax’s loyalty.' },
    { id: 'weregeld', t: 'Weregeld', a: 'Gav Thorpe', k: 'Novella', role: 'lead', in: 'corax',
      where: 'Corax (XL)', when: 'Last. Set later in the war than the rest of the collection.',
      x: 'The Battle of Yarant beside the Space Wolves. Corax chooses to keep fighting from the shadows. His last on-page scenes in the Heresy.' }
  ] },
  { num: 'Coda', title: 'Before Terra', sub: 'Thorpe’s two epilogues. Corax sends others; he does not go himself.', items: [
    { id: 'grey-raven', t: 'The Grey Raven', a: 'Gav Thorpe', k: 'Short story', role: 'major', in: 'heralds',
      where: 'Heralds of the Siege (LII)', when: 'After Weregeld.',
      x: 'On Corax’s order, Librarian Balsar Kurthuri goes to Terra to face judgement.' },
    { id: 'valerius', t: 'Valerius', a: 'Gav Thorpe', k: 'Audio drama', role: 'major', in: 'heralds',
      where: 'Heralds of the Siege (LII)', when: 'After The Grey Raven, around Titandeath.',
      x: 'Corax sends Marcus Valerius to Beta-Garmon, the war Titandeath covers.' }
  ] },
  { num: 'Thread', title: 'Nykona Sharrowkyn', sub: 'The Raven Guard who fights on with the Shattered Legions.', items: [
    { ref: 'angel-ext', role: 'major', when: 'Where the thread starts.', x: 'Sharrowkyn joins the Iron Hands’ pursuit of Fulgrim and duels Lucius.' },
    { id: 'kryptos', t: 'Kryptos', a: 'Graham McNeill', k: 'Short story', role: 'major', in: 'legacies',
      where: 'Legacies of Betrayal (XXXI)', when: 'After Angel Exterminatus.',
      x: 'A short Sisypheum story that continues Sharrowkyn’s thread.' },
    { id: 'seventh-serpent', t: 'The Seventh Serpent', a: 'Graham McNeill', k: 'Novella', role: 'major', in: 'shattered',
      where: 'Shattered Legions (XLIII), or Audible’s Novella Collection 5', when: 'After Kryptos.',
      x: 'Meduson’s Shattered Legions raid an Alpha Legion outpost, with Sharrowkyn aboard the Sisypheum.' },
    { ref: 'selenar', role: 'major', when: 'After The Solar War.', x: 'The Sisypheum’s crew raid Luna for a gene archive. Sharrowkyn’s last mission.' }
  ] },
  { num: 'Cameos', title: 'Brief appearances', sub: 'Raven Guard turn up here, but you don’t need these for their story.', items: [
    { ref: 'unremembered', role: 'minor', x: 'Captain Verano Ebb’s squad reaches Macragge. Corax is not there.' },
    { ref: 'vulkan-lives', role: 'minor', x: 'A Corax rescue that turns out to be one of Curze’s illusions.' },
    { ref: 'old-earth', role: 'major', x: 'Captain Dalcoth and Apothecary Norn, as the Shattered Legions alliance cracks.' },
    { ref: 'ruinstorm', role: 'minor', x: 'One Raven Guard legionary with Sanguinius’ fleet.' },
    { ref: 'echoes', role: 'minor', x: 'Word reaches Terra that Corax is following Guilliman’s relief fleet. He never arrives in the books.' },
    { ref: 'teatd2', role: 'minor', x: 'Aerim Lur, a Raven Guard officer among the Palace’s last defenders.' }
  ] },
  { num: 'After', title: 'Nevermore', sub: 'Beyond the Heresy.', items: [
    { id: 'shadow-of-past', t: 'Shadow of the Past', a: 'Gav Thorpe', k: 'Short story', role: 'lead',
      where: 'Sons of the Emperor (Primarchs anthology)', when: 'After the Siege.',
      x: 'A warp-changed Corax in the Eye of Terror, hunting Lorgar. His departure itself (“Nevermore”) is tabletop lore, not shown in a novel.' }
  ] }
];

export const CORE_RG = ['ravens-flight', 'face-of-treachery', 'deliverance-lost', 'divine-word', 'soulforge', 'shadowmasters', 'ravenlord', 'value-of-fear', 'raptor', 'weregeld', 'grey-raven', 'valerius'];

export const ORDER = ['horus-rising','false-gods','galaxy-in-flames','eisenstein','fulgrim','dropsite','descent','legion','abyss','mechanicum','tales','fallen-angels','thousand-sons','prospero-burns','nemesis','first-heretic','aurelian','age-of-darkness','outcast-dead','deliverance-lost','know-no-fear','primarchs','fear-to-tread','shadows','angel-ext','butchers-nails','betrayer','mark-of-calth','honoured','vulkan-lives','unremembered','brotherhood-storm','scars','vengeful','pythos','legacies','deathfire','war-without-end','pharos','eye-of-terra','path-of-heaven','silent-war','angels-caliban','praetorian','corax','master','garro','shattered','crimson-king','tallarn','ruinstorm','old-earth','burden','wolfsbane','born-of-flame','slaves','heralds','titandeath','buried-dagger','solar-war','selenar','lost-damned','first-wall','saturnine','fury-magnus','mortis','knight-grey','warhawk','echoes','teatd1','teatd2','teatd3','era-of-ruin','lord-of-shadows','night-haunter','ravens-flight','face-of-treachery','divine-word','soulforge','shadowmasters','ravenlord','value-of-fear','raptor','weregeld','grey-raven','valerius','kryptos','seventh-serpent','shadow-of-past','ashes-imperium','wrath-of-terra'];
