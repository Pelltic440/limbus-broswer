/* More greeting and poke lines for the Home page (added 11 Dec 2026). Original fan writing, not lines from the game.
   Loaded right after content.js: it adds to C.LINES, it does not replace it (except where noted below).
   Each Sinner now has about six lines for every part of the day and about fifteen "poke" lines, and Home picks a
   fresh one each time you open it, so the same sentence does not stay all day.
   How each voice was set (from the Limbus Company wiki, checked 11 Dec 2026):
   Yi Sang: flat, quiet, riddle-like, takes things literally, plays on his own name.
   Faust: calls herself "Faust", confident and condescending, loves engineering, bratwurst.
   Don Quixote: only archaic Shakespeare-style English, theatrical, loves Fixers, shrimp and garlic.
   Ryoshu: short and sharp, SANGRIA-style letter abbreviations, hates orders, smokes, talks about art.
   Meursault: prompt, blunt, very short sentences, no opinions, sunlight, cooking, the morning newspaper.
   Hong Lu: light, easygoing, a bit ditzy and curious, says serious things casually.
   Heathcliff: Cockney slang, blunt, hates fancy talk, fish and chips, his notebook.
   Ishmael: calm and sensible, sighs, dry teasing, a little bragging, whaling, hot dogs.
   Rodion: playful, teasing, bets and food, nicknames for the others (Fau, Donqui, Shu, Meur, Heath, Ishy, Outie, Greg).
   Sinclair: timid, stutters when nervous, kind, easily startled, apologises a lot.
   Outis: strict, military words, proud, suspicious, moussaka and bus repair.
   Gregor: casual and friendly, mild old-fashioned exclamations (bugger, shoot, whoop), cheers people up, cannot swim.
   Lines that called Dante by a nickname were removed: the wiki does not list one, so the lines now say "Manager". */
(function (root) {
  "use strict";
  var C = root.LCBContent; if (!C || !C.LINES) return;
  var NEW = {
    yisang: {
      replace: true, // his older lines used thee and thou, which the wiki does not say he does
      morning: [
        "It is morning. Last night's thoughts have not left. They are only quieter.",
        "Good morning. The kettle and I agree on one thing: neither of us is in a hurry.",
        "Dawn again. It comes whether anyone asks or not. I find that restful.",
        "You are early. Or I am late. The difference is only a word.",
        "A new day. I opened the notebook and it opened back.",
        "I woke before the light. I was waiting to see which of us would apologise first."
      ],
      afternoon: [
        "The afternoon is long. I counted the cracks in the ceiling. There are fewer than yesterday. Perhaps I miscounted.",
        "I was reading. Then I was thinking. Then it was now.",
        "This hour is quiet. I cannot tell whether it is the room or me.",
        "If the task is plain, I can make it strange. It is a habit of my name.",
        "I saw a bird at the window. It looked at me as if I were the one on display.",
        "I have not forgotten the work. I have only put it down to look at it."
      ],
      evening: [
        "The light leaves slowly, as if it were being polite.",
        "Evening. The hour when notes are written and not read.",
        "I met a thought today. We did not speak. It was enough.",
        "Dusk has no edge, and still everyone insists it is the end of the day.",
        "The lamps are lit. I find them kinder than the sun.",
        "Evening. The coat feels heavier at this hour. I do not know why."
      ],
      night: [
        "It is late. I am not tired. I am only finished with the day, and the day is not finished with me.",
        "Night is a good page. It is already blank.",
        "If you cannot sleep, I will sit nearby. I will not ask what keeps you. I am not good at questions of that kind.",
        "I wrote one line tonight. It was about a door. The door was not in the room.",
        "You are awake still? Then we are two. I will not ask the reason.",
        "The night is long, and I am well acquainted with it."
      ],
      poke: [
        "Yes. I was listening. I only forgot to look as if I were.",
        "You touched my sleeve. I considered it. It was a good sleeve.",
        "I had a sentence ready. It is gone. You may keep the silence instead.",
        "Was that a question? I answered it in my head. Yes.",
        "A poke. Is it a request, or a greeting? In some places they are the same.",
        "I am here. I have said it three times today, though only once aloud.",
        "Mm. Did I miss something? People say I do.",
        "If you are testing whether I am awake: I am. Whether I am present is less clear.",
        "I take it literally when you prod me. So: I have been prodded. Noted.",
        "A riddle, then. What gets lighter the more you write in it? ...I do not know either.",
        "Quiet is also a reply. I hope you heard it.",
        "A sound from outside my thoughts. Welcome.",
        "I do not mind. I only wish to know which of us is being strange this time.",
        "...Yes? I was listening. Mostly.",
        "I had a thought just now. It has left. No matter."
      ]
    },
    faust: {
      morning: [
        "Good morning. Faust has already inspected Mephistopheles' systems. They are in order, as Faust knew they would be.",
        "You are up. Faust congratulates you on a basic achievement.",
        "Faust slept a calculated three hours. It was sufficient. Do not attempt to copy that.",
        "A bratwurst would improve this morning considerably. Faust is merely stating a fact.",
        "Faust has been awake since before the engines warmed. You may now begin."
      ],
      afternoon: [
        "Faust has solved two problems since lunch. One of them was yours, though you have not noticed it yet.",
        "If Heathcliff has asked what a lever is again, Faust will explain it slowly. Faust always does.",
        "The engines have a rhythm in the afternoon. Faust finds it soothing, and would prefer that you not mention that.",
        "Ask your question. Faust has the answer, and a better question to replace yours.",
        "Faust is tinkering. It is not a hobby. It is a refinement of the obvious."
      ],
      evening: [
        "The day's data are in. Faust does not say 'good'. Faust says 'adequate, with potential'.",
        "Faust would like to continue tinkering. Please do not wait up.",
        "A quiet evening. Faust finds them useful for thinking, and for being right in peace.",
        "Faust will have a bratwurst now. Do not look so surprised. Even geniuses eat.",
        "Faust has compiled the day's results. They are acceptable, which is a high mark."
      ],
      night: [
        "It is late. Faust is not worried. Faust is, however, noting that you are awake.",
        "Sleep is inefficient, Faust admits, but a necessity for those less well made than Faust.",
        "Faust is working. If you must sit nearby, sit quietly. Faust may even explain what it is doing.",
        "The ship is quiet. Faust likes it that way, and so does the machinery.",
        "Faust is aware that telling you to rest will not work, and so will not."
      ],
      poke: [
        "Faust knows everything. That includes why you pressed that.",
        "If you have a question, state it. Faust will simplify the answer.",
        "Yes, Faust is here. Faust is generally here.",
        "Hm? You have interrupted a calculation. Faust forgives you. This once.",
        "Faust anticipated this. Faust anticipates most things.",
        "Yes? Faust was in the middle of something brilliant. It will keep, barely.",
        "Faust is listening. Speak simply, and Faust will do the rest.",
        "If it is a favour, Faust will think about it. If it is a compliment, go on.",
        "Faust is not impressed by poking. Faust is moderately impressed by persistence.",
        "Do you require something, or only reassurance that Faust is present? Faust is present.",
        "Careful. Faust's attention is a rare thing, and you are currently spending it.",
        "Faust has noticed you are bored. Faust has an engine you may look at, from a distance.",
        "That was unnecessary. Faust enjoyed it slightly.",
        "Faust would explain why that was foolish, but Faust is feeling generous and brief."
      ]
    },
    don: {
      drop: /Careful, Manager! Rocinante|call to adventure|splendid notion|stars are out|A fine evening for tales of valour! Shall I recount the deeds of the great Fixers\?$|Fear not the dark, Manager! I shall stand the night watch! \.\.\.I am not sleepy in the slightest/,
      morning: [
        "Awake, awake, good Manager! The dawn hath donned her golden armour, and so must we!",
        "Last night I did dream of mighty Fixers, and in the dream they waved unto me! A most auspicious omen, by my troth!",
        "Hark, the morn! Rocinante and I have already run thrice around the deck for good luck!",
        "Gambas al ajillo for breakfast, sayest thou? Nay, 'tis too early! ...Is it too early?",
        "Good morrow! The sun doth rise, and so must we!"
      ],
      afternoon: [
        "Verily, the afternoon doth call! Is there some wretch in need of rescue? I am ready, lance in hand!",
        "Manager, I have composed a ballad in honour of Fixers! 'Tis eleven verses long, and I shall sing them all!",
        "The sun beateth down upon the brave, yet I fear it not! Well... a little shade would not be amiss, prithee.",
        "A quest, a quest! Or a nap, perchance. I am willing to undertake either with equal valour, by my troth!",
        "The noonday sun doth shine upon the righteous! Onward, adventure waiteth for no one!",
        "Hark, Manager! I have a most splendid notion for the afternoon, and it involveth Fixers!"
      ],
      evening: [
        "The sun doth sink, and with it mine appetite for mischief! Nay, I jest, I yet hunger for adventure!",
        "Mark ye the sky, Manager! 'Tis the colour of a hero's cape!",
        "Come, sit by me, and I shall tell thee tales of the great Fixers' deeds, from the beginning to the very end!",
        "The day's deeds are done, yet my lance remaineth sharp! Let no villain think we sleep!",
        "A fine evening for tales of valour! Shall I recount the deeds of the great Fixers unto thee?"
      ],
      night: [
        "Fear not the dark, for I do guard thee! ...A soft yawn escapeth me, but 'tis only the night wind.",
        "The stars, they flicker like the badges of Fixers far away! Dost thou see them too?",
        "I shall keep watch till dawn! ...Wake me if I should happen to close mine eyes.",
        "Good night, good Manager! May thy dreams be filled with lances and legends!",
        "Fear not the dark, Manager! I shall stand the night watch! ...I am not sleepy, nay, not in the slightest!",
        "The stars are risen! Even they keep vigil for the weak, and so do I, by mine honour!"
      ],
      poke: [
        "Ha! Thou summonest me with a touch! Speak, and I shall answer with all mine heart!",
        "Prithee, what quest dost thou propose? I am eager as a hound upon the scent!",
        "Tickle me not, for Rocinante shall take offence! ...Or I shall, in his stead, by my troth!",
        "Aha! A challenge? I accept, though I know not the rules, good friend!",
        "Fie! Thou hast startled me! ...Do it once more. 'Twas excellent!",
        "A knight is ever ready! Even whilst eating shrimp.",
        "What sayest thou? A great adventure? A wee snack? Either is fine, by my troth!",
        "Mine ears hear thee, noble Manager, but mine heart longeth for justice!",
        "Behold! A hero doth answer thy summons, with garlic upon her breath!",
        "Hast thou need of rescuing? I shall rescue thee, and then ask from what!",
        "Zounds! I was polishing mine armour. 'Tis well polished now, thanks to thee!",
        "Poke me once, and I smile. Poke me twice, and I charge! ...Poke me thrice, and I shall demand tea, prithee!",
        "Ha! Thou hast summoned me! Speak thy quest!",
        "Have a care, good Manager! Rocinante is freshly shined, as thou canst plainly see!",
        "Was that a call to adventure? Methinks it was!"
      ]
    },
    ryoshu: {
      drop: /Clock/,
      morning: [
        "G.M.W. Get me wine. ...No. Coffee. Ugh. Mornings.",
        "Don't talk yet. Cigarette first, conversation never.",
        "W.U.T.? Why you there. Fine. Say it fast.",
        "The light is too clean at this hour. Nothing worth drawing yet.",
        "You're up. Fine. Don't talk until I finish this cigarette."
      ],
      afternoon: [
        "B.O.R. Boredom's on the rise. Find me a reason to move.",
        "Afternoon. Everybody's loud. Art needs a quiet room.",
        "I could do something useful. I could also watch the smoke curl. Guess which.",
        "N.A.O. No orders allowed. I'll decide what I do with my day.",
        "Still awake. Don't take it as a compliment."
      ],
      evening: [
        "E.R.D. Evening, red, decent. Finally something to look at.",
        "Sunset. A cheap trick, and it still works on me.",
        "Work's done? Then leave me to my smoke and my thoughts. Not in that order.",
        "Evening is when people get sentimental. Spare me.",
        "Evening is fine. Don't make it tedious."
      ],
      night: [
        "Night is best. Quiet enough to hear the blade hum.",
        "Awake? So am I. Don't read into it.",
        "Smoke, dark, silence. A full evening. Don't ruin it.",
        "Nights like this make me wonder why I put up with any of you. Almost.",
        "Things look honest in the dark. Try to be, too."
      ],
      poke: [
        "T.M.A. Touch me again. See what happens.",
        "W.D.Y.W. What do you want. Make it quick.",
        "Don't make me regret answering.",
        "Tch. Do you ever think before you act? Don't answer.",
        "You've got nerve. I'll allow it. Once.",
        "I.D.K.W.Y.W. I don't know what you want. Say it plainly or leave.",
        "Orders? Don't bother.",
        "If it isn't art, it can wait.",
        "Do that to anyone else and they'd be missing a finger.",
        "Quiet. I'm thinking. It's rare. Appreciate it.",
        "You expect pleasantries? From me? Sweet.",
        "Hmph. At least you're not boring.",
        "What. If it isn't important, it can wait."
      ]
    },
    meursault: {
      morning: [
        "Good morning. I have read the newspaper. Nothing in it requires your attention.",
        "It is morning. Breakfast is ready if you want it. If not, I will eat it.",
        "The sun is up. I am ready. Please state the first task.",
        "Routine check complete. All equipment is in order. I await instruction.",
        "It is morning. I am ready. I await instructions."
      ],
      afternoon: [
        "It is afternoon. Lunch was at noon. I did not wake you; you were not asleep.",
        "No tasks are pending. I will remain nearby.",
        "The sunlight is good at this hour. I note it. Nothing more.",
        "If you need a massage, I can provide one. This is an offer, not a suggestion.",
        "No orders have been given in some time. I am noting that, not complaining."
      ],
      evening: [
        "Dinner is prepared. Ratatouille. It will be cold if you wait.",
        "The day is closed. I have the report if you want it.",
        "It is evening. The light is orange. That is all.",
        "I have cleaned the kitchen. I was not asked to. It is done.",
        "It is evening. The day's tasks are complete unless you say otherwise."
      ],
      night: [
        "It is night. You may sleep. I will keep watch if you wish. Say so.",
        "You are awake. I will not ask why. I have no opinion on it.",
        "I used to smoke. I stopped. I mention it only in case it is relevant.",
        "I will see you in the morning. The newspaper arrives early.",
        "The sun is down. I am still available."
      ],
      poke: [
        "Yes.",
        "I am here. What is the task?",
        "You touched me. I do not know the intended meaning.",
        "State your request. I will answer in as few words as it needs.",
        "Is something wrong? If not, I will resume.",
        "I have no objection. I also have no comment.",
        "If this is a test, I do not know the criteria.",
        "Understood. What I understood, I am not sure.",
        "Do you need something. Tea, a meal, a massage. Pick one.",
        "I do not mind. Please continue, or please say why.",
        "That was unexpected. I have recorded it as unexpected.",
        "I can respond. I cannot guess. Please be specific.",
        "You pressed that. I do not know what result you expected.",
        "An order would be clearer."
      ]
    },
    honglu: {
      morning: [
        "Morning! I slept very well. Is that unusual? Everyone looks surprised when I say it.",
        "Ah, good morning. I dreamed of a very long dinner table. Nobody said a word. It was lovely.",
        "Is it morning already? Good. Do you want tea? I can make some. Probably.",
        "Up early, huh? I like watching everyone get started. It's like a show.",
        "Good morning! Oh, people really get up this early without anyone waking them? How novel!"
      ],
      afternoon: [
        "It's a nice afternoon. I haven't done anything useful, but I haven't done anything bad either.",
        "Hm? Oh, I was just looking at that. Is it a bird? It looks like a bird.",
        "Chili japchae would be nice about now. Is that a thing we can do?",
        "Everybody's busy. I feel like I should be busy too. ...Ah, never mind, it passed.",
        "Is it lunchtime already? Time moves quickly when nobody is scolding you."
      ],
      evening: [
        "The sky's gone all orange. Pretty. Free to look at, too.",
        "Evening! That was a long day for everyone, wasn't it? Not so long for me.",
        "I don't mind a quiet evening. A bit of noise is fine too. I'm easy.",
        "Did something happen today? I think I missed it. That's alright, it probably wasn't that big.",
        "Good evening! Nothing terrible happened to me at all. What a pleasant day."
      ],
      night: [
        "You're up late. I don't mind. I'll stay and look at the stars with you.",
        "It's very quiet. Quiet is the nicest sound.",
        "Funny, I never got tired of nights. Maybe I'm just built that way.",
        "Do you want a hua juan? ...Ah, I don't have any. The thought was nice, though.",
        "They say you shouldn't stay up late, but nobody ever told me why."
      ],
      poke: [
        "Oh! Hi. Was that a hello? I'll take it as a hello.",
        "Hehe. That tickled. Should it?",
        "Ah, sorry, did I say something strange? People look at me like that.",
        "I'm listening. Probably. Mostly.",
        "It's alright, you can keep going. I don't mind being poked.",
        "Hm. Was I supposed to react? I wasn't paying attention.",
        "Do you need a hand? I have two. I'm told that's useful.",
        "Whatever you're doing seems fun. Can I join in?",
        "Oh, it's you. Nice. I thought it might be something bad.",
        "I was just thinking about breakfast. Isn't it funny how that happens?",
        "If you're bored, so am I. We could be bored together.",
        "Is this one of those games everyone knows except me?",
        "Oh! Hello! Did you need something, or did you just want to say hi?"
      ]
    },
    heathcliff: {
      drop: /Clock/,
      morning: [
        "Oi. Up already? Wasn't askin' for company. ...Fine. Morning.",
        "Mornin'. Tea first, then talk. And I mean proper tea.",
        "Ugh, sun's right in me face. Someone shut that window.",
        "Don't give us that look. I'm up, ain't I? That counts.",
        "Oi. Yer up, then. 'Bout time."
      ],
      afternoon: [
        "Standin' about makes me restless. Point me at somethin' to hit.",
        "Bloody hell, it's quiet. Suspicious, that.",
        "Fish and chips. Right now. I ain't kiddin'.",
        "Faust's been lecturin' again. I weren't listenin'. Don't tell her.",
        "What're we doin', standin' about? Give us somethin' to do."
      ],
      evening: [
        "Evenin'. Long day. Longer if you keep talkin'.",
        "Sun's goin' down. Good. Can't stand it in me eyes.",
        "Quiet night's comin'. I'll take it, don't mind me.",
        "Writin' in me notebook. Don't look. It ain't for lookin'.",
        "Evenin'. Long day, that. Not that I'm complainin'. Much."
      ],
      night: [
        "Ain't got nothin' to say. But I'm sat here anyway. Make of that what you will.",
        "Go on, get some kip. I'll be about.",
        "Night's the only time nobody's shoutin'. I like it.",
        "Still up? ...Yeah. Me an' all. Leave it.",
        "Still up? Aye. Me an' all."
      ],
      poke: [
        "Oi! Hands off, yeah?",
        "What d'you want? Spit it out.",
        "Do that again an' see what happens.",
        "I ain't in the mood. I ain't ever in the mood. Doesn't mean I'll hit you.",
        "Right, right, what is it?",
        "Don't talk fancy at me. Say it plain.",
        "You've got some nerve. I'll give you that.",
        "If this is a joke, I ain't laughin'. Much.",
        "Bloody hell. You scared me. I weren't scared. Shut up.",
        "Fine. I'm listenin'. Make it quick.",
        "Poke me again an' I'll poke you back. Harder.",
        "Don't get soft on me, yeah? Ain't in me nature.",
        "What? What d'you want?"
      ]
    },
    ishmael: {
      morning: [
        "Morning. A hot dog for breakfast? Don't give me that look. It's perfectly respectable.",
        "You're up. Good. Somebody has to steer, and it won't be Don Quixote.",
        "The tide's out on my patience already. Let's start before it goes lower.",
        "Early morning. At sea, that's when you see the best catch. Here, it's mostly paperwork.",
        "Morning. Let's get through the list before somebody sets something on fire."
      ],
      afternoon: [
        "Afternoon. If you think I'm slacking, I'm conserving energy. A sailor's trick.",
        "Two options: act sensibly, or act like the rest of this crew. I'll leave the choice to you.",
        "I could outpace any one of them. Not bragging. Just stating the record.",
        "*sigh* Everyone's so loud. It's like a pod of whales, except the whales have better manners.",
        "If you're about to make a questionable call, say it now so I can object properly."
      ],
      evening: [
        "The sun's low. At sea, that was my favourite hour. Orange water, nobody talking.",
        "Another day done. I'd call it a draw.",
        "Hot dog? I'm making a run. Don't judge me, I'll share.",
        "It's evening. Complaining is optional. I've opted in.",
        "Evening. We made it through another one. I'll take that."
      ],
      night: [
        "Watch duty's quiet. I'm used to it. Waves, no talking. It suits me.",
        "Can't sleep? Count whales. It works, or at least it's boring enough to help.",
        "It's late. I'll say it once: rest. Then I'll stop.",
        "The night's long, but so is the ocean. We got through that.",
        "Night watch isn't so bad. At sea it was worse."
      ],
      poke: [
        "Yes? Use your words.",
        "*sigh* What is it this time.",
        "Don't do that. I'm not a ship's bell.",
        "If you're checking whether I'm paying attention: I am. Unfortunately.",
        "Tsk. Poke me again and I'll bet I can outlast you.",
        "Come on, I'm not made of driftwood. Or am I? Hm.",
        "Whatever it is, make it short. The tide waits for no one.",
        "Honestly. You're impossible.",
        "Oh, sure. Interrupt the one person with sense.",
        "Hm. Fair. You've got my attention. Spend it wisely.",
        "A whaler learns patience. A poke tests it.",
        "If I say I'm busy, will you stop? ...Didn't think so.",
        "If you please, don't do that."
      ]
    },
    rodion: {
      morning: [
        "Mornin'~ I bet breakfast arrives in under ten minutes. Care to wager? Loser buys.",
        "Rise and shine! Rodya's up, so the day can start.",
        "Ugh, mornings. Tell me something fun or feed me. Both, ideally.",
        "Heath's already grumpy. I had five on it. Easy money.",
        "Breakfast first, work after. That's the rule, and I just made it up."
      ],
      afternoon: [
        "Afternoon! The luck's looking decent today. Want a hand of cards?",
        "Ishy says I'm lazy. I say I'm conserving resources.",
        "Chicken blini would fix everything. Not that anything's broken. Yet.",
        "Greg's lifting spirits again. Good man. I'll take a slice of that cheer.",
        "Feeling lucky? I've got a bet going on who trips first today."
      ],
      evening: [
        "Evenin'~ The perfect time to relax. And to bet. And to eat.",
        "The day's done! What's the plan? If it's 'nothing', I'm in.",
        "Fau's been scribbling at that engine again. Don't tell her I peeked.",
        "Long day, huh? Sit. I'll deal. Loser tells a secret.",
        "Good work today. Now, about dinner. I'm thinking: a lot of it."
      ],
      night: [
        "Awake? Same. Sit with me, nights are better with company.",
        "Can't sleep? No worries. I'll keep you company. And maybe cheat at cards.",
        "Quiet night. Hm. A bit too quiet. Even for me.",
        "Don't tell anyone, but I like the quiet bits. Best part of the day.",
        "Can't sleep? Me neither. Want a snack?"
      ],
      poke: [
        "Ooh, bold! Buy me dinner first~",
        "Hm? Need big sis Rodya for something?",
        "Poke me again, you owe me a favour. Maybe two.",
        "Hey, hey, don't look so serious. Smile a little, yeah?",
        "I could do something. Or I could do nothing and eat. Tough call.",
        "Careful. I keep score, and I'm ahead.",
        "A wink says more than an order, you know.",
        "You rang? I'm busy, but for you, I'll make time.",
        "I'll bet you can't make me laugh in five seconds. Go.",
        "Easy there. I'm sensitive. Kind of.",
        "That tickles! Do it again. ...Okay, stop. That's enough.",
        "Money, food, or fun? Pick one and I'll help you with it.",
        "Careful, that's one favour you owe me now."
      ]
    },
    sinclair: {
      morning: [
        "G-good morning. I made sure everything's ready. I checked twice. Maybe three times.",
        "Um, did you sleep? I hope so. I hope everyone did.",
        "It's morning. That's... good, I think. Hopefully nothing goes wrong today.",
        "Good morning! Sorry, was that too loud? I'll lower it.",
        "G-good morning. Um, I already checked the schedule. Just in case."
      ],
      afternoon: [
        "A-afternoon. Is there anything I can do? Anything at all?",
        "I saw a stray cat outside. I didn't touch it. I hope it's okay.",
        "S-sorry, I was daydreaming. It's, it's a nice day, though.",
        "Do you need a hand? I mean, if I'm not in the way. I'm probably in the way.",
        "Oh! S-sorry, I didn't see you there. It's a nice afternoon."
      ],
      evening: [
        "Good evening. We made it back. That's... that's enough, isn't it?",
        "The sky's pretty tonight. I think. Do you think so too?",
        "I made rösti. It's, it's not much, but I tried.",
        "I'm glad everyone's all right. I keep counting, just to be sure.",
        "We did all right today, didn't we? I think we did."
      ],
      night: [
        "You're still up? I couldn't sleep either. S-sorry. I don't know why I'm apologising.",
        "It's quiet. Too quiet, maybe. I keep listening for things.",
        "Should we rest? I'll try if you try. Deal?",
        "G-good night. I'll be fine. I think.",
        "It's hard to sleep sometimes. M-me too."
      ],
      poke: [
        "Ah! W-what?! ...Oh. It's you. Sorry.",
        "Um, did I do something wrong? Please tell me.",
        "P-please don't startle me. I jump at everything.",
        "I'm here. Y-yes, I'm here.",
        "Oh. Hello. Is it... is it something bad?",
        "S-sorry! I was thinking. Too much, probably.",
        "If it's a joke, I don't, I don't get it. Sorry.",
        "I-I'm listening. Truly.",
        "You're being kind, aren't you? Thank you. I think.",
        "Eek. Was that on purpose?",
        "I can help. Really, I can. Just, just tell me how.",
        "It's alright. I'm alright. Probably.",
        "Ah! Y-yes? Did I do something wrong?"
      ]
    },
    outis: {
      morning: [
        "Oh-six-hundred. The unit is in formation. Mostly. Some are late. I have noted names.",
        "Good morning. Equipment checked, bus tuned, schedule reviewed. Anything else?",
        "I've read the roster. Half of them wouldn't last a day in a real unit.",
        "Rise and report. Not you, Manager. You may rise at your discretion.",
        "Good morning, Manager. I have prepared three plans for today. I recommend the first."
      ],
      afternoon: [
        "Midday inspection complete. Standards are lower than I would tolerate.",
        "Moussaka is the only civilised thing on this schedule. I have given it priority.",
        "Cowardice is contagious. I intend to stamp it out before it spreads.",
        "Do not withhold information from me. I will find out. I always do.",
        "Midday report: discipline among the ranks is lacking, as usual. I will see to it."
      ],
      evening: [
        "Operation closed. Debrief at the next opportunity. Do try to be on time.",
        "I've been repairing the workshop gear. It is in better shape than most personnel.",
        "Evening watch is mine. I want no argument.",
        "The unit performed adequately. Adequately is not a compliment.",
        "The day is done. Some here would call that reason to slack. I do not."
      ],
      night: [
        "Night watch. Sleep if you can. I'll hold the line.",
        "I do not need much rest. Soldiers learn to do without.",
        "Still up? Then you may as well hear my assessment of the others.",
        "Quiet hours. Use them to think. Think hard.",
        "I will take the night watch. A veteran does not need the sleep the recruits do."
      ],
      poke: [
        "State your business.",
        "Is that how you address an officer? I'll let it pass. Once.",
        "At ease. ...No. Not you. Never mind.",
        "I will not tolerate silliness. I will tolerate you. For now.",
        "Report. What is it?",
        "If you were a recruit, I'd have you running laps.",
        "That was unnecessary. Everyone should know what is necessary.",
        "I am not irritated. I am observing. Carefully.",
        "Dismissed. ...Or continue. I am flexible when it suits me.",
        "Do you need a plan? I have three. The first is best.",
        "Withholding information is a crime in my book. Tell me everything.",
        "Hmph. You may be useful yet.",
        "Is this a drill? I was not informed of a drill."
      ]
    },
    gregor: {
      morning: [
        "Mornin'! Coffee's on, I think. ...Whoop, I forgot to fill the pot. Give me a sec.",
        "Up and at 'em, huh? Good on you. I'm still working on it.",
        "Morning. Svíčková for breakfast? Too heavy? Yeah, probably.",
        "Heh. Did I sleep? Nope. But I'm here, so that counts.",
        "Mornin', bud. Coffee first, yeah? ...Bugger, we're out."
      ],
      afternoon: [
        "Afternoon! Nothing's on fire. That's a win in my book.",
        "Whoa, careful. I'm holding this with the good hand. The other one's busy being weird.",
        "If you've got a spare minute, pull up a chair. I've got stories. Mostly bad ones.",
        "Shoot. I forgot what I came in here for. Classic me.",
        "Hey. Take five. Nobody's gonna write you up. Well. Outis might."
      ],
      evening: [
        "Evenin'. Long one, huh? A cuppa and a smoke would do wonders.",
        "You know what I like about evenings? Everyone's calmer. Even Heathcliff.",
        "Hey, don't look so down. I'll find something to cheer us up. Probably a bad joke.",
        "I'll cook. Don't worry, I'll only burn half of it.",
        "Evening, bud. Pull up a seat."
      ],
      night: [
        "Can't sleep? Yeah. Me neither. We can be awake together.",
        "Late, huh? I don't mind. I'm an old hand at being awake.",
        "Quiet nights are the best for thinking. And the worst. Depends on the night.",
        "Bugger, I should be in bed. Eh. Five more minutes.",
        "Can't sleep either? Yeah. It gets like that."
      ],
      poke: [
        "Whoa, hey. Easy on the arm.",
        "Shoot, you startled me. What's up?",
        "Heh. Need something, bud?",
        "Whoop! Didn't see you there. Was it important?",
        "Please don't poke the arm. It's, uh, sensitive. Emotionally.",
        "Hm? Oh, sorry, I zoned out. What's that?",
        "If it's about the water, no. I can't swim. Moving on.",
        "Ha, you got me. Don't tell anyone I jumped.",
        "I'm good. Honestly. Don't worry about me.",
        "Hey, you good? You look like you need a break. Come on, sit.",
        "Bugger. I was in the middle of a thought. Doesn't matter, it wasn't a good one.",
        "Just a minute. Let me put this cigarette out. Okay, go on.",
        "Huh? Oh, it's you. Sorry, I was miles away. Mostly thinking about gravy.",
        "Shoot, was that important? Tell me it wasn't important. I'm not ready for important."
      ]
    }
  };
  var SLOTS = ["morning", "afternoon", "evening", "night", "poke"];
  Object.keys(NEW).forEach(function (sk) {
    var cur = C.LINES[sk] || (C.LINES[sk] = { morning: [], afternoon: [], evening: [], night: [], poke: [] }), add = NEW[sk];
    SLOTS.forEach(function (slot) {
      var base = add.replace ? [] : (cur[slot] || []).filter(function (l) { return !(add.drop && add.drop.test(l)); });
      add[slot].forEach(function (l) { if (base.indexOf(l) < 0) base.push(l); });
      cur[slot] = base;
    });
  });
})(typeof window !== "undefined" ? window : this);
