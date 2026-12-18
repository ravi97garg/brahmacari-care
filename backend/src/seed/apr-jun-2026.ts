export interface MonthlyDevoteeDays {
  name: string;
  /** 4 strings (Mangala Arti, Japa, Guru Puja, SB Class); spaces ignored, P=100, L=50, A=0, .=blank */
  progs: [string, string, string, string];
}

export interface MonthSeedBlock {
  year: number;
  month: number; // 1..12
  days: number;
  weekSlices: [number, number][];
  devotees: MonthlyDevoteeDays[];
}

export const CANONICAL_DEVOTEES: {
  name: string;
  serialNumber: number;
  isActive: boolean;
}[] = [
  { name: 'HG Adikarta prabhu', serialNumber: 1, isActive: true },
  { name: 'HG Damodar Lila prabhu', serialNumber: 2, isActive: true },
  { name: 'HG Vishnu Gaur prabhu', serialNumber: 3, isActive: true },
  { name: 'HG Dwarikanath Hrishikesh prabhu', serialNumber: 4, isActive: true },
  { name: 'HG Dayalu Kanhai prabhu', serialNumber: 5, isActive: true },
  { name: 'HG Dhananjay Jagannath prabhu', serialNumber: 6, isActive: true },
  { name: 'HG Champak Gaur prabhu', serialNumber: 7, isActive: true },
  { name: 'HG Gautam Hari Prabhu', serialNumber: 8, isActive: false },
  { name: 'HG Adbhut Narsimha prabhu', serialNumber: 9, isActive: true },
  { name: 'HG Santipur Chandra parbhu', serialNumber: 10, isActive: true },
  { name: 'HG Abhirama Govind prabhu', serialNumber: 11, isActive: false },
  { name: 'HG Kanu Mohan Prabhu', serialNumber: 12, isActive: false },
  { name: 'HG Siddha Gauranga Pr', serialNumber: 13, isActive: true },
  { name: 'HG Karbhajana muni prabhu', serialNumber: 14, isActive: true },
  { name: 'HG Ashutosh Hari pr', serialNumber: 15, isActive: true },
  { name: 'HG Rakshak Nitai pr', serialNumber: 16, isActive: true },
  { name: 'HG Devavrata Pr', serialNumber: 17, isActive: true },
  { name: 'HG Krishna Govind pr', serialNumber: 18, isActive: true },
  { name: 'HG Aradhya Krishna pr', serialNumber: 19, isActive: true },
  { name: 'HG Arjun Krishna pr', serialNumber: 20, isActive: true },
  { name: 'HG Jagannath pr', serialNumber: 21, isActive: true },
  { name: 'HG Radha Madanmohan pr', serialNumber: 22, isActive: true },
  { name: 'HG Sevapriya Vaishnav Pr', serialNumber: 23, isActive: true },
  { name: 'HG Purna Vrajesh Pr', serialNumber: 24, isActive: true },
  { name: 'HG Srikant pr', serialNumber: 25, isActive: true },
  { name: 'HG Raghav Kripa Pr', serialNumber: 26, isActive: true },
  { name: 'HG Abhay Hari Pr', serialNumber: 27, isActive: true },
  { name: 'HG Kaliya Krishna pr', serialNumber: 28, isActive: true },
  { name: 'HG Krishna Chaitanya pr', serialNumber: 29, isActive: true },
  { name: 'HG Haridas pr', serialNumber: 30, isActive: true },
  { name: 'HG Vamshidhari pr', serialNumber: 31, isActive: true },
  { name: 'HG Abhimanyu Pran pr', serialNumber: 32, isActive: true },
  { name: 'HG Vishwaroop Pr', serialNumber: 33, isActive: true },
  { name: 'HG Anand Gauranga Pr', serialNumber: 34, isActive: true },
  { name: 'HG Adi Keshav Pr', serialNumber: 35, isActive: true },
  { name: 'HG Adi Jagannath Pr', serialNumber: 36, isActive: true },
  { name: 'HG Dashavtar Pr', serialNumber: 37, isActive: true },
  { name: 'Bh. Gopi Pr', serialNumber: 38, isActive: true },
  { name: 'HG Rishabh Hari Pr', serialNumber: 39, isActive: true },
  { name: 'Bh. Amit Pr', serialNumber: 40, isActive: true },
];

const APR_P = 'PPPP PPPPPPP PPPPPPP PPPPPPP PPPPP';
const MAY_P = 'PPP PPPPPPP PPPPPPP PPPPPPP PPPPPPP';
const JUN_P = 'PPPPPPP PPPPPPP PPPPPPP PPPPPPP PP';

export const APR_JUN_2026: MonthSeedBlock[] = [
  // ======================== APRIL 2026 (30 days) ========================
  {
    year: 2026,
    month: 4,
    days: 30,
    weekSlices: [
      [1, 4],
      [5, 11],
      [12, 18],
      [19, 25],
      [26, 30],
    ],
    devotees: [
      { name: 'HG Adikarta prabhu', progs: [APR_P, APR_P, APR_P, APR_P] },
      { name: 'HG Damodar Lila prabhu', progs: [APR_P, APR_P, APR_P, APR_P] },
      {
        name: 'HG Vishnu Gaur prabhu',
        progs: ['PPPP PPLLLLP PPPPPPP PPPPPPP PPPPP', APR_P, APR_P, APR_P],
      },
      {
        name: 'HG Dayalu Kanhai prabhu',
        progs: [
          'PPPP PPPPPPP PPAAPPP PPPPPPP PPPPP',
          'PPPP PPPPPPP PPAAPPP PPPPPPP PPPPP',
          'PPPP PPPPPPP PPAAPPP PPPPPPP PPPPP',
          'PPPP PPPPPPP PPAAPPP PPPPPPP PPPPP',
        ],
      },
      {
        name: 'HG Dhananjay Jagannath prabhu',
        progs: ['PPPP PPPPLPP PLPPPPP PPPPPPP PPPPP', APR_P, APR_P, APR_P],
      },
      {
        name: 'HG Champak Gaur prabhu',
        progs: [
          APR_P,
          APR_P,
          'PPPP PAPPPPP PPPPPPP PPPPPPP PPPPP',
          'PPPP PAPAPPP PPPAPPP PPAPPPP PPPPP',
        ],
      },
      {
        name: 'HG Adbhut Narsimha prabhu',
        progs: [
          'ALPP PPLPAAA PPPLLLP PAAPPLA AAAAA',
          'PPPP PAPPPAP PPPPPPP PAAPPPA AAPAA',
          'PPPP PPPPPAP PPPPPPP PAAPPPA APPAA',
          'PPPP PPPPPPP PPPPPPP PAPPPAA APPAA',
        ],
      },
      { name: 'HG Siddha Gauranga Pr', progs: [APR_P, APR_P, APR_P, APR_P] },
      {
        name: 'HG Karbhajana muni prabhu',
        progs: [
          'PPPP PPPPPAP APPAPPP PPPPPPP PPPPP',
          'PPPP PPPPPAP APPAPPP PPPPPPP PPPPP',
          'PPPP PPPPPPP APPPPPP PPPPPPP PPPPP',
          'PPPP PPPPPPP APPPPPP PPPPPPP PPPPP',
        ],
      },
      {
        name: 'HG Ashutosh Hari pr',
        progs: [
          'PPPP PPPLPLA LPPPLPP PPPPPAP PPPLP',
          'PPPP PPPPPPP PPPPPPP PPPPPAP PPPPP',
          'PAPP PPPPPPP PPPPPPP PPPPPPP PPPPP',
          'PAPP PPPPPPP PPPPPPP PPPPPPP PPPPP',
        ],
      },
      {
        name: 'HG Rakshak Nitai pr',
        progs: [
          APR_P,
          APR_P,
          'PPPP PPPPPAA PPPPPPP PPPPPPP PPPPP',
          APR_P,
        ],
      },
      { name: 'HG Devavrata Pr', progs: [APR_P, APR_P, APR_P, APR_P] },
      {
        name: 'HG Krishna Govind pr',
        progs: [
          'PLLL LLPPPLL PLLLPPP LPPPPPP PPPPP',
          'PPPP PPPPPPP PPPPPPP PPPPPPP PPAPP',
          APR_P,
          APR_P,
        ],
      },
      { name: 'HG Aradhya Krishna pr', progs: [APR_P, APR_P, APR_P, APR_P] },
      {
        name: 'HG Arjun Krishna pr',
        progs: [
          APR_P,
          APR_P,
          APR_P,
          'PPPP PPPPPPP PPPPPPP PPPPPAP PPPAP',
        ],
      },
      {
        name: 'HG Jagannath pr',
        progs: [
          'PPPP PPPPPPP PPPPPPA LPPPPPL LPPPP',
          'PPPP PPPPPPP PPPPPPA PPPPPPP PPPPP',
          'PPPP PPPPPPP PPPPPPA PPPPPPP APPPA',
          'PPPP PPPPPPP PPPPPPP PPPPPPP APPPA',
        ],
      },
      {
        name: 'HG Radha Madanmohan pr',
        progs: [
          APR_P,
          'PPPP PPPPPPP PPPPPPP APPPPPP PPPPP',
          'PPPP PPPPPPP PPPPPPP APPPPPP PPPPA',
          'PPPP PPPPPPP PPPPPPP AAPPPPP PPPPA',
        ],
      },
      {
        name: 'HG Sevapriya Vaishnav Pr',
        progs: [
          'PPPP PPPPPPP PPPPPPP PPPPPPP PPLPP',
          APR_P,
          APR_P,
          APR_P,
        ],
      },
      {
        name: 'HG Purna Vrajesh Pr',
        progs: [
          APR_P,
          'PPPP PPPPPPP PPPPPPP PPPPPAA PAPPP',
          'PPPP PPPPPPP PPPPPPP PPPPPPA PAPAP',
          'PAAP PPPPPPP PAPPPPP PPPPPAP PAPAA',
        ],
      },
      {
        name: 'HG Srikant pr',
        progs: [
          'PPPP PPPPPPP PPPPPAL APPPPPP PPPLP',
          'PPPP PPPPPPP PPPPPAP APPPPPP PPPPP',
          'PPPP PPPPPPP PPPPPPP APPPPPP PPPPP',
          'PPPP PPPPPPP PPPPPPP APPPPPP PPLPP',
        ],
      },
      { name: 'HG Raghav Kripa Pr', progs: [APR_P, APR_P, APR_P, APR_P] },
      {
        name: 'HG Abhay Hari Pr',
        progs: [
          'PPPP PAPPPPP PPPPPPP PPPPPPP PPPPP',
          'PPPP PAPPPPP PPPPPPP PPPPPPP PPPPP',
          'PPPP PAPPPPP PPPPPPP PPPPPPP PPPPP',
          'PPPP PAPPPPP PPPPPPP PPPPPPP PPPPP',
        ],
      },
      {
        name: 'HG Kaliya Krishna pr',
        progs: [
          'PPPP APPPPPP PPPLPLP LPPPPPP PPPPP',
          'PPPP PPPPPPP PPPPPPP PPPPPPP PPAAA',
          'PPPP PPPPPPP PPPPPPP PPPPPPP PPPPA',
          'PPPP PPPPPPP PPPPPPP PAPPPPP PAPPP',
        ],
      },
      {
        name: 'HG Krishna Chaitanya pr',
        progs: [
          'PPPP PPPPPPP PPPAPPP LPPPPAP PPPPP',
          'PPPP PPPPPPP PPPAPPP PPPPPAP PPPPP',
          'PPPP PPPPPPP PPPAPPP PPPPPAP PPPPP',
          'PPPP PPPPPPP PPPAPPP PPPPPAP PPPPP',
        ],
      },
      { name: 'HG Haridas pr', progs: [APR_P, APR_P, APR_P, APR_P] },
      {
        name: 'HG Vamshidhari pr',
        progs: [
          'PPPP PPPPPPP PLPAPPL PPPPPPP PPPPP',
          'PPPP PPPPPPA PPPAPPP PPPPPAP PPPPP',
          'PPPP PPPPPPA PPPPPPP PPPPPAP PPPPP',
          'PPPP PPPPPPP PPPPPPP PPPPPAP PPPPP',
        ],
      },
      {
        name: 'HG Abhimanyu Pran pr',
        progs: [
          'PPPA PPPPPPA PPPPPAA AAAAAAA AAAAA',
          'PPPP PPPPPPP PPAPPAA AAAAAAA AAAAA',
          'PPPP PPPPPPP PPAPPAA AAAAAAA AAAAA',
          'PPPP PPPPPPP PPPPPAA AAAAAAA AAAAA',
        ],
      },
      {
        name: 'HG Vishwaroop Pr',
        progs: [
          'PPPP PPPPPPP PPPPPPP APAAAAA AAAAA',
          'PPPP PPPPPPP PPPPPPP APAAAAA AAAAA',
          'PPPP PPPPPPP PPPPPPP APAAAAA AAAAA',
          'PPPP LAPPPPP PPAPPPP AAAAAAA AAAAA',
        ],
      },
      {
        name: 'HG Anand Gauranga Pr',
        progs: [
          'PPPP PPPPPPP PPPPPPP PAPPPAP PPPLP',
          'PPPP PPPPPPP PPPPPPP PAPPPAP PPPPP',
          'PPPP PPPPPPP PPPPPPP PAPPPAP PPPPP',
          'PPPP PPPPPPP PPPPPPP PAPPPAP PPPPP',
        ],
      },
      {
        name: 'HG Adi Keshav Pr',
        progs: [
          'PPPP PPPPPPP PPPPPPP PPPPAAP PPPPP',
          'PPPP PPPPPPP PPPPPPP PPPPAAP PPPPP',
          'PPPP PAPPPPP PPPPPPP PPPPAAP PPPPP',
          'PPPP PPPPPPP PPPPPPP PPPPAAP PPPPP',
        ],
      },
      {
        name: 'HG Adi Jagannath Pr',
        progs: [
          'LLLL LLLLLLL LLLLLLL PPPPPLL LLLLL',
          APR_P,
          APR_P,
          APR_P,
        ],
      },
      {
        name: 'HG Dashavtar Pr',
        progs: [
          'PPPP PPPPPPP PPPPPPP PPPPPAP PPPPP',
          'PPPP PPPPPPP PPPPPPP PPPPPAP PPPPP',
          'PPPP PPPPPPP PPPPPPP PPPPPAP PPPPP',
          'PPPP PPPPPPP PPPPPPP PPPPPAP PPPPP',
        ],
      },
      {
        name: 'Bh. Gopi Pr',
        progs: [
          'PPPP PPPPPPP PPPPPPP PPPPPAP PPPPP',
          'PPPP PPPPPPP PPPPPPP PPPPPAP PPPPP',
          APR_P,
          APR_P,
        ],
      },
    ],
  },

  // ======================== MAY 2026 (31 days) ========================
  {
    year: 2026,
    month: 5,
    days: 31,
    weekSlices: [
      [1, 3],
      [4, 10],
      [11, 17],
      [18, 24],
      [25, 31],
    ],
    devotees: [
      { name: 'HG Adikarta prabhu', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
      { name: 'HG Damodar Lila prabhu', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
      { name: 'HG Vishnu Gaur prabhu', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
      { name: 'HG Dwarikanath Hrishikesh prabhu', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
      {
        name: 'HG Dayalu Kanhai prabhu',
        progs: [
          'PPP PPPPPPP PPPPPPP PPAPPPP PPPAPPP',
          'PPP PPPPPPP PPPPPPP PPAPPPP PPPAPPP',
          'PPP PPPPPPP PPPPPPP PPAPPPP PPPAPPP',
          'PPP PPPPPPP PPPPPPP PPAPPPP PPPAPPP',
        ],
      },
      {
        name: 'HG Dhananjay Jagannath prabhu',
        progs: [
          'PPP PPPPPPP PPPPPPP PLPPPPP PPPPPPP',
          MAY_P,
          MAY_P,
          'PPP PPPPPPP PPPPPPP PPPPPPP PPPPPPA',
        ],
      },
      {
        name: 'HG Champak Gaur prabhu',
        progs: [
          MAY_P,
          MAY_P,
          MAY_P,
          'PPP PPPPPPP PPPAPPP PAPPPPP PPPPPPP',
        ],
      },
      {
        name: 'HG Adbhut Narsimha prabhu',
        progs: [
          'PPL PAAPPAA PPPAAAP ALPPPPP PPPPAPA',
          'PPP PAPPAAP PPPAPPP PPPPPPP PPPPPPP',
          'PPP PAPPAAP PPPAPPP PPPPPPP PPPPPPP',
          'PPP PAPPAAP PPPAPPP PPPPPPP PPPPPPA',
        ],
      },
      { name: 'HG Siddha Gauranga Pr', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
      {
        name: 'HG Karbhajana muni prabhu',
        progs: [
          'PPP PPPPPAP PPPPPPP APPPPPA AAAAAAA',
          'PPP PPPPPAP PPPPPPP PPPPPPA AAAAAAA',
          'PPP PPPPPPP PPPPPPP PPPAPPA AAAAAAA',
          'PPP PPPPAPP PAPAPPP PPPPPPA AAAAAAA',
        ],
      },
      {
        name: 'HG Ashutosh Hari pr',
        progs: [
          'PPP PLPPPAL LPPPPPP PPPPPPP PPPPPPP',
          MAY_P,
          MAY_P,
          MAY_P,
        ],
      },
      { name: 'HG Rakshak Nitai pr', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
      { name: 'HG Devavrata Pr', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
      {
        name: 'HG Krishna Govind pr',
        progs: [
          'LLP PPPPPAP LLLPALL PLPPPPP PPPPLPP',
          'PPP PPPPPPP PPPAPPP PPPPPPP PPPAPPP',
          'PPP PPPPPPP PPPAPPP PPPPPPP PPPPPPP',
          'PPP PPPPPPP PPPAPPP PPPPPPP PPPPPPP',
        ],
      },
      {
        name: 'HG Arjun Krishna pr',
        progs: [
          'PPP PPPPPPP PPPPPPP PPPPPPP LPPPPPP',
          MAY_P,
          MAY_P,
          MAY_P,
        ],
      },
      {
        name: 'HG Jagannath pr',
        progs: [
          'AAA PPPPPPA LPAAPPP APPPPPP PLPAPAA',
          'AAA PPPPPPA PPAAPPP APPPPPP PPPAAAA',
          'AAA PPPPPPA PPAAPPP PPPPPPP PPPAAAA',
          'AAA PPPPPPA PPAAPPP PPPPPPP PPPAAAA',
        ],
      },
      {
        name: 'HG Radha Madanmohan pr',
        progs: [
          'PPP AAAAAAP PPPPPPP PPPPPPP PPPPPPP',
          'PPP AAAAAAP PPPPPPP PPPPPPP PPPPPPP',
          'PPP AAAAAAP PPPPPPP PPPPPPP PPPAAAA',
          'PPP AAAAAAP PPPPPPP PPPPPPP PPPAAAA',
        ],
      },
      { name: 'HG Sevapriya Vaishnav Pr', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
      {
        name: 'HG Purna Vrajesh Pr',
        progs: [
          'PPP PPPLPPP PPPPPPP PPPPPPP PPPPPPP',
          'PPP AAAPPAP PPPPPAP PPPPPPP PPPAPPP',
          'PPP PPPPPPP PPPPPPP PPPPPPP PPPAPPP',
          'PPP PPPPPPA PPPPPPP PPPPPPP PPPAPPP',
        ],
      },
      {
        name: 'HG Srikant pr',
        progs: [
          'PPP PPPPPPP LPLPPLP LPPPPPP PPPAAAA',
          'PPP PPPPPPP PPPPPPP PPPAPPP PPPAAAA',
          'PPP PPPPPPP PPPPPPP PPPPPPP PPPAAAA',
          'PPP PPPPPPP PPPPPPP PPPPPPP PPPAAAA',
        ],
      },
      { name: 'HG Raghav Kripa Pr', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
      {
        name: 'HG Abhay Hari Pr',
        progs: [
          'PPP PPPPPPP PPPPAPA AAAAAAA PPPPPPP',
          'PPP PPPPPPP PPPPPAA AAAAAAA PPPPPPP',
          'PPP PPPPPPP PPPPPAA AAAAAAA PPPPPPP',
          'PPP PPPAPPA PPPPAAA AAAAAAA PPPPPPP',
        ],
      },
      {
        name: 'HG Kaliya Krishna pr',
        progs: [
          MAY_P,
          MAY_P,
          'PPP PPPPPPP PPPPPPP PPPPPPP PPPPPAA',
          MAY_P,
        ],
      },
      {
        name: 'HG Krishna Chaitanya pr',
        progs: [
          'PPP PPPLALP PPAPPPP PPPPPPP PPPPPPP',
          'PPP PPPPAPP PPPPPPP PPPPPPP PPPPPPP',
          'PPP PPPPAPP PPAPPPP PPPPPPP PPPPPPP',
          'PPP PPPPAPP PPAPPPP PPPPPPP PPPPPPP',
        ],
      },
      {
        name: 'HG Haridas pr',
        progs: [
          'PPP PPPPPPP PPPAAPP PPPPPPP PPPPPPP',
          'PPP PPPPPPP PPPAAPA PPPPPPP PPPPPPP',
          MAY_P,
          MAY_P,
        ],
      },
      {
        name: 'HG Vamshidhari pr',
        progs: [
          'PPP PPPPPPP LPPPPPP PAPPPPP PPPAAPA',
          'PPP PPPPAPP PPPPPPP PPPPPPP PPPPPPP',
          MAY_P,
          MAY_P,
        ],
      },
      {
        name: 'HG Abhimanyu Pran pr',
        progs: [
          'PPP APPPPPP APPPPPA AAAAAAA AAAAAA.',
          'PPP PPPPPPP PPPAPPA AAAAAAA AAAAAA.',
          'PPP PPPPPPP PPPAPPA AAAAAAA AAAAAA.',
          'PPP PPPPPPP PPPPPPA AAAAAAA AAAAAA.',
        ],
      },
      {
        name: 'HG Vishwaroop Pr',
        progs: [
          'PPP PPPPPPA AAAPPAA AAAPAAA AAAAAAA',
          'PPP PPPPPPA PAAPPPP PPPPPPP AAAAAAA',
          'PPP PPPPPPA PAPPPPP PPPPPPP AAAAAAA',
          'PPP PPPAPPP PPPPPPP PPPPPPP AAAAAAA',
        ],
      },
      {
        name: 'HG Anand Gauranga Pr',
        progs: [
          'PPP PPPPPPP PPPPPPP PPAPPPP PPPAPPP',
          'PPP PPPPPPP PPPPPPP PPAPPPP PPPPPPP',
          'PPP PPPPPPP PPPPPPP PPAPPPP PPPPPPP',
          'PPP PPPPPPP PPPPPPP PPAPPPP PPPPPPP',
        ],
      },
      {
        name: 'HG Adi Keshav Pr',
        progs: [
          'PPP PPPPAPP PPPPPPA PPPPPPP PPPAAAA',
          'PPP PPPPAPP PPPPPPA PPPPPPP PPPAAAA',
          'PPP PPPPAPP PPPPPPA PPPPPPP PPPAAAA',
          'PPP PPPPAPP PPPPPPA PPPPPPP PPPAAAA',
        ],
      },
      {
        name: 'HG Adi Jagannath Pr',
        progs: [
          'PLL LLLLLLL LLLALLL LLLLPPP LPPPAPL',
          MAY_P,
          MAY_P,
          MAY_P,
        ],
      },
      {
        name: 'HG Dashavtar Pr',
        progs: [
          'PPP PPPPPLP PLLPPPP PPPPPPP LLAAAPP',
          'PPP PPPPPPP PAPPPPP PPPPPPP PPAAAPP',
          'PPP APPPPPP PPPPPPP PPPPPPP PAAPPPP',
          'PPP PPPPPPP PPPLPPP PPPPPPP PPAAAPP',
        ],
      },
      { name: 'Bh. Gopi Pr', progs: [MAY_P, MAY_P, MAY_P, MAY_P] },
    ],
  },

  // ======================== JUNE 2026 (30 days) ========================
  {
    year: 2026,
    month: 6,
    days: 30,
    weekSlices: [
      [1, 7],
      [8, 14],
      [15, 21],
      [22, 28],
      [29, 30],
    ],
    devotees: [
      { name: 'HG Adikarta prabhu', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      { name: 'HG Damodar Lila prabhu', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      { name: 'HG Vishnu Gaur prabhu', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      {
        name: 'HG Dwarikanath Hrishikesh prabhu',
        progs: [
          JUN_P,
          JUN_P,
          JUN_P,
          'PPPPPPP PPPPPPP PPPPPPP APPPPPP PP',
        ],
      },
      {
        name: 'HG Dayalu Kanhai prabhu',
        progs: [
          'PPPPPPP PPPAPPP PPPPPPP PPPPPPA PP',
          'PPPPPPP PPPAPPP PPPPPPP PPPPPPA PP',
          'PPPPPPP PPPAPPP PPPPPPP PPPPPPA PP',
          'PPPPPPP PPPAPPP PPPPPPP PPPPPPA PP',
        ],
      },
      { name: 'HG Dhananjay Jagannath prabhu', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      {
        name: 'HG Champak Gaur prabhu',
        progs: [
          JUN_P,
          'PPPPPPP PPPPPAP PPPPPPP PPPPPPP PP',
          JUN_P,
          'PPPAPPP PPPPAPP PPPPPPP PPPPPPP PP',
        ],
      },
      {
        name: 'HG Adbhut Narsimha prabhu',
        progs: [
          'PPPPPPP LPPPLAL LLPPALP LAAAPAA AA',
          'PPPPPPP PPPPPPP PAPPPAP PAAAPAA AA',
          'PPPPPPP PPPPPPP PPPPAPP PAAAPAA AA',
          'PPPAPPA PPPPPPP PPPPAPP PAAAAAA AA',
        ],
      },
      { name: 'HG Siddha Gauranga Pr', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      {
        name: 'HG Karbhajana muni prabhu',
        progs: [
          'PPPPPAP PAPPAAA PPPPAPP PPAPPPP PA',
          'PPPPPAP PPPPAAA PPPPAPP PPAPPAP PA',
          'PPPPPPP PPPPAAP PPPPPPP AAPPPAP PA',
          'PPPPPPP PPPPAAP PPPPPPP AAPAPAP PA',
        ],
      },
      {
        name: 'HG Ashutosh Hari pr',
        progs: [
          'PPPPPPP PPPPPPP PPPPPPP PPPPLLP PP',
          JUN_P,
          JUN_P,
          JUN_P,
        ],
      },
      { name: 'HG Rakshak Nitai pr', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      { name: 'HG Devavrata Pr', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      {
        name: 'HG Krishna Govind pr',
        progs: [
          'LLPPPPP PAPLLLP ALLPLPP PPPPPPL PP',
          'PPPPPPP PPPPPPA PPPPPPP PPPPPPP PP',
          'PPPPPPP PPPPPPA PPPPPPP PPPPPPP PP',
          'PPPPPPP PPPPPPA PPPPPPP PPPPPPP PP',
        ],
      },
      {
        name: 'HG Arjun Krishna pr',
        progs: [
          'PPPPPPP PPPPPPP PPPPPPP PPPLPPP PP',
          JUN_P,
          JUN_P,
          JUN_P,
        ],
      },
      {
        name: 'HG Jagannath pr',
        progs: [
          'AAAPPPP PPALPAA PPPPPAP PPPLPAP AA',
          'AAAPPPP PPAPPAA PPPPPAP PPPPPAP AA',
          'AAAPPPP PPAPPAA PPPPPPP PPPPPAP AA',
          'AAAPPPP PPAPPAA PPPPPPP PPPPPAP AA',
        ],
      },
      {
        name: 'HG Radha Madanmohan pr',
        progs: [
          'PPPPAPP AAAPPPP PPPPPPP PPPPPPP PP',
          'PPPAPAP AAAPPPP PPPPPPP PPPPPPP PP',
          'PPAPPAP AAAPPPP PPPPPPP PPPPPPP PP',
          'PPAPPPP AAAPPPP PPPPPPP PPPPPPP PP',
        ],
      },
      { name: 'HG Sevapriya Vaishnav Pr', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      {
        name: 'HG Purna Vrajesh Pr',
        progs: [
          JUN_P,
          'PPPPPPP PPPPPPP PPAPPPP PPPPPPP PP',
          'PPPPPPP PPPPPPP PPAPPPP PPPPPPP PP',
          'PAPAPPP PPPAPPP PPAPPPP APPPPPP PP',
        ],
      },
      {
        name: 'HG Srikant pr',
        progs: [
          'PPPPPPP PPPPPPP PPPPPPP PPPPPPP AA',
          'PPPPPPP PPPPPPP PPPPPPP PPPPPPP AA',
          'PPPPPPP PPPPPPP PPPPPPP PPPPPPP AA',
          'PPPPPPP PPPPPPP PPPPPPP PPPPPPP AA',
        ],
      },
      { name: 'HG Raghav Kripa Pr', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      {
        name: 'HG Abhay Hari Pr',
        progs: [
          'PPPPAAP PPPPPPP PPPPPPP PPPPPPP PA',
          'PPPPAAP PPPPPPP PPPPPPP PPPPPPP AA',
          'PPPPAAP PPPPPPP PPPPPPP PPPPPPP AA',
          'PPPPAPP PPPPAPA PPPPPPP PPPPPPP AA',
        ],
      },
      {
        name: 'HG Kaliya Krishna pr',
        progs: [
          'PPPLPPP PPPPAPP PPLPPPP PPPPAPA AA',
          'PPPPPPP PPPPAPP PPPPPPP PPPPAAA AA',
          'PPPPPPP PPPPPPP PPPPPPP PPPPAAA AA',
          'PPPPPPP PPPPPAA PPAPPPP PPPPAAA AA',
        ],
      },
      { name: 'HG Krishna Chaitanya pr', progs: [JUN_P, JUN_P, JUN_P, JUN_P] },
      {
        name: 'HG Haridas pr',
        progs: [
          'PPPPPPP PPPPAAP PPPPPPP PPPPPPP PP',
          'PPPPPPP PPPPAAP PPPPPPP PPPPPPP PP',
          'PPPPPPP PPPPPAP PPPPPPP PPPPPPP PP',
          'PPPPPPP PPPPPAP PPPPPPP PPPPPPP PP',
        ],
      },
      {
        name: 'HG Vamshidhari pr',
        progs: [
          'PPPPAAP PPPPPPP PPPPPAP PPPPPPP PP',
          'PPPPAAP PPPPPPP PPPPPPP PPPPPPP PP',
          'PPPPAAP PPPPPPP PPPPPPP PPPPPPP PP',
          JUN_P,
        ],
      },
      {
        name: 'HG Vishwaroop Pr',
        progs: [
          'PPPPAPP PPPPPPP PPPPPAP PPPPPPP PP',
          'PPPPAPP PPPPPPP PPPPPAP PPAPPPA PP',
          'PPAPAPP PAPPPPP PPPPPAP PPPPPPA PP',
          'PAPPAAP PPPPPPP PAAPPAP PPPPPAP PP',
        ],
      },
      {
        name: 'HG Anand Gauranga Pr',
        progs: [
          'PPPPPPP PPPPPPP PPAPPPP PPPPPPP PP',
          'PPPPPPP PPPPPPP PPAPPPP PPPPPPP PP',
          'PPPPPPP PPPPPPP PPAPPPP PPPPPPP PP',
          'PPPPPPP PPPPPPP PPAPPPP PPPPPPP PP',
        ],
      },
      {
        name: 'HG Adi Keshav Pr',
        progs: [
          'PPPPPPA APPPPPP APPPPPP PPPAPPP PP',
          'PPPPPPA APPPPAP APPPPPP PPPAPPP PP',
          'PPPPPPA APPPPAA APPPPPP PPPPAPP PP',
          'PPPPPPA APPPPPA APPPPPP PPPPAPP PP',
        ],
      },
      {
        name: 'HG Adi Jagannath Pr',
        progs: [
          'LLLPPPP PPPLLLL LPLLLLL LLLLLLL LL',
          JUN_P,
          JUN_P,
          JUN_P,
        ],
      },
      {
        name: 'HG Dashavtar Pr',
        progs: [
          'PPPPPPP PPPPAPP LPPPALP PPPLPPL PL',
          'PPPPPPP PPPPAPP PPPPPPP PPPPPPP PP',
          'PPPPPPP PPPPAPP PPPPPPP PPPPAPP PP',
          'PPPPPPP PPPLAPL PPPPPPP PPPPPPP PP',
        ],
      },
      {
        name: 'Bh. Gopi Pr',
        progs: [
          JUN_P,
          'PPPPPAA APPPAPP PPAPPPP PPPPPPP PP',
          'PPPPPPP PPPPPPP PPAPPPP PPPPPPP PP',
          'PPAPPPP PPPPPPP PPAPAPP PPPPPAA PP',
        ],
      },
    ],
  },
];
