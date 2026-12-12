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
 },
{
 "id": "santa-recog-a",
 "who": "SANTA",
 "lines": [
  "Wait... little Tyler? I still owe him a scooter from '09. Sorry, Tyler.",
  "Oh no. Miss Tinsel Tits? I LOVED her brunch show. Sorry, Mama.",
  "Was that Kevin from accounting? He's been on the naughty list since the office party.",
  "Mrs. Higgins. Fruitcake every year. I am so sorry about all the fruitcake.",
  "Oh, poor Becky... sorry about the Little Miss Pris make-up set. Misdelivered. Maybe this never would've happened to you...",
  "Linda? I gave your kids coal ONE year. One!",
  "Gary... your nana mailed ME that sweater, to deliver. I did. This is on me, Gary.",
  "Elder Johnson. Nice list, eleven years running. That one hurt.",
  "Kayla asked for a ring light every Christmas since 2015. I gave her one. I created this.",
  "Marty asked for an Oscar every single year. Finally got a statue. Headstone.",
  "Dylan asked for a 'fursuit' in 2012. I thought it was a typo. Sent a fur coat. Sorry, Dylan."
 ]
},
{
 "id": "santa-recog-b",
 "who": "SANTA",
 "lines": [
  "Hector? He parked the sleigh in '98 and didn't scratch it. {beep} it, Hector.",
  "Jasmine! I owe that girl a hoop. Left it on a roof in Encino.",
  "Little Kevin asked for floaties. I brought socks. And look at him now.",
  "Miguel! He fixed my chimney in '04. Best roof in L.A. I'm so sorry, Miguel.",
  "Mrs. Park sold me batteries every Christmas Eve for thirty years. Oh, {beep}.",
  "Brenda asked for a ThighMaster in 1992. I gave her a gym membership. Look what I started.",
  "Oh no. I gave that one her first headshot. The 8 by 10 kind.",
  "Was that Darrell? I got him the jumpsuit in 1987. ...The King has left the building.",
  "Was that Crystal? She asked for a pony in '79. I got her the boots instead. Explains a lot.",
  "Sharon. Every year she wrote 'Dear Santa, just some peace and quiet.' ...You got it, Sharon."
 ]
},
{
 "id": "z2-bro",
 "who": "",
 "lines": [
  "Santa! Show us your North Pole!",
  "Who ate all the cookies, fatso?",
  "How do you even fit down a chimney?"
 ],
 "whos": [
  "CLUB KID",
  "SANTACON SANTA",
  "GYM REGULAR"
 ]
},
{
 "id": "z2-queen",
 "who": "",
 "lines": [
  "Hey Santa, why's your sack so big?"
 ],
 "whos": [
  "DRAG QUEEN"
 ]
},
{
 "id": "z2-fab",
 "who": "",
 "lines": [
  "I've been VERY naughty, Santa.",
  "Wanna jingle my bells, Santa?",
  "Santa! Can I sit on your lap?"
 ],
 "whos": [
  "LEATHER DADDY",
  "FURRY",
  "PARTYGOER"
 ]
},
{
 "id": "z2-karen",
 "who": "",
 "lines": [
  "Is it true you do it all in one night?",
  "Free sample? Cheese on a stick!",
  "Santa! Rudolph says hi!",
  "Do you like my sweater? It LIGHTS UP!"
 ],
 "whos": [
  "PUMPKIN SPICE MOM",
  "SAMPLES LADY",
  "REINDEER MOM",
  "REINDEER MOM"
 ]
},
{
 "id": "z2-teen",
 "who": "",
 "lines": [
  "What's in the sack, Santa? Asking for my followers."
 ],
 "whos": [
  "INFLUENCER"
 ]
},
{
 "id": "z2-rasp",
 "who": "",
 "lines": [
  "Nice package, Santa.",
  "Hey Santa! Wanna trade rides?",
  "Thank you... thank you very much.",
  "Ain't nothin' but a reindeer, baby!"
 ],
 "whos": [
  "BOUNCER",
  "CART GUY",
  "THE KING",
  "THE KING"
 ]
},
{
 "id": "z2-dry",
 "who": "",
 "lines": [
  "Repent! The end is nigh!",
  "Santa is just Satan, misspelled!",
  "Halt! Mall's closed, sir!",
  "I'm gonna need to see a receipt."
 ],
 "whos": [
  "BIBLE THUMPER",
  "BIBLE THUMPER",
  "MALL COP",
  "MALL COP"
 ]
},
{
 "id": "z2-diva",
 "who": "",
 "lines": [
  "Do you know who I USED to be?",
  "I was on a SITCOM!",
  "Hey Santa... wanna unwrap something?",
  "Big sleigh, big man... compensating?"
 ],
 "whos": [
  "FORMER STAR",
  "FORMER STAR",
  "BOMBSHELL",
  "BOMBSHELL"
 ]
},
{
 "id": "santa-replies-c",
 "who": "SANTA",
 "lines": [
  "It's cold out, pal. Shrinkage.",
  "Your mom. And she brought the milk.",
  "Same way I fit in these pants. Prayer.",
  "Because I only come once a year... Mindy!",
  "Get in line, sweetheart. It's a long list.",
  "Not with these hands. They've been in chimneys.",
  "Lap's closed, sweetie. Liability.",
  "Every house on Earth, honey. I've got stamina.",
  "Sample THIS.",
  "Rudolph and I are NOT speaking.",
  "So will you.",
  "Nuts. Roasted ones. Mind your business.",
  "Signature required.",
  "Mine's on fire. Yours has a wobbly wheel. Pass.",
  "You're welcome. Very much.",
  "And this is a shotgun, baby.",
  "Nigh? It's HERE, pal.",
  "And you're just dead, spelled right.",
  "So is your casket.",
  "Receipt's in the chamber.",
  "Nope. And neither will anyone else.",
  "Now you're in a horror movie, sweetheart.",
  "Billion presents tonight, sweetheart. Take a number.",
  "Eight reindeer, honey. Do the math."
 ]
},
{
 "id": "z3-bro",
 "who": "",
 "lines": [
  "Santa! Did you bring me a meat dress?",
  "Born this way, Santa!",
  "Make Christmas GAGA again!",
  "Santa, you're a little monster too!"
 ],
 "whos": [
  "GAGA GUY",
  "GAGA GUY",
  "GAGA GUY",
  "GAGA GUY"
 ]
},
{
 "id": "z3-dry",
 "who": "",
 "lines": [
  "I got SECOND place, Santa! SECOND!",
  "Do my jingle bells bother you?"
 ],
 "whos": [
  "CONTEST WINNER",
  "CONTEST WINNER"
 ]
},
{
 "id": "z3-diva",
 "who": "",
 "lines": [
  "Do I look a day over forty, Santa?"
 ],
 "whos": [
  "FORMER STAR"
 ]
},
{
 "id": "santa-mix-d",
 "who": "SANTA",
 "lines": [
  "I brought you a ham. Close enough.",
  "Died this way, pal.",
  "Sir, this is a zombie apocalypse.",
  "LITTLE? Have you SEEN my sack?",
  "Story of your life, pal.",
  "Not for long.",
  "With that Mar-a-Lago face? Nobody can even tell you're dead.",
  "Was that Randy? Asked for a bass boat every year. Last year he asked for her tour tickets. I was SO proud of him.",
  "Was that Doug from payroll? All he ever asked for was 'first place, just once.' ...Sorry, Doug."
 ]
},
{
 "id": "chad-a",
 "who": "CHAD",
 "lines": [
  "Merry CHEST-mas, bro!",
  "Bro, your cardio is TRASH!",
  "LIGHT WEIGHT, BABY!",
  "This is MY gym, bro!"
 ]
},
{
 "id": "santa-gym",
 "who": "SANTA",
 "lines": [
  "Swole Night Fitness. Open twenty-four seven. Even for the dead.",
  "Nobody re-racks their weights. Not even after the apocalypse.",
  "A rooftop lap pool. In December. Only in Hollyweird.",
  "Pool rules: no running, no diving, no {beep} eating the lifeguard.",
  "Chad?! Bro, it's Christmas Eve. Who works out on Christmas Eve?",
  "Should have skipped leg day. Oh wait. You did.",
  "Missed me, meathead!",
  "Spot me, bro? ...Nah.",
  "Bro. You dropped something.",
  "Nice pecs. Shame about the face.",
  "I do the whole planet in one night, bro.",
  "Heavy shells, baby.",
  "Your membership just expired."
 ]
},
{
 "id": "gangrene-a",
 "who": "LADY GANGRENE",
 "lines": [
  "Red is NOT your color, Santa!",
  "This runway is MINE, honey!",
  "Death drop, DEATH drop, DEATH DROP!",
  "Is that a gun, or are you just happy to see me?"
 ]
},
{
 "id": "mallsanta-a",
 "who": "MALL SANTA",
 "lines": [
  "Sit on my lap, little boy!",
  "Ho ho HOLD STILL!",
  "Forty-nine ninety-nine, CASH ONLY!",
  "I'm the REAL Santa now!"
 ]
},
{
 "id": "santa-club",
 "who": "SANTA",
 "lines": [
  "Club Tinsel. Last time I was here I lost a sleigh bell and my dignity.",
  "The dance floor's still lit. Somebody's still serving.",
  "VIP lounge. Open bar. Dead bartender. Classic Tinsel.",
  "That's a LOT of wigs. Somebody's getting snatched tonight.",
  "Lady Gangrene?! Honey, your show ended an hour ago.",
  "Sashay away, sweetheart. Permanently.",
  "Missed me, Miss Thing!",
  "Girl. You dropped your arm.",
  "Neither is gangrene, sweetheart.",
  "Then walk it. Straight into my shells.",
  "Stick the landing, Your Majesty.",
  "Both. Mostly the gun."
 ]
},
{
 "id": "santa-mall",
 "who": "SANTA",
 "lines": [
  "The mall. Santa's sack is empty, so... shopping trip.",
  "Swole Night has a mall location? Of course it does.",
  "Food court. Smells like pretzels and regret.",
  "Nobody touch the Pizza Planet. It's been there since '98.",
  "A mall Santa?! Buddy, you are giving us ALL a bad name.",
  "Nobody pays fifty bucks for a photo with a fake.",
  "Missed me, knockoff!",
  "Shoulda unionized, pal.",
  "Hard pass, buddy.",
  "Ho ho NO.",
  "I pay in buckshot.",
  "Real Santa doesn't wear a name tag."
 ]
},
{
 "id": "jesus-a",
 "who": "ZOMBIE JESUS",
 "lines": [
  "Forty days in the desert. You think a shotgun scares me?",
  "It's MY birthday, and I'll rise if I want to.",
  "Rise, my children! ...Brunch is on me.",
  "Ring the bells! Everybody UP!",
  "Let's give the dead a HAND!",
  "Watch your step. My people are coming up.",
  "Bless you, my CHILD!",
  "Turn the other cheek. ...Now the other one.",
  "Ow! That is NOT myrrh!",
  "I died for your sins, not your buckshot!",
  "Fine. Second coming.",
  "I've come back from worse. Three days, tops.",
  "See you at Easter, fat man."
 ]
},
{
 "id": "elf-a",
 "who": "ELF",
 "lines": [
  "Union break's over, big guy!",
  "Santa's Little Helper, reporting for duty. Hazard pay's double.",
  "Six shots. Make 'em naughty.",
  "Reloading! Cover my tiny {beep}!",
  "Hold on, hold on, my hands are small!",
  "I'm dry! Somebody throw me some bullets!",
  "Headshot! Put it on the nice list!",
  "That one's for the reindeer.",
  "Stay dead, ya stocking stuffer!",
  "Ho ho holy {beep}, I'm good at this.",
  "Big guy's bleeding! Somebody get the cookies!",
  "Hey! Nobody touches the boss but me!",
  "Oh, he's big. Why are they always big?",
  "I am NOT paid enough for this.",
  "Sleighed it! Drinks are on the fat man.",
  "Remind me why we're in West Hollywood?",
  "Is this covered by the North Pole dental plan?",
  "Love the zombie in the sequins. Very you."
 ]
},
{
 "id": "santa-elf",
 "who": "SANTA",
 "lines": [
  "The sleigh had other plans.",
  "Nothing's covered, kid.",
  "Watch it, shorty."
 ]
},
{
 "id": "santa-combo",
 "who": "SANTA",
 "lines": [
  "Two for one!",
  "Double tap, baby!",
  "Triple sleigh!",
  "Three wise men... down!",
  "Quad squad!",
  "Five golden KILLS!",
  "SLEIGHAUGHTER!",
  "Aw, I was on a roll!"
 ]
}
];
