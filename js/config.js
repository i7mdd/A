// All the personal bits live here. (The WORDS live in js/texts.js)
import * as T from './texts.js?v=7';
export const CONFIG = {
  dvdVideo: null,
  gateCode: '1313',
  to: T.names.to, from: T.names.from,
  webhook: "https://discord.com/api/webhooks/1568692941889867986/BnKDPMCw3Ht6W16O6BYvXDkLOON1EvAe0hgTnMFFO3OdcIqTVo07ijC5u8UaV7BPccbC",
  tracks: [
    { name: T.voiceTrack.name, artist: T.voiceTrack.artist, src: 'assets/media/song.mp3' },
  ],
  // the voice recording the MP3 player on the table plays (drop your file here, any browser-playable format: mp3 / m4a / ogg / wav)
  voice: { src: 'assets/media/voice.mp3' },
  // pictures of the two of us -> frames on the wall / floor / iPod
  wall: [
    { src: 'assets/img/kids.webp', fy: .2 }, { src: 'assets/img/him.webp', fy: .35 },
    { src: 'assets/img/phone.webp', fy: .5 }, { src: 'assets/img/heart.webp', fy: .5 },
    { src: 'assets/img/cats.webp', fy: .4 }, { src: 'assets/img/kittens.webp', fy: .5 },
  ],
  ipodPhotos: [
    { src: 'assets/img/kids.webp', caption: T.ipodCaptions['assets/img/kids.webp'], fy: .2 }, { src: 'assets/img/him.webp', caption: T.ipodCaptions['assets/img/him.webp'], fy: .35 },
    { src: 'assets/img/phone.webp', caption: T.ipodCaptions['assets/img/phone.webp'], fy: .5 }, { src: 'assets/img/heart.webp', caption: T.ipodCaptions['assets/img/heart.webp'], fy: .5 },
    { src: 'assets/img/cats.webp', caption: T.ipodCaptions['assets/img/cats.webp'], fy: .4 }, { src: 'assets/img/kittens.webp', caption: T.ipodCaptions['assets/img/kittens.webp'], fy: .5 },
    { src: 'assets/img/rb_ice.webp', caption: T.ipodCaptions['assets/img/rb_ice.webp'] }, { src: 'assets/img/rb_donut.webp', caption: T.ipodCaptions['assets/img/rb_donut.webp'] },
    { src: 'assets/img/rb_riri.webp', caption: T.ipodCaptions['assets/img/rb_riri.webp'] },
  ],
  // scrapbook (chat screenshots, drawings, quotes, notes) - never on the frames
  scrap: [
    { note: T.scrapNotes[0].note },
    { img: 'assets/img/draw1.webp', cap: T.scrapCaptions['assets/img/draw1.webp'] }, { img: 'assets/img/draw2.webp', cap: T.scrapCaptions['assets/img/draw2.webp'] },
    { img: 'assets/img/chat01.webp', cap: T.scrapCaptions['assets/img/chat01.webp'] }, { img: 'assets/img/chat02.webp' }, { img: 'assets/img/q1.webp', cap: T.scrapCaptions['assets/img/q1.webp'] },
    { img: 'assets/img/chat03.webp' }, { img: 'assets/img/chat04.webp' }, { img: 'assets/img/chat05.webp' },
    { note: T.scrapNotes[1].note, cap: T.scrapNotes[1].cap },
    { img: 'assets/img/chat06.webp' }, { img: 'assets/img/chat07.webp' }, { img: 'assets/img/q2.webp' },
    { img: 'assets/img/chat08.webp' }, { img: 'assets/img/chat09.webp' }, { img: 'assets/img/chat10.webp' },
    { note: T.scrapNotes[2].note, cap: T.scrapNotes[2].cap },
    { img: 'assets/img/chat11.webp' }, { img: 'assets/img/chat12.webp' }, { img: 'assets/img/q3.webp' },
    { img: 'assets/img/chat13.webp' }, { img: 'assets/img/chat14.webp' }, { img: 'assets/img/chat15.webp' },
    { img: 'assets/img/chat16.webp' }, { img: 'assets/img/chat17.webp' }, { img: 'assets/img/chat18.webp' },
    { img: 'assets/img/chat19.webp' }, { img: 'assets/img/chat20.webp' },
    { note: T.scrapNotes[3].note },
  ],
  letter: T.letter, ps: T.ps,
  note1: T.note1,
  note2: T.note2,
  note3: T.note3,
  note4: T.note4,
  note5: T.note5,
  note6: T.note6,
  note7: T.note7,
};
