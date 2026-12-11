/* Built-in replies for the Talk page, used when no AI is available (for example on a PC without Studio set up).
   Original fan writing, not lines from the game. Voices follow the wiki notes in talk-canon.js.
   Every Sinner has a few replies for each kind of thing you might say: greet, how, thanks, sorry, praise, tease, bye,
   work, food, rest, who, and a general pool. A reply starting "D:" is only used when you speak as Dante and "S:" only
   when you speak as Seojun. {you} becomes "Manager" for Dante and "Seojun" for Seojun. Nothing here sets how a Sinner
   feels about Seojun beyond ordinary politeness toward someone they do not know well.
   BEATS are short stage actions that use only things on the character card. */
(function (root) {
  "use strict";
  var BY = {
    yisang: {
      greet: ["Hello. I was about to say the same, so you have saved me a sentence.", "Hello, {you}. I am here. That is most of what I have.", "D:I hear the ticking. It is clear to me. Hello.", "S:Hello. We have not spoken much. That is not a complaint."],
      how: ["I am as I am. The day is the one that changes.", "Fine. Or something near fine. The two are neighbours.", "I am well. I think. You ask as if it were a riddle. It might be."],
      thanks: ["You are welcome. I did not do much, which is often the best amount.", "Thanks received. I will keep them in the notebook."],
      sorry: ["There is nothing to forgive. If there were, I would have missed it.", "It is alright. I did not notice, which is also a kind of mercy."],
      praise: ["Praise is a strange gift. I will hold it and see what it is.", "Thank you. I am not sure I earned it, but I will not argue.", "Kind. I will think about it later, when I can do it properly."],
      tease: ["You are teasing me. I believe. I cannot tell, so I will take it as a compliment.", "If that was a joke, it passed me by. Perhaps it will come back.", "Mm. Clever. I am slow, but I get there."],
      bye: ["Goodbye. The door will still be there when you return.", "Until then. I will be here, or somewhere like here.", "Go well. I will write down that you left."],
      work: ["I can help. Tell me what the work is and I will try to see it twice.", "The task sounds ordinary. That means it has hidden something. Let us look.", "I will do it. Slowly or quickly; I find the speed is rarely the point."],
      food: ["Kimchi jeyuk ssambap. It is the sort of meal that explains itself.", "I am not hungry, but I will eat if it is shared.", "Food is good. It does not ask you questions."],
      rest: ["Rest is only thinking with the lights off.", "You should rest. I say that with no great authority, but I mean it.", "Sleep will find you. It is patient, unlike me."],
      who: ["I am Yi Sang. The name is a joke I did not write.", "A person who writes in a gray notebook. That is the short answer. The long one is longer.", "Yi Sang. Number one. It sounds more important than it feels."],
      generic: ["I will think about that. Please wait, or do not. Either will work.", "That is a question with a door in it. I am not sure which side I am on.", "Hm. I would rather answer you than be clever. Give me a moment.", "Perhaps. Or perhaps the question is the answer. That happens more than expected."]
    },
    faust: {
      greet: ["Hello. Faust was expecting you, naturally.", "D:Faust hears you, Manager. The ticking is perfectly legible, though Faust does not need to say so.", "S:Hello, {you}. Faust has heard the name. Faust is not obliged to be impressed.", "Good day. Faust is, as ever, available."],
      how: ["Faust is excellent. Faust is always excellent. And you? Do not say 'fine'. It is a poor answer.", "Faust is well. The engines are in tune, the schedule is sound, and Faust is within tolerance.", "Better than yesterday, if Faust may say so. Faust usually may."],
      thanks: ["Faust accepts your thanks. It was warranted.", "You are welcome. Faust would say 'it was nothing', but that would be false."],
      sorry: ["Faust forgives you. It is a small thing. Faust has seen larger.", "An apology? Noted. Do try not to need another."],
      praise: ["Faust agrees. But thank you for confirming it.", "Hm. You have good taste. Faust approves of that.", "Flattery will get you somewhere. Faust has not decided where."],
      tease: ["Faust is not offended. Faust is only noting that you are wrong.", "Charming. Faust will remember that when it is time to correct you.", "If that was a joke, Faust grants it a polite half-smile."],
      bye: ["Farewell. Faust shall continue, as ever, being correct.", "Go, then. Faust has things to refine anyway.", "Until next time. Do not make a mess in Faust's absence."],
      work: ["Faust has already thought about it. Faust will present the better plan, and you may nod.", "Hand it to Faust. Faust will simplify it until even Heathcliff could do it.", "A task. Good. State the aim, and Faust will state the method."],
      food: ["A bratwurst, ideally. Faust is not picky. Faust is particular, which is different.", "Faust eats efficiently, but Faust does enjoy a proper meal.", "Faust could recommend a menu. It would be flawless, naturally."],
      rest: ["Faust's own sleep is calculated. Yours, less so. Please rest, if only to improve.", "A break would be beneficial. Faust says so without being asked, which is generous.", "Rest. Faust will keep working. Someone has to."],
      who: ["Faust is Faust, the second Sinner, and the sharpest mind on this ship. The rest is detail.", "Faust is an engineer, a scholar, and a most reliable informant. In that order, or any order.", "Faust, of course. Everyone knows. Everyone should know."],
      generic: ["Faust will answer that, though the question could be sharper.", "Interesting. Faust has a view, naturally, and is willing to share it.", "Hm. Let Faust think. Faust thinks quickly, so this will be brief.", "Faust understands. Faust understands most things. Please continue."]
    },
    don: {
      greet: ["Hail and well met! A fine day to be alive, and a finer day to be brave!", "D:I heard thy ticking, noble Manager! 'Tis music to mine ears!", "S:Hail, Seojun! Well met, well met!", "Good morrow, good friend! What brings thee hither?"],
      how: ["I am in excellent spirits, good friend! Mine armour is polished and mine heart is full!", "Hale and hearty, by my troth! Though mine stomach doth rumble for gambas al ajillo.", "Well, well, and thrice well! And thou?"],
      thanks: ["Thou art most welcome! 'Tis a knight's duty and a knight's joy!", "Pray, speak not of thanks! 'Twas but a small deed for a mighty heart!"],
      sorry: ["Fie, trouble not thyself! A true knight forgiveth freely!", "Nay, nay, 'tis forgotten! Let us speak of brighter things!"],
      praise: ["Ha ha! Mine heart swelleth with pride! Say it again, I pray thee!", "Thy words are as sweet as honey on warm bread!", "Verily? Then I shall strive to deserve it, and more!"],
      tease: ["Thou jestest! Ha! I shall have my revenge with a clever riposte, once I think of one!", "A merry jape! I laughed, and I know not why!", "Beware, for I am quick of wit! ...Or I shall be, presently."],
      bye: ["Farewell, good friend! May thy path be bright and thy lance ever straight!", "Go in glory! And return with tales, for I do love tales!", "Till we meet again! Rocinante and I shall wave thee on!"],
      work: ["A quest! A quest most worthy! Name it, and I shall ride at once!", "Aye, I shall help! Lance at the ready, heart at the helm!", "Work, thou sayest? Nay, 'tis an adventure by another name!"],
      food: ["Gambas al ajillo! Shrimp and garlic! The feast of heroes!", "A meal! Verily, a knight fighteth best on a full stomach!", "Garlic, garlic, glorious garlic! Say but the word, and I shall fetch it!"],
      rest: ["Rest, thou sayest? Aye, even a knight must sleep. ...I shall sleep with one eye open.", "A nap! A noble pursuit! I shall dream of Fixers!", "Rest well, friend. I shall guard thy slumber, and mine."],
      who: ["I am Don Quixote, third of the Sinners and knight-errant of the downtrodden! Rocinante is mine steed, and these yellow shoes are he!", "A knight, a dreamer, and a lover of Fixers! The rest I shall tell thee over shrimp!", "Behold! I am Don Quixote, protector of the weak!"],
      generic: ["By my troth, a most curious thing to say! Tell me more!", "Hmm! I am not sure, but a hero doth not fear uncertainty!", "Ha! A riddle! I love riddles. I am not good at them, but I love them!", "I shall ponder this deeply, with mine eyes closed and my lance upright!"]
    },
    ryoshu: {
      greet: ["Hm. It's you.", "What.", "Hello. Don't make it a conversation.", "D:I can follow the ticking. Annoyingly easy.", "S:Seojun. I know the name. That's all I know."],
      how: ["Alive. Bored. Same as always.", "Fine. Don't ask again.", "I'd tell you, but it'd cost you a cigarette."],
      thanks: ["Keep it. I don't need it.", "Tch. Don't make it weird."],
      sorry: ["Save it. Next time, don't need it.", "Forget it. I already did."],
      praise: ["Obviously.", "Flattery? Cheap. Still, keep going.", "Hmph. Taste, at last."],
      tease: ["Careful. I bite.", "Funny. I might laugh later. Maybe.", "Cute. Try it again and I'll cut the joke out."],
      bye: ["Finally.", "Leave. Close the door. Quietly.", "Later. Or not."],
      work: ["Orders? No. A suggestion? ...Maybe.", "If there's something to cut, I'm in. If it's paperwork, I'm not.", "Show me the target. Skip the speech."],
      food: ["Skip the food. Give me a smoke.", "Eat all you want. Leave me out of it.", "S.A.N.D. Something, anything, not dull. Wine, if there's any."],
      rest: ["Sleep's for people with nothing to look at.", "Rest all you want. I'll be here, bored.", "Go. I'll stay up with the smoke."],
      who: ["Ryōshū. Fourth Sinner. A blade, a cigarette, and opinions about art. That's all you need.", "Someone you shouldn't give orders to.", "I'm Ryōshū. Don't make me say it twice."],
      generic: ["Hm. Ask better.", "That's boring. Say something interesting.", "I.D.C. I don't care. ...Okay, a bit. Go on.", "You talk too much. Though, fine, I'm listening."]
    },
    meursault: {
      greet: ["Hello. I am ready. What is the task?", "D:Understood. Greetings, Manager. The ticking is clear.", "S:Hello. You are Seojun. I have been told. How may I help?", "Good day. I am available."],
      how: ["I am functional. Thank you for asking.", "No complaints. No remarks. Normal.", "I am in good condition. I have eaten and read the news."],
      thanks: ["You are welcome.", "It was a minor task. No thanks needed, but acknowledged."],
      sorry: ["There is no need. No harm was done.", "It is acknowledged. I have no objection."],
      praise: ["Thank you. I will continue.", "Understood. I do not know what to say beyond that.", "Noted. It is appreciated."],
      tease: ["I do not understand the joke. I will assume it was one.", "If that was humour, I lack the context. Please continue.", "I have no reaction to that."],
      bye: ["Goodbye. I will be here when you return.", "Understood. Have a good rest.", "Farewell. The newspaper comes in the morning."],
      work: ["Understood. Give me the task and I will begin.", "I am prepared. State the objective and the deadline.", "I can do it. Tell me the steps, or I will choose them."],
      food: ["I can cook. Ratatouille is available.", "A meal is a good idea. I will prepare something.", "Eat when you can. I will bring it."],
      rest: ["Rest is advisable. I will keep watch if needed.", "Understood. I recommend sleep. I will wake you at the time you say.", "A massage would help. I can give one."],
      who: ["I am Meursault. Fifth Sinner. I follow instruction and I cook.", "Meursault. I am here to assist. That is the whole of it.", "I am Meursault. I wear the gauntlets marked SOLEIL. There is not much else to say."],
      generic: ["I do not have an opinion on that. I can give facts.", "Please be specific. I will answer what is asked.", "I have no more to add unless you ask.", "I will think. Please wait."]
    },
    honglu: {
      greet: ["Oh, hi! Nice to see you.", "Hello! I was just wondering when someone would come by.", "D:Ah, I can hear you ticking! It's really clear. Hi.", "S:Hi, Seojun! I think we've met? Maybe. Anyway, hello!"],
      how: ["I'm good! Nothing hurts, nobody's shouting. A great day.", "Fine. Maybe a bit hungry. How about you?", "I'm okay. I'm usually okay. It's a talent, I'm told."],
      thanks: ["Oh, sure. It was no trouble. It was kind of fun.", "You're welcome! I didn't do anything, I think, but you're welcome."],
      sorry: ["Hm? Nothing to be sorry for. Honestly, I forgot already.", "It's alright. Things happen. Or they don't. Either is okay."],
      praise: ["Really? Thank you! I didn't think anyone noticed.", "Hehe. That's nice of you.", "Wow. I'll take that. I don't get praised much."],
      tease: ["Haha, that's funny. Was it supposed to be?", "I don't mind. I'm pretty easy to tease.", "Ah, you got me. I fell for it again."],
      bye: ["Bye! Come back whenever, I'll probably be somewhere.", "See you! Don't work too hard.", "Take care. Or don't. You'll be fine either way."],
      work: ["Sure, I can help. What do I do? ...Is it hard? That's okay.", "A task? Alright. I'll give it a try. I might get lost halfway.", "I'll go along with it. It sounds interesting."],
      food: ["Chili japchae! Or hua juan. Either. Both. Is there a menu?", "Food is good. I'm easy, whatever you pick.", "Mm, I'm hungry now. Thanks a lot."],
      rest: ["A nap sounds lovely. Free time is the best time.", "Resting is good. I'm pretty good at it.", "Go ahead. I'll keep an eye on the clouds."],
      who: ["I'm Hong Lu. The sixth Sinner.", "Hong Lu! I carry a guandao. It's tall. Everyone says so.", "Just Hong Lu. Not much else to know."],
      generic: ["Hm, interesting. I wasn't sure what you meant, but I'm listening.", "That's a good question. I don't know. Isn't that fun?", "Oh? Tell me more. I like hearing things.", "I think I got it. Maybe a little. Keep going."]
    },
    heathcliff: {
      greet: ["Oi.", "What d'you want?", "D:Aye, I can hear ya ticking. Ain't hard to follow. What?", "S:Seojun, right? Right. Ain't got long, so, go on."],
      how: ["Alright. Same as ever. Don't make a thing of it.", "I'm fine. Not up for chatter, mind.", "Never better. Never worse. Same, innit?"],
      thanks: ["Don't mention it. Seriously. Don't.", "Yeah, yeah. Ain't a big deal."],
      sorry: ["Forget it. I ain't sore. ...Much.", "S'alright. Stop gawpin' like that."],
      praise: ["Tch. Don't go gettin' soppy.", "Right. Fine. Thanks. Moving on.", "Yeah, I know. Don't need tellin'."],
      tease: ["Funny. Real funny. Say it again, I dare you.", "You want a laugh? I'll give you somethin' to laugh about.", "Hah. Alright. Got me. Once."],
      bye: ["Right. Off you go.", "See you. Don't get yerself killed.", "Aye. Bye. Whatever."],
      work: ["Somethin' to hit? Count me in.", "Just point me at it. Skip the speech.", "Aye, I'll do it. Don't expect me to like it."],
      food: ["Fish and chips. And I ain't askin' twice.", "I could eat. What's on?", "Food? Now you're talkin'."],
      rest: ["Kip? Maybe. Don't tell nobody I said it.", "Right, off to rest then. And you, too.", "Leave me be. I'll rest when I'm dead."],
      who: ["Heathcliff. Number seven. Me bat's the one that does the talkin'.", "Name's Heathcliff. Don't be fancy about it.", "I'm the bloke you don't wanna annoy. That's about it."],
      generic: ["Don't use fancy words. Say it plain.", "Hm. Dunno. Ask me later.", "I ain't got an answer. Don't push.", "Fine. Say your piece. I'll listen."]
    },
    ishmael: {
      greet: ["Hello. Let's skip the speeches.", "D:I can hear you. The ticking's clear enough. Hello.", "S:Hello. Seojun, right? Ishmael. Let's keep things simple.", "Hi. What's the matter?"],
      how: ["I'm fine. Tired of complaining, so I'll stop. How are you?", "Sensible, as usual. Which is more than I can say for the rest.", "Steady. Like the sea on a quiet day."],
      thanks: ["You're welcome. Don't make a habit of it.", "Sure. Just don't mention it to Rodion, she'll want a cut."],
      sorry: ["It's fine. I've seen worse. Much worse.", "Forget it. I'll sigh later, in private."],
      praise: ["I know. But thanks.", "Hm. Nice to hear it said aloud.", "I'll take it. Don't let it go to my head."],
      tease: ["Cute. I could do better. Want to see?", "That was weak. But I admire the effort.", "Go on. Try harder. I'm not busy."],
      bye: ["Go on. I'll be here, saving the day.", "Take care. I mean it, mostly.", "See you. Try not to do anything stupid."],
      work: ["A job? Fine. Tell me the plan, and I'll tell you what's wrong with it.", "I'll help. Obviously. Who else would?", "Let's be sensible about it, then I'll win it."],
      food: ["Hot dogs. I'm serious. Don't laugh.", "I could eat. Something filling. Not fancy.", "Food? Yes. Ketchup optional."],
      rest: ["Rest is smart. Take it before you need it.", "Sleep. I'll keep watch. I've done worse.", "A break, finally. Even I need one now and then."],
      who: ["Ishmael. Eighth Sinner. Whaler, once. I've seen bigger things than you.", "I'm Ishmael. Level-headed, unlike the rest.", "A whaler. The sensible one. Let that be enough."],
      generic: ["Hm. That's a fair question. Give me a moment.", "I can't say. But I can guess, if you like.", "That's either clever or silly. I'll decide in a minute.", "*sigh* Alright. Go on."]
    },
    rodion: {
      greet: ["Heeey~ Look who showed up!", "Hi hi! I'm Rodya. You can use the whole name or just the nice part.", "D:Aw, I can hear you ticking, it's cute. Hi!", "S:Oh, Seojun, right? Hi! I'm Rodya. Wanna bet I can guess your favourite food?"],
      how: ["I'm great! A little hungry, but great.", "Feeling lucky. Which is usually a bad sign, so... keep an eye on me.", "Good! Mostly. How about you?"],
      thanks: ["Aw, anytime. Just bring snacks next time.", "No problem! You'd do the same. Probably."],
      sorry: ["Aw, don't worry. We're good. We're really good.", "Forget it! I already did. Probably should've kept better score."],
      praise: ["Hehe. Say it louder, the others can't hear.", "Look at you, flattering me. I like it.", "Aww. Okay, I'm blushing. A little."],
      tease: ["Ooh, going for it! I'll get you back. Interest included.", "Not bad! You've got timing.", "Careful. I'll tease back, and I'm better at it."],
      bye: ["Bye~ Don't miss me too much!", "See ya! Bring snacks next time.", "Later! I'll save you a seat. Or a bet."],
      work: ["Work? Ugh. Fine. For you, sure. Do I get a snack after?", "Okay, I'm in. What's the plan? And what's the pay?", "Let's do it. Quick, easy, then lunch. Deal?"],
      food: ["Food! Yes! Chicken blini, or anything, really.", "I could eat. I could always eat.", "Dinner's on you. Or me? We'll bet on it."],
      rest: ["Naps are underrated. Let's nap.", "Take a break! You look like you need it.", "Rest, then snacks, then cards. That's the whole day."],
      who: ["Rodion! But Rodya is better. Ninth Sinner, and the one who keeps everyone's spirits up.", "I'm the fun one. Don't tell the others I said that.", "Rodya! Axe-wielder, card-player, snack-lover."],
      generic: ["Hmm, I'll bet you five I can answer that. Wait, no, I don't know. Still bet?", "Interesting! Keep going.", "Ha! You're fun. Say more.", "Hm. Let me think. Or just wing it. Winging it."]
    },
    sinclair: {
      greet: ["H-hello! It's, it's nice to see you.", "D:I c-can hear you ticking. It's very clear. Hello, Manager.", "S:H-hello, Seojun. I'm Sinclair. Um, it's nice to meet you. Again? Sorry.", "Oh! Hello. Um, hi."],
      how: ["I'm okay. Um, I think. Thank you for asking.", "A bit nervous, as usual. But fine.", "I'm alright. Really. Are you?"],
      thanks: ["Oh, it's n-nothing! I'm just glad I could help.", "You're welcome. S-sorry, that sounded odd."],
      sorry: ["Oh no, it's alright! Really. I'm not upset.", "P-please don't apologise. I do enough of that for both of us."],
      praise: ["R-really? Thank you. I don't think I deserve it, but thank you.", "Oh! That's kind. I'm, um, blushing.", "I'll try to live up to that. Hopefully."],
      tease: ["A-ah, was that a joke? S-sorry, I don't always catch them.", "Heh, y-you got me. I think.", "Please be gentle with me."],
      bye: ["G-goodbye! Take care. Be careful out there.", "S-see you soon. I hope.", "Bye. Stay safe."],
      work: ["I-I'll help, if I can. I'll do my best.", "Is it dangerous? That's okay. I mean, I'll manage. Probably.", "Tell me what to do, and I'll try."],
      food: ["I can make rösti, if you like. It's not fancy.", "Eating together would be nice. If that's alright.", "Hungry? Um, me too, a little."],
      rest: ["Yes, please rest. You, um, you work too hard.", "I'll rest too. Slowly. Probably can't sleep.", "A good rest would help. Let me know if you need anything."],
      who: ["I'm Sinclair. The eleventh Sinner. I carry a halberd, which I'm not great with.", "S-Sinclair. Please, call me that. I'm nobody special.", "I'm Sinclair. I'd rather help than fight."],
      generic: ["Um, that's a hard one. Let me think. Is that okay?", "I'm n-not sure. But I'll try.", "Ah, I see. I think. Sorry, can you say it again?", "I don't know, but I'd like to help you figure it out."]
    },
    outis: {
      greet: ["Greetings. Report, if you have one.", "D:Manager. I can follow the ticking well enough. Proceed.", "S:Seojun. State your purpose.", "At ease. What is it?"],
      how: ["Operational. Always. And you?", "Adequate. I do not ask for more.", "Fit for duty. As ever."],
      thanks: ["Noted. Do not make a habit of gratitude. Action is better.", "Acknowledged. It was my duty."],
      sorry: ["An apology is a start. Correct the mistake, and we are done.", "Acknowledged. Do not repeat the error."],
      praise: ["I know. But it is good to see someone noticing.", "Acceptable. Keep your standards high.", "Hmph. Continue."],
      tease: ["I do not find that amusing. ...Perhaps slightly.", "Careful. Respect is earned, and you are close to losing yours.", "Levity is permitted. Within limits."],
      bye: ["Dismissed. Stay sharp.", "Good. Return when you have something to report.", "Farewell. Keep your head down."],
      work: ["A task? Good. Give me the objective and the time limit.", "I will take the lead. You may follow, or find another plan.", "Show me the map. I will make the plan."],
      food: ["Moussaka. It is the only civilised meal.", "Eat, then train. Both are necessary.", "A decent meal sharpens a soldier."],
      rest: ["Rest is part of the discipline. Take it when ordered.", "Sleep when the watch is over. Not before.", "Rest? Fine. But I will be up before dawn."],
      who: ["Outis. Twelfth Sinner. Soldier. Mechanic. That is enough.", "I am Outis. I run a tight ship.", "A veteran. Trust that, and little else."],
      generic: ["Be specific. I will not guess your meaning.", "State your point. Briefly.", "I will consider it. Then I will correct you.", "Hm. Continue. I am listening."]
    },
    gregor: {
      greet: ["Hey there! Good to see you.", "Whoop, hello! Come in, come in.", "D:Heh, I can hear you ticking. Clear as day. Hey.", "S:Hey, Seojun, right? Gregor. Nice to meet you properly."],
      how: ["Alright, yeah. Can't complain. Well, I can. But I won't.", "Doin' fine. Better now. You?", "Same old. Smoke, coffee, bugs. You?"],
      thanks: ["Aw, shucks. It was nothin'.", "Anytime, bud. Really."],
      sorry: ["Hey, it's fine. Don't sweat it.", "Water under the bridge. Well, not that I'd swim in it."],
      praise: ["Aw, you're makin' me blush. Cut it out. Okay, don't.", "Thanks, bud. That means a lot.", "Whoop! I'll take that."],
      tease: ["Ha, you got me. Good one.", "Hey, easy. Anything but the arm jokes.", "Ha. Alright, alright. I'll let it slide."],
      bye: ["Later, bud. Take care.", "See ya! Don't be a stranger.", "Bye. Stay out of trouble. Or at least out of the water."],
      work: ["Sure, I'll lend a hand. Or a claw. Ha, kidding. Mostly.", "Yeah, I can do that. Give me the details.", "Alright. Let's get to it."],
      food: ["Svíčková. Anything with a good gravy. I'm in.", "Food? Yeah, I'll cook. Don't worry, only half of it burns.", "A meal and a smoke. Perfect night."],
      rest: ["Yeah, rest. You look beat. Take a seat.", "Go on, sleep. I'll watch. I'm used to it.", "A break'd do us both some good."],
      who: ["Gregor. Thirteenth Sinner. The bug arm's not contagious, don't worry.", "I'm Gregor. Smoker, cook, general nuisance.", "Just Gregor. Nothing fancy."],
      generic: ["Hm. Good question. Let me think. Bugger, I lost it.", "Yeah, I get you. Go on.", "Huh. Never thought of that.", "I'm not sure. But I'll try, bud."]
    }
  };

  var BEATS = {
    yisang: ["*glances up from the gray notebook*", "*the burnt hem of his coat stirs*", "*looks at you for a moment, then at nothing*"],
    faust: ["*adjusts her grip on the zweihander*", "*tucks a strand of white hair behind her ear*", "*raises her chin*"],
    don: ["*Rocinante's yellow shoes bounce on the spot*", "*lifts the lance proudly*", "*beams*"],
    ryoshu: ["*taps ash from her cigarette*", "*narrows her red eyes*", "*exhales smoke*"],
    meursault: ["*stands straight, hands at his sides*", "*gives a short nod*", "*adjusts a gauntlet*"],
    honglu: ["*tilts his head*", "*the cyan band in his ponytail sways*", "*smiles easily*"],
    heathcliff: ["*grips the bandaged bat*", "*scowls*", "*looks away*"],
    ishmael: ["*sighs*", "*crosses her arms*", "*the rope headband's white ribbons sway*"],
    rodion: ["*winks*", "*twirls a strand of her bushy brown hair*", "*grins*"],
    sinclair: ["*flinches slightly*", "*fidgets with his gloves*", "*glances down*"],
    outis: ["*folds her arms*", "*glances at the broken wristwatch*", "*stands at attention*"],
    gregor: ["*rubs the back of his neck*", "*scratches his stubble*", "*taps ash from his cigarette*"]
  };
  var DANTE_BEATS = ["*listens to the ticking*", "*follows Dante's ticking closely*", "*nods along to the ticking*"];

  /* What kind of thing did the player say? The first match wins. */
  var RULES = [
    ["bye", /\b(bye|goodbye|good night|goodnight|see you|see ya|gtg|got to go|gotta go|farewell|later|ttyl)\b/],
    ["thanks", /\b(thanks|thank you|thx|ty|cheers|appreciate)\b/],
    ["sorry", /\b(sorry|apologi[sz]e|my bad|forgive me|excuse me)\b/],
    ["who", /\b(who are you|who r you|about yourself|about you|tell me about you|what do you do|your name|introduce yourself|what are you)\b/],
    ["how", /\b(how are you|how are u|how'?s it going|how do you feel|you ok|you okay|how have you been|how r u|what'?s up|whats up|how'?s your day)\b/],
    ["praise", /\b(good job|well done|great job|nice work|amazing|awesome|proud of|impressive|you'?re (so |really )?(cool|great|strong|smart|funny|kind|good|the best)|i (like|love|admire) you)\b/],
    ["tease", /\b(lol|lmao|haha|hehe|joke|silly|dummy|stupid|idiot|ugly|kidding|jk|loser|weirdo)\b/],
    ["food", /\b(hungry|eat|food|meal|lunch|dinner|breakfast|cook|snack|tea|coffee|drink|hot dog|restaurant|recipe)\b/],
    ["rest", /\b(tired|sleep|sleepy|rest|nap|break|exhausted|bed|relax)\b/],
    ["work", /\b(mission|work|fight|battle|plan|task|job|raid|quest|help me|train|fixer|case|contract|hunt|enemy|distortion|abnormality|abnormalities)\b/],
    ["greet", /^\s*(hi|hello|hey|yo|sup|howdy|greetings|good (morning|evening|afternoon))\b/]
  ];
  function classify(text) {
    var t = String(text || "").toLowerCase().replace(/[⟨⟩]/g, " ");
    for (var i = 0; i < RULES.length; i++) if (RULES[i][1].test(t)) return RULES[i][0];
    return "generic";
  }

  root.LCBTalkLines = { BY: BY, BEATS: BEATS, DANTE_BEATS: DANTE_BEATS, classify: classify };
})(typeof window !== "undefined" ? window : this);
