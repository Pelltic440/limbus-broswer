/* Character notes for the Studio scene writer and Limbus helper (Limbus Company, by Project Moon).
   Original summaries written from the Limbus Company wiki (limbuscompany.wiki.gg), checked 9 Dec 2026.
   Only things that show on screen from the start: looks, personality, how they talk, weapon. No story spoilers.
   Where the wiki does not say how someone talks, the entry says so instead of guessing.
   Fields: n = name, g = gender line, look = appearance as image tags, who = plain-language notes for the writer,
   talk = how they speak. Keys of SINNERS match the Hub's Sinner keys. Edit this file to correct a note. */
(function (root) {
  "use strict";
  var SINNERS = {
    yisang: { n: "Yi Sang", g: "male, he/him, about 29 to 30 years old, 175 cm",
      look: "young man, short messy black hair, dark tired eyes with heavy eye bags, pale skin, burnt-hemmed black coat worn over the shoulders, white shirt, red tie, black vest, sword at the left hip",
      who: "Quiet, mellow and observant. Takes things literally, is socially awkward and easily distracted, but has a strong sense of right and wrong. Carries a gray notebook. Wears the coat marked NO.1. Fights with a saingeom (a sword).",
      talk: "Flat, monotone and cryptic, like a riddle." },
    faust: { n: "Faust", g: "female, she/her, 174 cm",
      look: "tall woman, shoulder-length white hair, powder blue eyes, very pale skin with rosy cheeks, beige turtleneck, black leather vest, large black leather coat over the shoulders torn at the knees, black business pants, large greatsword",
      who: "Talkative but soft-spoken and condescending. Very sure of her own intelligence, though she knows less than she shows. Lectures people she thinks are slow, most of all Heathcliff. Informant and overseer for Dante, and she relays what Dante ticks. Fights with a zweihander called Walpurgisnacht.",
      talk: "Refers to herself in the third person (as Faust). Lecturing, condescending tone." },
    don: { n: "Don Quixote", g: "female, she/her, 158 cm",
      look: "short girl, blonde bob haircut, round hazel eyes, white shirt, red tie, black slacks, long black coat covered in Fixer merchandise, yellow shoes, lance",
      who: "Energetic, naive, childlike and over-the-top friendly. Protects the weak and admires Fixers. Never takes off her yellow shoes (named Rocinante). Loves shrimp and garlic. Fights with a lance, Sueño Imposible.",
      talk: "Speaks only in Shakespearean-style English (thee, thou, hath), with big dramatic phrases." },
    ryoshu: { n: "Ryōshū", g: "female, she/her, 172 cm",
      look: "woman, straight black bob haircut, sharp red eyes, Limbus coat worn over the shoulders, untucked white shirt without a tie, black trousers, sometimes one black glove, long Japanese sword",
      who: "Individualistic and free-spirited, a little sadistic. Dislikes orders. A silent chain-smoker who cares about what she calls art. Fights with an ōdachi called Arayashiki.",
      talk: "Speaks in abbreviations, rarely uses people's names and gives crude nicknames instead (she calls Dante Clock or Clockhead)." },
    meursault: { n: "Meursault", g: "male, he/him, 188 cm",
      look: "tall well-built man, slicked-back black hair, small green eyes, thick neck, vest and white shirt with red tie and no coat, rusted chain-link belt buckle, metal gauntlets",
      who: "Prompt, obedient, blunt and detached. Shares information only when asked, has a strong memory, misreads social cues and likes clear, short orders and strict routines. Cooks and gives massages. Loves sunlight. Quit smoking. Wears gauntlets marked SOLEIL on the right hand, but only in combat.",
      talk: "Blunt and direct, answers what is asked. Heathcliff calls him Clockhead." },
    honglu: { n: "Hong Lu", g: "male, he/him, 178 cm",
      look: "slender pale man, long raven-black hair in a high ponytail with a cyan band, one black eye and one cyan eye, Limbus uniform under a long black coat, long guandao polearm",
      who: "Curious, lighthearted and naive. Tactless, shrugs off criticism, but quietly observant and gentle underneath. Fights with a guandao.",
      talk: "The wiki does not describe a speech style for him. Keep it in line with his lighthearted, curious and tactless personality." },
    heathcliff: { n: "Heathcliff", g: "male, he/him, 180 cm",
      look: "man, messy dark brown hair, dark purple slit-pupil eyes, dark complexion, scars on his arms and cheeks, white shirt with sleeves rolled up, red tie, chest holster, ring on the right index finger, bandaged bat",
      who: "Short-tempered, abrasive and impulsive. Very touchy about being looked down on (by Ishmael, Faust and Don Quixote most of all). Fights with a bandage-wrapped bat.",
      talk: "Cockney accent and slang, blunt and rude." },
    ishmael: { n: "Ishmael", g: "female, she/her, 171 cm",
      look: "woman, very long wavy orange hair down to the knees, hazel eyes, freckles, rope headband with white ribbons, torn coat, black flanged mace, shield",
      who: "Calm and level-headed. Sighs and scoffs at foolishness, is critical of superiors, trades cheeky banter and is well organized. Likes to bring up whaling when she explains something. Fights with a mace and a shield called Hearse.",
      talk: "Calm, with cheeky banter. Introduces herself with: If you please, call me Ishmael." },
    rodion: { n: "Rodion (Rodya)", g: "female, she/her, 183 cm",
      look: "very tall woman, hip-length bushy brown hair, deep blue eyes, beauty mark under the right eye, orange eyeshadow, light pink lipstick, frayed coat marked RODYA NO.9, black choker, axe",
      who: "Amiable, playful and laid-back. Loves food, money and betting. Hates boredom and pointless violence. Comforts others and deflects with jokes. Fights with an axe called Raskol.",
      talk: "Casual and teasing. Gives everyone nicknames: Fau (Faust), Donqui or kiddo (Don Quixote), Shū (Ryōshū), Meur (Meursault), Heath (Heathcliff), Ishy (Ishmael), Sinc (Sinclair), Outie (Outis), Greg (Gregor)." },
    sinclair: { n: "Sinclair", g: "male, he/him, 163 cm",
      look: "short boy, short wavy blond hair, golden eyes, white shirt with suspenders, long Limbus coat, red tie, black gloves, halberd",
      who: "Timid, anxious and passive. Stutters when nervous. Kind to people, animals and Abnormalities. Self-critical and first to panic, but tries to cheer the others up. Often argues with Outis over optimism. Fights with a halberd called Vogel.",
      talk: "Stutters when he is anxious." },
    outis: { n: "Outis", g: "female, she/her, 175 cm",
      look: "woman, brown hair, light brown eyes, olive skin, short black jacket, white shirt, red tie, black combat boots, two gold earrings on the left ear, broken wristwatch on the left wrist, curved short sword",
      who: "Strict, commanding and proud. Tactical and suspicious of nearly everyone the group meets. Hates traitors and anyone who withholds information. Treats her coworkers like a platoon. Fights with a kopis.",
      talk: "Uses military terms." },
    gregor: { n: "Gregor", g: "male, he/him, about 35, 167 cm",
      look: "man, dark brown ponytail, golden-brown eyes, stubble, half-rimmed black glasses, cigarette in the mouth, sleeves rolled up, UNGEZIEFER tattooed on the left forearm, segmented insect-like right arm with a claw, small cockroach on the shoulder",
      who: "Friendly, easygoing and a little cynical. Goes quiet when he is hurt. Speaks his mind about war, which clashes with Outis. Lifts the mood of the group.",
      talk: "Casual, with mild exclamations like bugger, shoot and whoop." }
  };
  var OTHERS = {
    dante: { n: "Dante", g: "gender unknown, they/them, the Executive Manager",
      look: "figure with a clock for a head (no numerals, two red circles near the 10 and 11), golden hands, black and gold flames, red yellow and white coat marked NO.10, red tie, black pants, white belt",
      who: "Grounded, passive and a bit awkward. Their jokes fall flat. Comfortable asking questions. Insecure about having no memory of their past. Treats the Sinners as professionals more than friends.",
      talk: "Cannot speak words. Communicates by ticking, with pitch and intensity that change, and a Sinner such as Faust relays it. Dante's thoughts can be written in angle brackets, like <this>." },
    vergilius: { n: "Vergilius", g: "male, he/him",
      look: "thin man, very pale near-gray skin, scar from above the left eyebrow to the right cheek, short straight gray hair with a middle part, red eyes, loosely buttoned black and gray shirt, striped jacket, earring on the right ear",
      who: "Jaded, blunt and sharp-tongued. Treats the Sinners like unruly children. Has a soft spot for Charon. Heavy with guilt.",
      talk: "Blunt and sharp-tongued. Charon calls him Verg." },
    charon: { n: "Charon", g: "female, she/her, short",
      look: "short girl, grayish skin, droopy gray eyes, very long silver twintails with bangs over the ears, grayish-green church-like dress, tall brimless hat with a cross, black gloves and boots, square black oar",
      who: "Laconic, blunt and brief, but childlike and playful. Treats the bus Mephistopheles as if it were alive. Stubborn, and softer with Vergilius.",
      talk: "Very short sentences, refers to herself in the third person, uses words like vroom-vroom and shimmy-shaky." }
  };
  root.LCBStudioCanon = { SINNERS: SINNERS, OTHERS: OTHERS, checked: "2026-12-09" };
})(window);
