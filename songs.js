// Multilingual Christian Stage Library — English, Hindi, Marathi, Malayalam & Tamil
// Public-domain hymns + church chord charts with bar-counted sections for automated MD voice cues.

export const LANGUAGES = ['English', 'Hindi', 'Marathi', 'Malayalam', 'Tamil'];

export const SAMPLE_SONGS = [
  // ==================== ENGLISH (#001 - #003) ====================
  {
    id: 'en-001',
    number: 1,
    language: 'English',
    title: 'Amazing Grace',
    nativeTitle: '',
    artist: 'John Newton (Public Domain Hymn)',
    key: 'G',
    capo: 0,
    bpm: 72,
    timeSig: '4/4',
    tags: ['english', 'hymn', 'grace', 'worship'],
    content: `{section: Intro | bars: 4}
[G] . . . | [C] . . . | [G] . . . | [D] . . .

{section: Verse 1 | bars: 8}
[G]Amazing grace, how [C]sweet the [G]sound
That saved a wretch like [D]me
[G]I once was lost, but [C]now I'm [G]found
Was [Em]blind, but [D]now I [G]see

{section: Verse 2 | bars: 8}
[G]'Twas grace that taught my [C]heart to [G]fear
And grace my fears re[D]lieved
[G]How precious did that [C]grace ap[G]pear
The [Em]hour I [D]first be[G]lieved

{section: Verse 3 | bars: 8}
[G]Through many dangers, [C]toils and [G]snares
I have already [D]come
[G]'Tis grace hath brought me [C]safe thus [G]far
And [Em]grace will [D]lead me [G]home

{section: Verse 4 | bars: 8}
[G]When we've been there ten [C]thousand [G]years
Bright shining as the [D]sun
[G]We've no less days to [C]sing God's [G]praise
Than [Em]when we'd [D]first be[G]gun

{section: Outro | bars: 4}
[G] . . . | [C] . . . | [D] . . . | [G] . . .`
  },
  {
    id: 'en-002',
    number: 2,
    language: 'English',
    title: 'Blessed Assurance',
    nativeTitle: '',
    artist: 'Fanny Crosby & Phoebe Knapp (1873)',
    key: 'D',
    capo: 0,
    bpm: 96,
    timeSig: '3/4',
    tags: ['english', 'hymn', 'assurance', 'praise'],
    content: `{section: Intro | bars: 4}
[D] . . | [G] . . | [D] . . | [A] . .

{section: Verse 1 | bars: 8}
[D]Blessed assurance, [G]Jesus is [D]mine
Oh, what a foretaste of [Bm]glory [E7]di[A]vine
[D]Heir of salvation, [G]purchase of [D]God
Born of His [Em]Spirit, [A7]washed in His [D]blood

{section: Chorus | bars: 8}
[G]This is my story, [D]this is my song
Praising my [G]Savior [E7]all the day [A]long
[A7]This is my [D]story, [G]this is my [D]song
Praising my [Em]Savior [A7]all the day [D]long

{section: Verse 2 | bars: 8}
[D]Perfect submission, [G]perfect de[D]light
Visions of rapture now [Bm]burst on [E7]my [A]sight
[D]Angels descending, [G]bring from a[D]bove
Echoes of [Em]mercy, [A7]whispers of [D]love

{section: Chorus | bars: 8}
[G]This is my story, [D]this is my song
Praising my [G]Savior [E7]all the day [A]long
[A7]This is my [D]story, [G]this is my [D]song
Praising my [Em]Savior [A7]all the day [D]long

{section: Outro | bars: 4}
[G] . . | [D] . . | [A7] . . | [D] . .`
  },
  {
    id: 'en-003',
    number: 3,
    language: 'English',
    title: 'It Is Well with My Soul',
    nativeTitle: '',
    artist: 'Horatio Spafford & Philip Bliss (1873)',
    key: 'C',
    capo: 0,
    bpm: 70,
    timeSig: '4/4',
    tags: ['english', 'hymn', 'peace', 'classic'],
    content: `{section: Intro | bars: 4}
[C] . . . | [F] . . . | [C] . . . | [G] . . .

{section: Verse 1 | bars: 8}
[C]When peace like a [Am7]river at[Dm]tendeth [G]my [C]way
When [Am]sorrows like [D]sea billows [G]roll
[C]Whatever my [F]lot, Thou hast [D]taught me to [G]say
It is [C]well, it is [F]well [C]with my [G]so[C]ul

{section: Chorus | bars: 4}
It is [C]well (it is well), with my [G]soul (with my soul)
It is [F]well, it is [C]well with my [G]so[C]ul

{section: Verse 2 | bars: 8}
[C]Though Satan should [Am7]buffet, though [Dm]trials [G]should [C]come
Let [Am]this blest as[D]surance con[G]trol
[C]That Christ hath re[F]garded my [D]helpless es[G]tate
And hath [C]shed His own [F]blood [C]for my [G]so[C]ul

{section: Chorus | bars: 4}
It is [C]well (it is well), with my [G]soul (with my soul)
It is [F]well, it is [C]well with my [G]so[C]ul

{section: Outro | bars: 4}
[F] . . . | [C] . . . | [G] . . . | [C] . . .`
  },

  // ==================== HINDI (#004 - #006) ====================
  {
    id: 'hi-004',
    number: 4,
    language: 'Hindi',
    title: 'Dhanyawad Ke Saath',
    nativeTitle: 'धन्यवाद के साथ',
    artist: 'Hindi Worship Classic',
    key: 'D',
    capo: 0,
    bpm: 90,
    timeSig: '4/4',
    tags: ['hindi', 'thanksgiving', 'praise', 'worship'],
    content: `{comment: धन्यवाद के साथ स्तुति गाऊंगा — Add any extra church-licensed verses in Edit}
{section: Intro | bars: 4}
[D] . . . | [F#m] . . . | [G] . . . | [A] . . .

{section: Chorus | bars: 8}
[D]Dhanyawad ke saath [F#m]stuti gaoonga
[G]Hey Yeshu mere [D]Khuda
[D]Upkaar tere hain [F#m]beshumaar
[G]Koti koti [A]stuti dhanya[D]wad

{section: Verse 1 | bars: 8}
[D]Yogyata se badhke diya hai [F#m]
[G]Apni daya se tune mujhe [D]
[G]Mangne se zyada mila mujhe [D]
[Em]Aabhari hoon [A]Prabhu main [D]

{section: Chorus | bars: 8}
[D]Dhanyawad ke saath [F#m]stuti gaoonga
[G]Hey Yeshu mere [D]Khuda
[D]Upkaar tere hain [F#m]beshumaar
[G]Koti koti [A]stuti dhanya[D]wad

{section: Instrumental | bars: 4}
[D] . . . | [Bm] . . . | [G] . . . | [A] . . .

{section: Outro | bars: 4}
[G] . . . | [A] . . . | [D] . . . | [D] . . .`
  },
  {
    id: 'hi-005',
    number: 5,
    language: 'Hindi',
    title: 'Yeshu Tera Naam',
    nativeTitle: 'येशु तेरा नाम',
    artist: 'Hindi Congregational Praise',
    key: 'A',
    capo: 2,
    bpm: 112,
    timeSig: '4/4',
    tags: ['hindi', 'praise', 'upbeat', 'opener'],
    content: `{comment: येशु तेरा नाम सबसे ऊँचा है — Play G shapes with Capo 2 if preferred}
{section: Intro | bars: 4}
[A] . . . | [G] . . . | [D] . . . | [A] . . .

{section: Chorus | bars: 8}
[A]Yeshu tera naam [G]sabse ooncha hai
[D]Yeshu tera naam [A]sabse ooncha hai
[A]Yeshu tera naam [G]sabse ooncha hai
[D]Yeshu tera naam [A]sabse ooncha hai

{section: Verse 1 | bars: 8}
[A]Jis naam mein hai mukti, [G]jis naam mein hai shakti
[D]Jis naam mein hai shanti, [A]deta woh naam changai
[A] . . . | [G] . . . | [D] . . . | [A] . . .

{section: Bridge | bars: 4}
[A] . . . | [G] . . . | [D] . . . | [A] . . .

{section: Chorus | bars: 8}
[A]Yeshu tera naam [G]sabse ooncha hai
[D]Yeshu tera naam [A]sabse ooncha hai

{section: Outro | bars: 4}
[D] . . . | [G] . . . | [A] . . . | [A] . . .`
  },
  {
    id: 'hi-006',
    number: 6,
    language: 'Hindi',
    title: 'Aaradhana Yeshu Tujhe',
    nativeTitle: 'आराधना येशु तुझे',
    artist: 'Hindi Worship Song',
    key: 'Bm',
    capo: 2,
    bpm: 78,
    timeSig: '4/4',
    tags: ['hindi', 'worship', 'slow', 'prayer'],
    content: `{comment: आराधना येशु तुझे — Key Bm (use Am shapes with Capo 2)}
{section: Intro | bars: 4}
[Bm] . . . | [Em] . . . | [A] . . . | [D] . [F#] .

{section: Chorus | bars: 8}
[Bm]Aaradhana [Em]Yeshu tujhe, [A]aaradhana [D]Yeshu tu[F#]jhe
[Bm]Aaradhana [Em]Yeshu tujhe, [A]aaradhana [D]Yeshu tu[F#]jhe

{section: Verse 1 | bars: 8}
[Bm] . . . | [A] . . . | [G] . . . | [Em] . [F#] [Bm]
[Bm] . . . | [Em] . . . | [A] . . . | [D] . [F#] .

{section: Chorus | bars: 8}
[Bm]Aaradhana [Em]Yeshu tujhe, [A]aaradhana [D]Yeshu tu[F#]jhe
[Bm]Aaradhana [Em]Yeshu tujhe, [A]aaradhana [D]Yeshu tu[F#]jhe

{section: Outro | bars: 4}
[Bm] . . . | [Em] . . . | [F#] . . . | [Bm] . . .`
  },

  // ==================== MARATHI (#007 - #009) ====================
  {
    id: 'mr-007',
    number: 7,
    language: 'Marathi',
    title: 'Dhanyawad Yeshula',
    nativeTitle: 'धन्यवाद येशूला',
    artist: 'Marathi Worship Traditional',
    key: 'G',
    capo: 0,
    bpm: 96,
    timeSig: '4/4',
    tags: ['marathi', 'thanksgiving', 'praise', 'keherwa'],
    content: `{comment: धन्यवाद येशूला — Keherwa / 4/4 congregational groove}
{section: Intro | bars: 4}
[G] . . . | [D] . . . | [C] . . . | [G] . . .

{section: Chorus | bars: 8}
[G]Dhanyawad Yeshu la, [D]lakh lakh dhanyawad [C]Yeshu [G]la
[G]Dhanyawad Yeshu la, [D]lakh lakh dhanyawad [C]Yeshu [G]la

{section: Verse 1 | bars: 8}
[Em]Nehami tyacha [C]kripahaath
[D]Rahto aaplya [G]sange
[Em] . . . | [C] . . . | [D] . . . | [G] . . .

{section: Chorus | bars: 8}
[G]Dhanyawad Yeshu la, [D]lakh lakh dhanyawad [C]Yeshu [G]la
[G]Dhanyawad Yeshu la, [D]lakh lakh dhanyawad [C]Yeshu [G]la

{section: Outro | bars: 4}
[C] . . . | [D] . . . | [G] . . . | [G] . . .`
  },
  {
    id: 'mr-008',
    number: 8,
    language: 'Marathi',
    title: 'Khrist Guru Mauli',
    nativeTitle: 'ख्रिस्त गुरु माउली',
    artist: 'Rev. Narayan Waman Tilak (Public Domain)',
    key: 'C',
    capo: 0,
    bpm: 76,
    timeSig: '4/4',
    tags: ['marathi', 'hymn', 'abhang', 'devotional'],
    content: `{comment: ख्रिस्त गुरु माउली — Upasana Sangeet classic by Rev. N. W. Tilak}
{section: Intro | bars: 4}
[C] . . . | [F] . . . | [G] . . . | [C] . . .

{section: Chorus | bars: 4}
[C]Khrist Guru Mauli, [F]aamchi Mauli
[G]Preme bharli, [C]aa...

{section: Verse 1 | bars: 8}
[C] . . . | [F] . . . | [G] . . . | [C] . . .
[Am] . . . | [F] . . . | [G] . . . | [C] . . .

{section: Chorus | bars: 4}
[C]Khrist Guru Mauli, [F]aamchi Mauli
[G]Preme bharli, [C]aa...

{section: Outro | bars: 4}
[F] . . . | [G] . . . | [C] . . . | [C] . . .`
  },
  {
    id: 'mr-009',
    number: 9,
    language: 'Marathi',
    title: 'Sundar Deul Hruday He Majhe',
    nativeTitle: 'सुंदर देऊळ हृदय हे माझे',
    artist: 'Rev. Narayan Waman Tilak (Public Domain)',
    key: 'D',
    capo: 0,
    bpm: 84,
    timeSig: '3/4',
    tags: ['marathi', 'hymn', 'dadra', 'devotional'],
    content: `{comment: सुंदर देऊळ हृदय हे माझे — Dadra / 3/4 feel. Add verses from Upasana Sangeet.}
{section: Intro | bars: 4}
[D] . . | [A] . . | [G] . . | [D] . .

{section: Chorus | bars: 4}
[D]Sundar deul hruday he majhe [A]
[G]Vasaya ya Yeshu raaja [D]

{section: Verse 1 | bars: 8}
[D] . . | [Bm] . . | [G] . . | [A] . .
[D] . . | [G] . . | [A] . . | [D] . .

{section: Chorus | bars: 4}
[D]Sundar deul hruday he majhe [A]
[G]Vasaya ya Yeshu raaja [D]

{section: Outro | bars: 4}
[G] . . | [A] . . | [D] . . | [D] . .`
  },

  // ==================== MALAYALAM (#010 - #012) ====================
  {
    id: 'ml-010',
    number: 10,
    language: 'Malayalam',
    title: 'Yeshu En Adisthanam',
    nativeTitle: 'യേശു എൻ അടിസ്ഥാനം',
    artist: 'Malayalam Classic Hymn',
    key: 'E',
    capo: 0,
    bpm: 74,
    timeSig: '4/4',
    tags: ['malayalam', 'hymn', 'classic', 'worship'],
    content: `{comment: യേശു എൻ അടിസ്ഥാനം — Classic Malayalam Christian Hymn}
{section: Intro | bars: 4}
[E] . . . | [A] . . . | [B7] . . . | [E] . . .

{section: Verse 1 | bars: 8}
[E]Yeshu en adis[A]thanam [E]aasha ava[G#m]nilath[A]re [E]
[F#m]Aaswasathin [A]poorna[B]tha Yeshuvin [F#m]kande [B7]nja[E]num
[E]Ethra madhu[A]ramavan [E]naamamenik[G#m]ku par[A]thal [E]
[F#m]Orthu varum [A]thoru[B]men aarthy [F#m]manju po[B7]kun[E]nu

{section: Instrumental | bars: 4}
[E] . . . | [G#m] . . . | [A] . . . | [B7] . . .

{section: Outro | bars: 4}
[A] . . . | [B7] . . . | [E] . . . | [E] . . .`
  },
  {
    id: 'ml-011',
    number: 11,
    language: 'Malayalam',
    title: 'Ente Sampathennu Cholluvan',
    nativeTitle: 'എന്റെ സമ്പത്തെന്നു ചൊല്ലുവാൻ',
    artist: 'Sadhu Kochukunju Upadeshi (Public Domain)',
    key: 'D',
    capo: 0,
    bpm: 76,
    timeSig: '4/4',
    tags: ['malayalam', 'hymn', 'classic', 'devotional'],
    content: `{comment: എന്റെ സമ്പത്തെന്നു ചൊല്ലുവാൻ — Written by Sadhu Kochukunju Upadeshi}
{section: Intro | bars: 4}
[D] . . . | [Gm] . . . | [Bb] . [C] . | [D] . . .

{section: Verse 1 | bars: 8}
[D]Ente sampa[Dm]thennu chollu[Gm]van vereillonnum [F] [C]
[Bb]Yeshu mathram [C]sampathakun[D]nu
[Gm]Chavine ven[A]nuyirthavan [Bb]vanalokamathil [A]chennu
[Bb]Sadhuvenne [G]orthu nithyam [C]thathanodu [Am]yachickun[D]nu

{section: Interlude | bars: 4}
[Gm] . . . | [F] . . . | [C] . . . | [D] . . .

{section: Outro | bars: 4}
[Bb] . . . | [C] . . . | [D] . . . | [D] . . .`
  },
  {
    id: 'ml-012',
    number: 12,
    language: 'Malayalam',
    title: 'Krupayaal Krupayaal',
    nativeTitle: 'കൃപയാൽ കൃപയാൽ',
    artist: 'Malayalam Worship Chorus',
    key: 'D',
    capo: 0,
    bpm: 86,
    timeSig: '4/4',
    tags: ['malayalam', 'grace', 'worship', 'chorus'],
    content: `{comment: കൃപയാൽ കൃപയാൽ — Standard 4/4 congregational progression}
{section: Intro | bars: 4}
[D] . . . | [G] . . . | [A] . . . | [D] . . .

{section: Chorus | bars: 8}
[D]Krupayaal krupa[G]yaal
[A]En jeevithathil en[D]num
[Bm]Krupayaal krupa[G]yaal
[A]Nalvazhiyil nadathun[D]nu

{section: Verse 1 | bars: 8}
[D] . . . | [Bm] . . . | [G] . . . | [A] . . .
[D] . . . | [G] . . . | [A] . . . | [D] . . .

{section: Chorus | bars: 8}
[D]Krupayaal krupa[G]yaal
[A]En jeevithathil en[D]num
[Bm]Krupayaal krupa[G]yaal
[A]Nalvazhiyil nadathun[D]nu

{section: Outro | bars: 4}
[G] . . . | [A] . . . | [D] . . . | [D] . . .`
  },

  // ==================== TAMIL (#013 - #015) ====================
  {
    id: 'ta-013',
    number: 13,
    language: 'Tamil',
    title: 'Thuthi Thuthi En Manamae',
    nativeTitle: 'துதி துதி என் மனமே',
    artist: 'Tamil Classic Praise Hymn',
    key: 'G',
    capo: 0,
    bpm: 108,
    timeSig: '4/4',
    tags: ['tamil', 'praise', 'classic', 'upbeat'],
    content: `{comment: துதி துதி துதி துதி என் மனமே — Congregational praise classic}
{section: Intro | bars: 4}
[G] . . . | [Em] . . . | [C] . . . | [D] . . .

{section: Chorus | bars: 8}
[G]Thuthi thuthi thuthi thuthi [Em]en manamae
[C]Thuthi thuthi thuthi thuthi [D]en mana[G]mae
[G]Karththar seytha [Em]upakaarangalil
[C]Ontakilum nee maranthi[D]daathae mana[G]mae

{section: Verse 1 | bars: 8}
[G]Naduvil vanthu vittar [Em]thandanaiyai neekkivittar
[Bm]Unmael kopam kolvathillai [C]entu saththiyam [D]pannivittar
[G]Aaga[Am]vae [Bm] [C]thuthi [A]thuthi [D]thuthi...

{section: Chorus | bars: 8}
[G]Thuthi thuthi thuthi thuthi [Em]en manamae
[C]Thuthi thuthi thuthi thuthi [D]en mana[G]mae

{section: Outro | bars: 4}
[C] . . . | [D] . . . | [G] . . . | [G] . . .`
  },
  {
    id: 'ta-014',
    number: 14,
    language: 'Tamil',
    title: 'Inba Yesu Rajavai',
    nativeTitle: 'இன்ப இயேசு ராஜாவை',
    artist: 'Tamil Classic Keerthanai',
    key: 'C',
    capo: 0,
    bpm: 92,
    timeSig: '4/4',
    tags: ['tamil', 'keerthanai', 'classic', 'devotional'],
    content: `{comment: இன்ப இயேசு ராஜாவை — Classic Tamil Christian Keerthanai}
{section: Intro | bars: 4}
[C] . . . | [Am] . . . | [F] . . . | [G] . . .

{section: Chorus | bars: 8}
[C]Inba Yesu raajaavai [Am]naan paarth[G]thaal pothum
[C]Magimaiyil avarodu [G]naan vaazhn[C]thaal pothum
[C]Niththiyamaam motcha veettil [Am]sernthaal [G]pothum
[G]Halleluiah koottaththil [C]naan magizhn[G]thaal po[C]thum

{section: Instrumental | bars: 4}
[C] . . . | [F] . . . | [G] . . . | [C] . . .

{section: Outro | bars: 4}
[F] . . . | [G] . . . | [C] . . . | [C] . . .`
  },
  {
    id: 'ta-015',
    number: 15,
    language: 'Tamil',
    title: 'Ennil Adanga Sthothiram',
    nativeTitle: 'எண்ணிலடங்கா ஸ்தோத்திரம்',
    artist: 'Tamil Worship Classic',
    key: 'Dm',
    capo: 0,
    bpm: 116,
    timeSig: '3/4',
    tags: ['tamil', 'thanksgiving', 'waltz', 'worship'],
    content: `{comment: எண்ணிலடங்கா ஸ்தோத்திரம் — Waltz (3/4) feel. Add local verses in Edit.}
{section: Intro | bars: 4}
[Dm] . . | [C] . . | [Bb] . . | [C] . .

{section: Chorus | bars: 8}
[Dm]Ennil adanga sthothiram Deva
[C]Entrentrum naan paaduven
[Bb]Innaal varai en vaazhvilae
[C]Neer seytha nanmaikkae

{section: Verse 1 | bars: 8}
[Dm]Vaanaathi vaanangal yaavum
[F]Athin keezhulla aagaayamum
[C]Boomiyil kaankindra yaavum
[A7]Karththar umai potrumae

{section: Chorus | bars: 8}
[Dm]Ennil adanga sthothiram Deva
[C]Entrentrum naan paaduven
[Bb]Innaal varai en vaazhvilae
[C]Neer seytha nanmaikkae

{section: Outro | bars: 4}
[Bb] . . | [C] . . | [Dm] . . | [Dm] . .`
  }
];

export const SAMPLE_SETLISTS = [
  {
    id: 'set-multilingual',
    name: 'Multilingual Sunday Service',
    date: 'English • Hindi • Marathi • Malayalam • Tamil',
    items: [
      { songId: 'en-001', keyOverride: 'G' },
      { songId: 'hi-004', keyOverride: 'D' },
      { songId: 'mr-007', keyOverride: 'G' },
      { songId: 'ml-010', keyOverride: 'E' },
      { songId: 'ta-013', keyOverride: 'G' }
    ]
  },
  {
    id: 'set-english-hymns',
    name: 'English Classic Hymns',
    date: 'Morning Worship',
    items: [
      { songId: 'en-001', keyOverride: 'G' },
      { songId: 'en-002', keyOverride: 'D' },
      { songId: 'en-003', keyOverride: 'C' }
    ]
  }
];
