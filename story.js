/* =========================================================
   STORY: "Soren and the Island That Dreams"
   Edit this file to change the words. No game rules here.

   Line:   ["who", "words", "mood", { exit: "vell", fx: "shake" }]
   Moods:  happy surprise angry sad think shy sweat determined sleepy
   Effects (fx): shake flash quake chime
   In the words, *stars* make a phrase glow.

   Scene:  bg, weather, chapter, lines, then ONE of:
           choices | next | check | ending
   Conditions: needs (all of these flags), not (none of these),
               count + min (at least "min" of the flags in "count")
   ========================================================= */

const CHARACTERS = {
  narrator: { name: "",             color: "#ffffff" },
  kai:      { name: "Captain Soren",  color: "#157a7e", image: "kai.png",  mouth: "kai-mouth.png",  side: "left" },
  pia:      { name: "Coral",          color: "#2a9d8f", image: "pia.png",  mouth: "pia-mouth.png",  side: "right" },
  gus:      { name: "Old Gus",      color: "#b7791f", image: "gus.png",  mouth: "gus-mouth.png",  side: "right" },
  vell:     { name: "Captain Cael", color: "#6a4c93", image: "vell.png", mouth: "vell-mouth.png", side: "right" }
};

// Messages shown when something important is remembered
const FLAG_MESSAGES = {
  pia_trust:  "Coral trusts you.",
  vell_trust: "Cael trusts you.",
  gus_ally:   "Gus will stand with you.",
  ledger:     "Found: the Anchor Ledger",
  lullaby:    "Learned: the Island's Lullaby",
  sketch:     "Found: a sketch of two children",
  siblings:   "Coral remembers her brother.",
  rattled:    "The island is restless..."
};

const START_SCENE = "arrival";

const PROLOGUE = [
  "Far past the last charted reef lies Somnora, a harbor town where it is always almost morning.",
  "Each night, a silver fog climbs the streets. Each dawn, someone's name is gone.",
  "And when nobody can say your name… *you begin to disappear.*"
];

const PLACES = ["seen_light", "seen_deep", "seen_wreck"];

const STORY = {
  /* ===== CHAPTER 1 ===== */
  arrival: {
    chapter: "Chapter 1: The Town of Missing Names",
    bg: "town", weather: "fog",
    lines: [
      ["narrator", "A small boat drifts into a harbor lit by hundreds of paper lanterns."],
      ["kai", "Mmm… five more minutes… *WHOA.* Why's the ground warm?", "surprise"],
      ["pia", "C… O… R… A… L. C, O, R, A, L. Don't stop. Don't stop writing.", "sweat"],
      ["kai", "Why are you writing on your own arm?", "think"],
      ["pia", "The fog takes names. Yesterday it took the baker. This morning his wife asked who left all that bread.", "sad"],
      ["pia", "And just now… for a whole minute… I couldn't remember mine.", "sad"],
      ["narrator", "The fog curls around her ankles. Her fingers turn faint, like a drawing left in the sun."]
    ],
    choices: [
      { text: "Write “Coral” on your own arm, right beside “Soren.”", next: "writeName", set: ["pia_trust"] },
      { text: "Punch the fog right in its foggy face!", next: "punchFog" },
      { text: "Ask who in town remembers the most.", next: "askKeeper" },
      { text: "This ground is so warm… take a little nap.", next: "endNap" }
    ]
  },
  writeName: {
    bg: "town", weather: "fog",
    lines: [
      ["kai", "There. Now I've got a copy. If you forget, just read my arm.", "happy"],
      ["pia", "You've known me for two minutes.", "surprise"],
      ["kai", "Then that's two minutes you can't disappear from.", "determined"],
      ["narrator", "The color rushes back into Coral's hand."],
      ["pia", "…Thank you, Soren.", "shy"]
    ],
    next: "meetVell"
  },
  punchFog: {
    bg: "town", weather: "fog",
    lines: [
      ["kai", "Hey, fog! Give those names back!", "angry", { fx: "shake" }],
      ["narrator", "His fist swings through nothing. He spins twice and lands in a stack of empty baskets.", null, { fx: "quake" }],
      ["pia", "…Did you win?", "think"],
      ["kai", "It ran away a little.", "sweat"],
      ["pia", "Strangest thing I've seen all week. I'll remember *that*, at least.", "happy"]
    ],
    next: "meetVell"
  },
  askKeeper: {
    bg: "town", weather: "fog",
    lines: [
      ["pia", "That would be Gus, up at the lighthouse. He's the only one who never forgets.", "think"],
      ["kai", "Never? Not even once?", "surprise"],
      ["pia", "Not even once. People think it's a gift.", null],
      ["kai", "You don't?", "think"],
      ["pia", "He never looks happy about it.", "sad"]
    ],
    next: "meetVell"
  },

  meetVell: {
    bg: "docks", weather: "fog",
    lines: [
      ["narrator", "At the end of the docks, a young man is scooping fog into glass jars. Townsfolk walk right past him."],
      ["kai", "Hey! You with the jars!", "happy"],
      ["vell", "…You can see me?", "surprise"],
      ["pia", "Soren, who are you talking to? Oh! There's someone there. How did I miss him?", "surprise"],
      ["vell", "Everyone misses me. I'm Cael. Captain of a ship with no crew who remembers boarding it.", "sad"],
      ["vell", "These jars hold names. And I need one more night before anyone smashes them.", "determined"],
      ["narrator", "Inside the nearest jar, a tiny silver voice whispers: *“Baker… Tomas the baker…”*", null, { fx: "chime" }]
    ],
    choices: [
      { text: "“Tell us everything. We're listening.”", next: "vellListen", set: ["vell_trust"] },
      { text: "Split your last rice ball with him.", next: "vellFood", set: ["vell_trust"] },
      { text: "Snatch a jar. Those names aren't his!", next: "vellFight", set: ["vell_hostile"] }
    ]
  },
  vellListen: {
    bg: "docks", weather: "fog",
    lines: [
      ["vell", "Nobody's asked me that in… I don't know how long.", "surprise"],
      ["vell", "The fog doesn't eat names. It *carries* them somewhere under the island. I catch what I can on the way.", "think"],
      ["kai", "So you've been saving people who don't even know you exist?", "surprise"],
      ["vell", "Someone should.", "shy"]
    ],
    next: "hubIntro"
  },
  vellFood: {
    bg: "docks", weather: "fireflies",
    lines: [
      ["kai", "Here. You look like nobody's fed you in ages.", "happy"],
      ["vell", "Nobody remembers to.", "sad"],
      ["narrator", "Cael eats very slowly, as if he wants to remember every grain."],
      ["vell", "…All right, Captain. You get the truth. The fog carries names somewhere under this island.", "happy"]
    ],
    next: "hubIntro"
  },
  vellFight: {
    bg: "docks", weather: "fog",
    lines: [
      ["kai", "Hand those over!", "angry"],
      ["vell", "No, wait!", "surprise"],
      ["narrator", "The jar slips and shatters. Silver fog bursts out and rushes down between the planks.", null, { fx: "flash" }],
      ["vell", "That was the schoolteacher. Do you know how long it took to catch her?", "angry"],
      ["vell", "Stay away from me.", "angry", { exit: "vell" }]
    ],
    next: "hubIntro"
  },

  /* ===== CHAPTER 2 ===== */
  hubIntro: {
    chapter: "Chapter 2: Before the Fog Night",
    bg: "town", weather: "fireflies",
    lines: [
      ["narrator", "A deep groan rolls under the streets. Every lantern in Somnora swings at once.", null, { fx: "quake" }],
      ["pia", "Tonight is the Fog Night, when it rises higher than the rooftops. We have time to search *two places*.", "determined"],
      ["kai", "Then let's pick good ones.", "determined"]
    ],
    next: "hubRoute"
  },
  // Sends you to the map, to Cael's shortcut, or to the finale
  hubRoute: {
    bg: "town",
    check: [
      { count: PLACES, min: 3, go: "fogNight" },
      { count: PLACES, min: 2, needs: ["vell_trust"], go: "shortcut" },
      { count: PLACES, min: 2, go: "fogNight" },
      { go: "hub" }
    ]
  },
  hub: {
    bg: "town", weather: "fireflies",
    lines: [["pia", "Where should we search?", "think"]],
    choices: [
      { text: "The lighthouse, where Gus keeps watch", next: "light1", not: ["seen_light"] },
      { text: "The hollow caves beneath the town", next: "deep1", not: ["seen_deep"] },
      { text: "The old map house on the broken reef", next: "wreck1", not: ["seen_wreck"] }
    ]
  },
  shortcut: {
    bg: "docks", weather: "stars",
    lines: [
      ["vell", "You're out of time on foot. But nobody's watching the water I sail.", "think"],
      ["vell", "My ship can get you to one more place. If you want.", "shy"],
      ["kai", "A secret shortcut? You're the best!", "happy"]
    ],
    choices: [
      { text: "Sail to the lighthouse.", next: "light1", not: ["seen_light"] },
      { text: "Sail to the hollow caves.", next: "deep1", not: ["seen_deep"] },
      { text: "Sail to the old map house.", next: "wreck1", not: ["seen_wreck"] },
      { text: "No more searching. Head to the Great Anchor.", next: "fogNight" }
    ]
  },

  /* ----- The lighthouse ----- */
  light1: {
    bg: "lighthouse", weather: "stars", gain: ["seen_light"],
    lines: [
      ["narrator", "The lighthouse lamp is dark. A man sits beneath it, polishing an enormous iron chain link."],
      ["gus", "Visitors. Don't bother telling me your names. I won't be able to forget them.", "sleepy"],
      ["kai", "You're *Old* Gus? You don't look that old.", "think"],
      ["gus", "I stopped getting older the night I stopped forgetting. That was a very long time ago.", "sad"],
      ["narrator", "A thick book lies open: THE ANCHOR LEDGER. Coral reads a line, then reads it again.", null, { fx: "chime" }],
      ["pia", "“Seven anchors driven into her back. May she never wake.” …Signed by Gus.", "surprise"],
      ["kai", "*Her* back? Whose back?", "surprise"],
      ["gus", "Somnora isn't an island, lad. She's a sea turtle older than any map. And she's asleep because I pinned her down.", "sad", { fx: "quake" }],
      ["gus", "When she moved, the waves nearly drowned the town. I was frightened. So I chained her.", "sad"],
      ["gus", "She can't wake, so her dream has nowhere to go. It leaks out as fog, searching for someone to remember her name.", "sad"]
    ],
    gainAfter: ["ledger"],
    choices: [
      { text: "“You were scared. Help us fix it now.”", next: "gusForgive", set: ["gus_ally"] },
      { text: "“This is all your fault!”", next: "gusBlame" }
    ]
  },
  gusForgive: {
    bg: "lighthouse", weather: "fireflies",
    lines: [
      ["gus", "…After all that, you'd still ask for my help?", "surprise"],
      ["kai", "You made the chains. So you know how they work.", "happy"],
      ["gus", "Ha. Forty years of guilt, and a boy turns it into a job.", "happy"],
      ["gus", "Very well. When you reach the Great Anchor, I'll be there with the keys.", "determined"]
    ],
    next: "hubRoute"
  },
  gusBlame: {
    bg: "lighthouse", weather: "fog",
    lines: [
      ["kai", "People are disappearing because of you!", "angry", { fx: "shake" }],
      ["gus", "Do you think I don't count them? I remember *every single one.*", "angry"],
      ["narrator", "Gus turns his back. The conversation is over."],
      ["pia", "We learned the truth, Soren. But I don't think he'll help us.", "sad"]
    ],
    next: "hubRoute"
  },

  /* ----- The hollow caves ----- */
  deep1: {
    bg: "deep", weather: "bubbles", gain: ["seen_deep"],
    lines: [
      ["narrator", "Stairs spiral down into blue darkness. The walls are ridged like a gigantic shell."],
      ["pia", "These aren't rocks. They're growing in rings, like… like a living thing.", "surprise"],
      ["narrator", "THOOM. A long silence. THOOM.", null, { fx: "quake" }],
      ["kai", "That's a heartbeat.", "surprise"],
      ["narrator", "A huge iron chain runs across the cavern. Past it, an eyelid as wide as a ship trembles in sleep."],
      ["pia", "She's dreaming. And she's making a sound.", "think"]
    ],
    choices: [
      { text: "Sit still and listen to her.", next: "deepListen" },
      { text: "Yank that chain loose right now!", next: "deepPull", set: ["rattled"] }
    ]
  },
  deepListen: {
    bg: "deep", weather: "bubbles",
    lines: [
      ["narrator", "Soren sits down. For once in his life, he doesn't say a word."],
      ["narrator", "Slowly, the groaning becomes a tune: *five soft notes, rising and falling.*", null, { fx: "chime" }],
      ["pia", "It's a lullaby. She's singing it to herself so she won't be scared.", "sad"],
      ["kai", "Hm hm hmm, hm hmm… Got it!", "happy"]
    ],
    gain: ["lullaby"],
    next: "hubRoute"
  },
  deepPull: {
    bg: "deep", weather: "embers",
    lines: [
      ["kai", "Hold on, big lady! I'll get you loose!", "determined"],
      ["narrator", "The chain screeches. The eyelid twitches, and the whole cavern bucks like a ship in a storm.", null, { fx: "quake" }],
      ["pia", "RUN!", "surprise", { fx: "shake" }],
      ["kai", "Okay! Bad timing! Sorry!", "sweat"]
    ],
    next: "hubRoute"
  },

  /* ----- The map house ----- */
  wreck1: {
    bg: "wreck", weather: "rain", gain: ["seen_wreck"],
    lines: [
      ["narrator", "The map house leans on the reef like a beached ship. Rain drums through its broken roof."],
      ["pia", "I think… I used to draw here. Why would I forget that?", "think"],
      ["narrator", "Soren finds a sketchbook. One page shows two children sharing one oversized hat.", null, { fx: "chime" }],
      ["narrator", "Beneath it, in careful letters: *“Me and my brother C—”* The rest has faded."],
      ["kai", "That boy has the same eyes as the jar guy.", "surprise"]
    ],
    gainAfter: ["sketch"],
    choices: [
      { text: "Show Coral the page and stay beside her.", next: "wreckShow" },
      { text: "Hide the page. It might hurt her too much.", next: "wreckHide" }
    ]
  },
  wreckShow: {
    bg: "wreck", weather: "rain",
    lines: [["pia", "What is it? You've gone all quiet.", "think"]],
    check: [
      { needs: ["pia_trust"], go: "wreckRemember" },
      { go: "wreckDoubt" }
    ]
  },
  wreckRemember: {
    bg: "wreck", weather: "petals",
    lines: [
      ["kai", "It's something big. You can look when you're ready. I'm not going anywhere.", "determined"],
      ["pia", "You kept my name on your arm. All right. Show me.", "determined"],
      ["narrator", "Coral stares at the page. A drop lands on it, and it isn't rain."],
      ["pia", "He let me wear the hat. He always let me wear the hat.", "sad", { fx: "flash" }],
      ["pia", "I have a brother. His name is *Cael.*", "surprise", { fx: "chime" }]
    ],
    gain: ["siblings"],
    next: "hubRoute"
  },
  wreckDoubt: {
    bg: "wreck", weather: "rain",
    lines: [
      ["pia", "Why would I trust a drawing, or someone I barely know? The fog plays tricks.", "angry"],
      ["narrator", "She shuts the book. The memory slips away before she can catch it."],
      ["kai", "Okay. I'll hold on to it for you.", "sad"]
    ],
    next: "hubRoute"
  },
  wreckHide: {
    bg: "wreck", weather: "rain",
    lines: [
      ["kai", "Nothing! Just a drawing of… a very good crab.", "sweat"],
      ["pia", "You're a terrible liar.", "think"],
      ["narrator", "Soren tucks the page into his sash. Some memories will have to wait."]
    ],
    next: "hubRoute"
  },

  /* ===== CHAPTER 3 ===== */
  fogNight: {
    chapter: "Chapter 3: The Great Anchor",
    bg: "anchor", weather: "storm",
    lines: [
      ["narrator", "The Fog Night arrives. Silver waves of mist swallow the rooftops.", null, { fx: "flash" }],
      ["narrator", "At the edge of town stands the Great Anchor, its chain plunging deep into the sea."],
      ["pia", "Soren, my hands are fading again.", "sweat"],
      ["narrator", "The island heaves. Somewhere below, something enormous begins to open its eyes.", null, { fx: "quake" }]
    ],
    next: "allyGus"
  },
  allyGus: {
    bg: "anchor", weather: "storm",
    check: [
      { needs: ["gus_ally"], go: "gusArrives" },
      { go: "allyVell" }
    ]
  },
  gusArrives: {
    bg: "anchor", weather: "storm",
    lines: [
      ["gus", "Told you I'd come. Seven keys, seven locks. Say the word, Captain.", "determined"]
    ],
    next: "allyVell"
  },
  allyVell: {
    bg: "anchor", weather: "storm",
    check: [
      { needs: ["vell_trust", "siblings"], go: "reunion" },
      { needs: ["vell_trust"], go: "vellArrives" },
      { go: "decide" }
    ]
  },
  vellArrives: {
    bg: "anchor", weather: "storm",
    lines: [
      ["vell", "I brought my lantern. Anyone who carries it can walk into her dream. They might not walk out.", "determined"]
    ],
    next: "decide"
  },
  reunion: {
    bg: "anchor", weather: "petals",
    lines: [
      ["vell", "I brought my lantern. It can lead someone into her dream.", "determined"],
      ["pia", "Cael. You still owe me a turn with that hat.", "happy", { fx: "chime" }],
      ["vell", "…You remember?", "surprise"],
      ["pia", "I remember my brother.", "sad"],
      ["narrator", "For the first time in years, Cael casts a shadow."]
    ],
    next: "decide"
  },
  decide: {
    bg: "anchor", weather: "storm",
    lines: [
      ["narrator", "The great eye is opening. There's only time to do *one thing.*", null, { fx: "quake" }],
      ["kai", "All right. Here's the plan.", "determined"]
    ],
    choices: [
      { text: "Smash every chain at once!", next: "tryBreak" },
      { text: "Hammer the anchors deeper.", next: "endQuiet" },
      { text: "Sail away with Coral before dawn.", next: "endAway" },
      { text: "Offer the dream your own name.", next: "endNameless" },
      { text: "Trust Cael to carry his lantern into the dream.", next: "tryLantern", needs: ["vell_trust"] },
      { text: "Sing the island's lullaby.", next: "endLullaby", needs: ["lullaby"] },
      { text: "✦ Wake her gently, and call every name together.", next: "endAwake",
        needs: ["lullaby", "gus_ally", "siblings", "vell_trust"], secret: true }
    ]
  },
  tryBreak: {
    bg: "anchor", weather: "embers",
    lines: [["kai", "Nobody should be chained up. Not even an island!", "angry", { fx: "shake" }]],
    check: [
      { needs: ["gus_ally"], not: ["rattled"], go: "endSail" },
      { go: "endFlood" }
    ]
  },
  tryLantern: {
    bg: "anchor", weather: "fireflies",
    lines: [["narrator", "Cael lifts the lantern. Its light opens a silver road into the fog."]],
    check: [
      { needs: ["siblings"], go: "endBrother" },
      { go: "endKeeper" }
    ]
  },

  /* ===== ENDINGS ===== */
  endNap: {
    bg: "town", weather: "fog",
    lines: [
      ["kai", "Just a quick one… zzz…", "sleepy"],
      ["narrator", "Soren wakes up with a very long beard of moss. Nobody remembers him. He doesn't remember why he came."]
    ],
    ending: { title: "The Very Long Nap", tone: "bad", summary: "Some adventures don't wait for you to wake up." }
  },
  endFlood: {
    bg: "flood", weather: "storm",
    lines: [
      ["narrator", "The chains tear free all at once. The startled giant lurches, and the sea rushes into the streets.", null, { fx: "quake" }],
      ["pia", "Everyone to the boats! Hurry!", "sweat"],
      ["narrator", "Every boat gets away. From the water, the townsfolk watch Somnora sink into the dark."]
    ],
    ending: { title: "Somnora Beneath the Waves", tone: "bad", summary: "Hint: chains need someone who knows their keys, and a calm sleeper." }
  },
  endQuiet: {
    bg: "town", weather: "fog",
    lines: [
      ["narrator", "The anchors bite deeper. The shaking stops, and the great eye slides shut."],
      ["pia", "We're safe. So why does it feel like we lost?", "sad"],
      ["narrator", "The next night, the fog returns. Coral starts writing on her arm again."]
    ],
    ending: { title: "The Quiet Harbor", tone: "bitter", summary: "The town is safe tonight, but nothing has been healed." }
  },
  endAway: {
    bg: "ocean", weather: "stars",
    lines: [
      ["narrator", "Their little boat slips beyond the fog. Color floods back into Coral's hands."],
      ["pia", "I remember my name. But I keep looking back, as if I've left someone behind.", "sad"],
      ["kai", "Then one day we'll go back for them.", "determined"]
    ],
    ending: { title: "Charted Elsewhere", tone: "bitter", summary: "Two names were saved. A whole town was left to the fog." }
  },
  endNameless: {
    bg: "dawn", weather: "petals",
    lines: [
      ["kai", "Hey, big lady! You want a name to hold on to? Take mine!", "happy"],
      ["narrator", "The fog wraps around him, then lets everyone else's names fall like silver rain.", null, { fx: "flash" }],
      ["pia", "There's a name written on my arm. “Soren.” …I don't know who that is. Why am I crying?", "sad"],
      ["narrator", "A cheerful stranger sails out at sunrise, hungry, and somehow very proud."]
    ],
    ending: { title: "The Captain With No Name", tone: "bitter", summary: "He saved them all, and not one of them will remember." }
  },
  endKeeper: {
    bg: "dawn", weather: "fireflies",
    lines: [
      ["vell", "Someone has to stay with her so she isn't alone. I'm good at being unnoticed.", "sad"],
      ["kai", "I'll notice. Every single time.", "determined"],
      ["narrator", "Cael walks into the light. By sunrise every stolen name is home, except the keeper's."]
    ],
    ending: { title: "Keeper of the Dream", tone: "bitter", summary: "Hint: someone else may have a reason to call him back." }
  },
  endBrother: {
    bg: "dawn", weather: "petals",
    lines: [
      ["narrator", "Cael walks into the dream, and the silver road starts closing behind him."],
      ["pia", "*CAEL!* You come back right now! I know your name, and I'm not letting go of it!", "angry", { fx: "shake" }],
      ["narrator", "A hand reaches out of the fog. Coral grabs it with both of hers.", null, { fx: "flash" }],
      ["vell", "You're really loud.", "happy"],
      ["pia", "Get used to it.", "happy"]
    ],
    ending: { title: "Called Home", tone: "good", summary: "The names return, and so does a brother. But the giant still sleeps in chains." }
  },
  endSail: {
    bg: "dawn", weather: "petals",
    lines: [
      ["gus", "Gently now. First lock. Second. And I'm sorry, old girl.", "sad"],
      ["narrator", "The chains slip away one by one. The great turtle lifts her head into her first sunrise in forty years."],
      ["narrator", "She begins to swim, carrying the whole town on her back."],
      ["kai", "Our island's *sailing!* Best ship ever!", "happy"]
    ],
    ending: { title: "The Sailing Island", tone: "good", summary: "Somnora is free to wander. Some faded names still haven't found their way back." }
  },
  endLullaby: {
    bg: "dawn", weather: "stars",
    lines: [
      ["kai", "Hm hm hmm, hm hmm…", "shy"],
      ["narrator", "Five soft notes drift down into the deep. The giant sighs, and the fog gives back what it carried.", null, { fx: "chime" }],
      ["pia", "Everyone's coming back! But she's still chained down there.", "think"],
      ["kai", "Then we'll sing until we find a way to free her.", "determined"]
    ],
    ending: { title: "Five Soft Notes", tone: "good", summary: "Peace returns, for as long as someone keeps singing. Could there be more?" }
  },
  endAwake: {
    bg: "awake", weather: "petals",
    lines: [
      ["kai", "She isn't a monster, and she isn't just an island. She's someone who got forgotten.", "determined"],
      ["gus", "I knew her name once. I buried it with the first anchor. It's *Honu.*", "sad", { fx: "chime" }],
      ["narrator", "Soren hums the five notes. Gus turns the seven keys, gently, one for each rise and fall."],
      ["vell", "Tomas the baker. Teacher Lina. Little Sol from the corner house.", "determined"],
      ["narrator", "Cael opens every jar. Coral takes her brother's hand and calls out names beside him."],
      ["pia", "Honu! We remember you!", "happy", { fx: "flash" }],
      ["narrator", "The great turtle opens her eyes. Instead of a wave, there is only a long, happy breath.", null, { fx: "chime" }],
      ["narrator", "Every name comes home. The fog turns into morning, the first real one in forty years."],
      ["gus", "Would you look at that. I think I just got a day older.", "happy"],
      ["vell", "People keep saying hello to me. What do I do?", "shy"],
      ["pia", "Say hello back. And then it's my turn with the hat.", "happy"],
      ["kai", "Great! Now who's hungry?", "happy"]
    ],
    ending: { title: "Every Name, Awake", tone: "secret", summary: "The secret best ending. Nobody is forgotten, and nobody is chained." }
  }
};

if (typeof module !== "undefined") module.exports = { CHARACTERS, FLAG_MESSAGES, START_SCENE, PROLOGUE, STORY };
