// Banter lines that already have recorded takes, frozen in the order they were read.
// (The voice files are numbered by position, so these lists must never be edited or reordered.)
// New banter goes in banter.ts and plays as captions until it's recorded in a new batch.
import type { VoiceBatch } from './voices';

export const VOICED_BANTER: VoiceBatch[] = [
 {
  "id": "zv-dry",
  "who": "",
  "lines": [
   "Do you like my sweater? Nana knitted it!",
   "Would you like a free personality test?",
   "Have you heard the good news?",
   "Babe! Babe! I'm gonna make you a STAR!",
   "Let's do lunch!",
   "Ticket, sir?",
   "Hey Santa! You hiring for the roofs?",
   "Hark the herald angels... BRAAAINS!",
   "Your membership expired, Santa!"
  ],
  "whos": [
   "SWEATER GUY",
   "PAMPHLET GUY",
   "BIKE MISSIONARY",
   "PRODUCER",
   "PRODUCER",
   "VALET",
   "DAY LABORER",
   "CHOIR SINGER",
   "GYM STAFF"
  ]
 },
 {
  "id": "zv-rasp",
  "who": "",
  "lines": [
   "The collection plate is coming around...",
   "Yo Santa, where my chain at?",
   "You're not on the list.",
   "You lost, Santa?",
   "Wrong neighborhood, Santa.",
   "You wanna race, Santa?"
  ],
  "whos": [
   "CHURCHGOER",
   "RAPPER",
   "BOUNCER",
   "RED BOMBER",
   "BLUE VEST",
   "LOWRIDER"
  ]
 },
 {
  "id": "zv-bro",
  "who": "",
  "lines": [
   "Santa! Are you the DJ?",
   "Is the after-party at your place, Daddy?",
   "Bro! Santa bro! Shots! SHOTS!",
   "Dude, you're dressed as me!",
   "Are you ready to ROCK, West Hollywood?!",
   "Christmas is so mainstream.",
   "No running on the pool deck!",
   "Ball's in your court, old man!",
   "CANNONBALL!",
   "Santa! Do you even lift?",
   "Spot me, Santa!"
  ],
  "whos": [
   "CLUB KID",
   "CLUB KID",
   "SANTACON SANTA",
   "SANTACON SANTA",
   "HAIR BAND SINGER",
   "ALT KID",
   "LIFEGUARD",
   "BALLER",
   "SWIMMER",
   "GYM REGULAR",
   "GYM REGULAR"
  ]
 },
 {
  "id": "zv-fab",
  "who": "",
  "lines": [
   "Nice boots, Santa. Real leather?",
   "OwO, Santa... what's in the sack?",
   "Yasss, Santa! SERVE!"
  ],
  "whos": [
   "LEATHER DADDY",
   "FURRY",
   "PARTYGOER"
  ]
 },
 {
  "id": "zv-queen",
  "who": "",
  "lines": [
   "Is that a candy cane, or are you just happy to see me?",
   "Honey, that suit is NOT giving.",
   "Sashay over here, big boy!"
  ],
  "whos": [
   "DRAG QUEEN",
   "DRAG QUEEN",
   "DRAG QUEEN"
  ]
 },
 {
  "id": "zv-karen",
  "who": "",
  "lines": [
   "I need to speak to your manager!",
   "This is NOT the venti I ordered!",
   "Would you like a gift receipt?"
  ],
  "whos": [
   "PUMPKIN SPICE MOM",
   "PUMPKIN SPICE MOM",
   "GIFT WRAPPER"
  ]
 },
 {
  "id": "zv-teen",
  "who": "",
  "lines": [
   "Ew. Santa's, like, literally so old.",
   "Hi besties! I'm here with SANTA!",
   "Smash that like button!",
   "Ugh, I just did my hair!"
  ],
  "whos": [
   "MALL TEEN",
   "INFLUENCER",
   "INFLUENCER",
   "SWIMMER"
  ]
 },
 {
  "id": "zv-auntie",
  "who": "",
  "lines": [
   "Have you accepted brains into your heart?",
   "Hurry up and buy!",
   "No free samples!"
  ],
  "whos": [
   "CHURCH LADY",
   "STORE OWNER",
   "STORE OWNER"
  ]
 },
 {
  "id": "zv-biker",
  "who": "",
  "lines": [
   "Nice sled, grandpa. What's under the hood?"
  ],
  "whos": [
   "BIKER"
  ]
 },
 {
  "id": "santa-replies-a",
  "who": "SANTA",
  "lines": [
   "Yeah. And this is the drop.",
   "After-party is in the ground, sweetie.",
   "It's a shotgun, Miss Thing. But thank you.",
   "It's giving buckshot.",
   "Shantay, you DECAY.",
   "Real reindeer. Don't tell Rudolph.",
   "Coming right up, bro.",
   "I AM you. That's the {beep} problem.",
   "I've accepted buckshot into yours.",
   "Here's my donation.",
   "And still alive. Unlike you, sport.",
   "He's dead, Karen. Everybody's dead.",
   "Neither was this.",
   "It's hideous. Hold still, I'll add some red.",
   "Sure. Question one: duck.",
   "Yep. The shotgun's loaded.",
   "Santa does NOT do collabs.",
   "Smashing it now.",
   "Encore cancelled, Aqua Net.",
   "Under the tree. Next to your career.",
   "Already am one, babe. Top of the tree.",
   "You ARE lunch."
  ]
 },
 {
  "id": "santa-replies-b",
  "who": "SANTA",
  "lines": [
   "So is buckshot.",
   "Not you. Never you, Fluffy.",
   "You parked my sleigh in a fire, pal. No tip.",
   "No receipts. No returns.",
   "Who's running? I'm shooting.",
   "I MAKE the list, pal.",
   "Nothing but net.",
   "SHOTGUN SHELL!",
   "Swim cap's not gonna save you, sweetheart.",
   "Serving buckshot. Extra hot.",
   "Eight reindeer and a grudge.",
   "Sorry, pal. Union reindeer.",
   "Just browsing.",
   "Free sample of buckshot.",
   "Nope. Just delivering.",
   "Every neighborhood's mine tonight.",
   "My ride is on fire. You win.",
   "Hit the high note.",
   "I'll lift this giant red sack right up your pumpernickel.",
   "Spotted. Right between the eyes.",
   "So did you, pal."
  ]
 }
];
