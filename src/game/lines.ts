// Voiced lines for Zombie Jesus (the finale boss) and the elf (player 2). Captions must match
// the recorded batches in voiced-banter.ts exactly: voices are looked up by speaker + text.

export const JESUS_WHO = 'ZOMBIE JESUS';
export const ELF_WHO = 'ELF';

export const JESUS = {
  enter: ['Forty days in the desert. You think a shotgun scares me?', "It's MY birthday, and I'll rise if I want to."],
  bell: ['Rise, my children! ...Brunch is on me.', 'Ring the bells! Everybody UP!'],
  grave: ["Let's give the dead a HAND!", 'Watch your step. My people are coming up.'],
  hit: ['Bless you, my CHILD!', 'Turn the other cheek. ...Now the other one.'],
  hurt: ['Ow! That is NOT myrrh!', 'I died for your sins, not your buckshot!'],
  p2: 'Fine. Second coming.',
  p3: "I've come back from worse. Three days, tops.",
  dead: 'See you at Easter, fat man.',
};

export const ELF = {
  join: ["Union break's over, big guy!", "Santa's Little Helper, reporting for duty. Hazard pay's double."],
  reload: ["Six shots. Make 'em naughty.", 'Reloading! Cover my tiny {beep}!', 'Hold on, hold on, my hands are small!'],
  dry: "I'm dry! Somebody throw me some bullets!",
  headshot: 'Headshot! Put it on the nice list!',
  kill: ["That one's for the reindeer.", 'Stay dead, ya stocking stuffer!', "Ho ho holy {beep}, I'm good at this."],
  santaHurt: ["Big guy's bleeding! Somebody get the cookies!", 'Hey! Nobody touches the boss but me!'],
  boss: ["Oh, he's big. Why are they always big?", 'I am NOT paid enough for this.'],
  clear: 'Sleighed it! Drinks are on the fat man.',
  /** elf asks, Santa answers a beat later */
  banter: [
    { line: "Remind me why we're in West Hollywood?", reply: 'The sleigh had other plans.' },
    { line: 'Is this covered by the North Pole dental plan?', reply: "Nothing's covered, kid." },
    { line: 'Love the zombie in the sequins. Very you.', reply: 'Watch it, shorty.' },
  ],
};

/** Santa calling out his own combo shots (batch santa-combo). Index = kills in one blast; 2 and 3 have two takes. */
export const COMBO = {
  two: ['Two for one!', 'Double tap, baby!'],
  three: ['Triple sleigh!', 'Three wise men... down!'],
  four: 'Quad squad!',
  five: 'Five golden KILLS!',
  more: 'SLEIGHAUGHTER!',
  broken: 'Aw, I was on a roll!',
};
