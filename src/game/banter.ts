// Zombie trash talk and Santa's comebacks. When a zombie lurches into range it may heckle Santa;
// he answers a beat later. {beep} renders as a bleep. Keyed by zombie look (see chapters.ts SpawnDef).

export interface Banter { line: string; reply: string }
export interface ZombieVoice { name: string; lines: Banter[] }

export const BANTER: Record<number, ZombieVoice> = {
  0: { name: 'CLUB KID', lines: [
    { line: 'Santa! Are you the DJ?', reply: 'Yeah. And this is the drop.' },
    { line: 'Is the after-party at your place, Daddy?', reply: 'After-party is in the ground, sweetie.' },
    { line: 'Santa! Show us your North Pole!', reply: "It's cold out, pal. Shrinkage." },
  ] },
  1: { name: 'DRAG QUEEN', lines: [
    { line: 'Is that a candy cane, or are you just happy to see me?', reply: "It's a shotgun, Miss Thing. But thank you." },
    { line: 'Honey, that suit is NOT giving.', reply: "It's giving buckshot." },
    { line: 'Sashay over here, big boy!', reply: 'Shantay, you DECAY.' },
    { line: "Hey Santa, why's your sack so big?", reply: 'Because I only come once a year... Mindy!' },
  ] },
  2: { name: 'LEATHER DADDY', lines: [
    { line: 'Nice boots, Santa. Real leather?', reply: "Real reindeer. Don't tell Rudolph." },
    { line: "I've been VERY naughty, Santa.", reply: "Get in line, sweetheart. It's a long list." },
  ] },
  3: { name: 'SANTACON SANTA', lines: [
    { line: 'Bro! Santa bro! Shots! SHOTS!', reply: 'Coming right up, bro.' },
    { line: "Dude, you're dressed as me!", reply: "I AM you. That's the {beep} problem." },
    { line: 'Who ate all the cookies, fatso?', reply: 'Your mom. And she brought the milk.' },
  ] },
  4: { name: 'CHURCH LADY', lines: [
    { line: 'Have you accepted brains into your heart?', reply: "I've accepted buckshot into yours." },
  ] },
  6: { name: 'CHURCHGOER', lines: [
    { line: 'The collection plate is coming around...', reply: "Here's my donation." },
  ] },
  7: { name: 'MALL TEEN', lines: [
    { line: "Ew. Santa's, like, literally so old.", reply: 'And still alive. Unlike you, sport.' },
  ] },
  10: { name: 'PUMPKIN SPICE MOM', lines: [
    { line: 'I need to speak to your manager!', reply: "He's dead, Karen. Everybody's dead." },
    { line: 'This is NOT the venti I ordered!', reply: 'Neither was this.' },
    { line: 'Is it true you do it all in one night?', reply: "Every house on Earth, honey. I've got stamina." },
  ] },
  11: { name: 'SWEATER GUY', lines: [
    { line: 'Do you like my sweater? Nana knitted it!', reply: "It's hideous. Hold still, I'll add some red." },
  ] },
  12: { name: 'PAMPHLET GUY', lines: [
    { line: 'Would you like a free personality test?', reply: 'Sure. Question one: duck.' },
  ] },
  13: { name: 'BIKE MISSIONARY', lines: [
    { line: 'Have you heard the good news?', reply: "Yep. The shotgun's loaded." },
  ] },
  14: { name: 'INFLUENCER', lines: [
    { line: "Hi besties! I'm here with SANTA!", reply: 'Santa does NOT do collabs.' },
    { line: 'Smash that like button!', reply: 'Smashing it now.' },
    { line: "What's in the sack, Santa? Asking for my followers.", reply: 'Nuts. Roasted ones. Mind your business.' },
  ] },
  15: { name: 'HAIR BAND SINGER', lines: [
    { line: 'Are you ready to ROCK, West Hollywood?!', reply: 'Encore cancelled, Aqua Net.' },
  ] },
  16: { name: 'RAPPER', lines: [
    { line: 'Yo Santa, where my chain at?', reply: 'Under the tree. Next to your career.' },
  ] },
  17: { name: 'PRODUCER', lines: [
    { line: "Babe! Babe! I'm gonna make you a STAR!", reply: 'Already am one, babe. Top of the tree.' },
    { line: "Let's do lunch!", reply: 'You ARE lunch.' },
  ] },
  18: { name: 'ALT KID', lines: [
    { line: 'Christmas is so mainstream.', reply: 'So is buckshot.' },
  ] },
  19: { name: 'FURRY', lines: [
    { line: "OwO, Santa... what's in the sack?", reply: 'Not you. Never you, Fluffy.' },
    { line: 'Wanna jingle my bells, Santa?', reply: "Not with these hands. They've been in chimneys." },
  ] },
  20: { name: 'VALET', lines: [
    { line: 'Ticket, sir?', reply: 'You parked my sleigh in a fire, pal. No tip.' },
  ] },
  21: { name: 'GIFT WRAPPER', lines: [
    { line: 'Would you like a gift receipt?', reply: 'No receipts. No returns.' },
  ] },
  22: { name: 'LIFEGUARD', lines: [
    { line: 'No running on the pool deck!', reply: "Who's running? I'm shooting." },
  ] },
  23: { name: 'BOUNCER', lines: [
    { line: "You're not on the list.", reply: 'I MAKE the list, pal.' },
    { line: 'Nice package, Santa.', reply: 'Signature required.' },
  ] },
  24: { name: 'BALLER', lines: [
    { line: "Ball's in your court, old man!", reply: 'Nothing but net.' },
  ] },
  25: { name: 'SWIMMER', lines: [
    { line: 'CANNONBALL!', reply: 'SHOTGUN SHELL!' },
  ] },
  26: { name: 'SWIMMER', lines: [
    { line: 'Ugh, I just did my hair!', reply: "Swim cap's not gonna save you, sweetheart." },
  ] },
  27: { name: 'PARTYGOER', lines: [
    { line: 'Yasss, Santa! SERVE!', reply: 'Serving buckshot. Extra hot.' },
    { line: 'Santa! Can I sit on your lap?', reply: "Lap's closed, sweetie. Liability." },
  ] },
  28: { name: 'BIKER', lines: [
    { line: "Nice sled, grandpa. What's under the hood?", reply: 'Eight reindeer and a grudge.' },
  ] },
  29: { name: 'DAY LABORER', lines: [
    { line: 'Hey Santa! You hiring for the roofs?', reply: 'Sorry, pal. Union reindeer.' },
  ] },
  30: { name: 'STORE OWNER', lines: [
    { line: 'Hurry up and buy!', reply: 'Just browsing.' },
    { line: 'No free samples!', reply: 'Free sample of buckshot.' },
  ] },
  31: { name: 'RED BOMBER', lines: [
    { line: 'You lost, Santa?', reply: 'Nope. Just delivering.' },
  ] },
  32: { name: 'BLUE VEST', lines: [
    { line: 'Wrong neighborhood, Santa.', reply: "Every neighborhood's mine tonight." },
  ] },
  33: { name: 'LOWRIDER', lines: [
    { line: 'You wanna race, Santa?', reply: 'My ride is on fire. You win.' },
  ] },
  34: { name: 'CHOIR SINGER', lines: [
    { line: 'Hark the herald angels... BRAAAINS!', reply: 'Hit the high note.' },
  ] },
  35: { name: 'GYM REGULAR', lines: [
    { line: 'Santa! Do you even lift?', reply: "I'll lift this giant red sack right up your pumpernickel." },
    { line: 'Spot me, Santa!', reply: 'Spotted. Right between the eyes.' },
    { line: 'How do you even fit down a chimney?', reply: 'Same way I fit in these pants. Prayer.' },
  ] },
  36: { name: 'GYM STAFF', lines: [
    { line: 'Your membership expired, Santa!', reply: 'So did you, pal.' },
  ] },
  37: { name: 'BIBLE THUMPER', lines: [
    { line: 'Repent! The end is nigh!', reply: "Nigh? It's HERE, pal." },
    { line: 'Santa is just Satan, misspelled!', reply: "And you're just dead, spelled right." },
  ] },
  38: { name: 'SAMPLES LADY', lines: [
    { line: 'Free sample? Cheese on a stick!', reply: 'Sample THIS.' },
  ] },
  39: { name: 'CART GUY', lines: [
    { line: 'Hey Santa! Wanna trade rides?', reply: "Mine's on fire. Yours has a wobbly wheel. Pass." },
  ] },
  40: { name: 'FORMER STAR', lines: [
    { line: 'Do you know who I USED to be?', reply: 'Nope. And neither will anyone else.' },
    { line: 'I was on a SITCOM!', reply: "Now you're in a horror movie, sweetheart." },
    { line: 'Do I look a day over forty, Santa?', reply: "With that Mar-a-Lago face? Nobody can even tell you're dead." },
  ] },
  42: { name: 'THE KING', lines: [
    { line: 'Thank you... thank you very much.', reply: "You're welcome. Very much." },
    { line: "Ain't nothin' but a reindeer, baby!", reply: 'And this is a shotgun, baby.' },
  ] },
  43: { name: 'BOMBSHELL', lines: [
    { line: 'Hey Santa... wanna unwrap something?', reply: "Billion presents tonight, sweetheart. Take a number." },
    { line: 'Big sleigh, big man... compensating?', reply: 'Eight reindeer, honey. Do the math.' },
  ] },
  44: { name: 'REINDEER MOM', lines: [
    { line: 'Santa! Rudolph says hi!', reply: 'Rudolph and I are NOT speaking.' },
    { line: 'Do you like my sweater? It LIGHTS UP!', reply: 'So will you.' },
  ] },
  // The Gaga Guy: lines ready ahead of his art (look 45 joins the casts once his sprites land).
  45: { name: 'GAGA GUY', lines: [
    { line: 'Santa! Did you bring me a meat dress?', reply: 'I brought you a ham. Close enough.' },
    { line: 'Born this way, Santa!', reply: 'Died this way, pal.' },
    { line: 'Make Christmas GAGA again!', reply: 'Sir, this is a zombie apocalypse.' },
    { line: "Santa, you're a little monster too!", reply: 'LITTLE? Have you SEEN my sack?' },
  ] },
  46: { name: 'CONTEST WINNER', lines: [
    { line: 'I got SECOND place, Santa! SECOND!', reply: 'Story of your life, pal.' },
    { line: 'Do my jingle bells bother you?', reply: 'Not for long.' },
  ] },
  41: { name: 'MALL COP', lines: [
    { line: "Halt! Mall's closed, sir!", reply: 'So is your casket.' },
    { line: "I'm gonna need to see a receipt.", reply: "Receipt's in the chamber." },
  ] },
};

/** Every banter line in order, for voice-over: [speaker, text]. */
export function banterLines(): [string, string][] {
  const out: [string, string][] = [];
  for (const v of Object.values(BANTER)) for (const b of v.lines) out.push([v.name, b.line], ['SANTA', b.reply]);
  return out;
}

/**
 * Santa recognises someone he just shot: an old name off his list and the present he botched.
 * Said now and then right after a kill. Keyed by zombie look.
 */
export const RECOGNISE: Record<number, string[]> = {
  0: ["Wait... little Tyler? I still owe him a scooter from '09. Sorry, Tyler."],
  1: ['Oh no. Miss Tinsel Tits? I LOVED her brunch show. Sorry, Mama.'],
  3: ["Was that Kevin from accounting? He's been on the naughty list since the office party."],
  4: ['Mrs. Higgins. Fruitcake every year. I am so sorry about all the fruitcake.'],
  7: ["Oh, poor Becky... sorry about the Little Miss Pris make-up set. Misdelivered. Maybe this never would've happened to you..."],
  10: ['Linda? I gave your kids coal ONE year. One!'],
  11: ['Gary... your nana mailed ME that sweater, to deliver. I did. This is on me, Gary.'],
  13: ['Elder Johnson. Nice list, eleven years running. That one hurt.'],
  14: ["Kayla asked for a ring light every Christmas since 2015. I gave her one. I created this."],
  17: ['Marty asked for an Oscar every single year. Finally got a statue. Headstone.'],
  19: ["Dylan asked for a 'fursuit' in 2012. I thought it was a typo. Sent a fur coat. Sorry, Dylan."],
  20: ["Hector? He parked the sleigh in '98 and didn't scratch it. {beep} it, Hector."],
  24: ['Jasmine! I owe that girl a hoop. Left it on a roof in Encino.'],
  25: ['Little Kevin asked for floaties. I brought socks. And look at him now.'],
  29: ["Miguel! He fixed my chimney in '04. Best roof in L.A. I'm so sorry, Miguel."],
  30: ['Mrs. Park sold me batteries every Christmas Eve for thirty years. Oh, {beep}.'],
  35: ['Brenda asked for a ThighMaster in 1992. I gave her a gym membership. Look what I started.'],
  40: ["Oh no. I gave that one her first headshot. The 8 by 10 kind."],
  43: ["Was that Crystal? She asked for a pony in '79. I got her the boots instead. Explains a lot."],
  44: ["Sharon. Every year she wrote 'Dear Santa, just some peace and quiet.' ...You got it, Sharon."],
  45: ['Was that Randy? Asked for a bass boat every year. Last year he asked for her tour tickets. I was SO proud of him.'],
  46: ["Was that Doug from payroll? All he ever asked for was 'first place, just once.' ...Sorry, Doug."],
  42: ['Was that Darrell? I got him the jumpsuit in 1987. ...The King has left the building.'],
};
