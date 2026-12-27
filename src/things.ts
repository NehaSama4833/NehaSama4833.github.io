// Every thing is drawn around the point where it stands on the line. "fill" is the colour, printed slightly off, like a cheap poster.
export type Art = Record<string, { fill: [colour: string, shape: string][]; line: string }>;
export const THINGS: Art = {
  projects: { fill: [['paper', 'M-44 6V-62H58V6Z'], ['pink', 'M-19-54-24-106 39-112 44-60Z']], line: 'M-51 0V-68H51V0ZM-17-68V-44M17-68V-44M-25-68-30-118 33-124 38-70M-1-120 1-98' }, // two boxes
  research: { fill: [['paper', 'M-36 6-8-50V-80H18V-50L46 6Z'], ['sage', 'M-26-5-14-28H25L37-5Z']], line: 'M-44 0-15-58V-94M14-94V-58L43 0ZM-24-94H23M-26-34H26M-10-18a4 4 0 1 0 8 0a4 4 0 1 0-8 0M9-26a3 3 0 1 0 6 0a3 3 0 1 0-6 0M-4-112a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4-132a6 6 0 1 0 12 0a6 6 0 1 0-12 0' }, // a flask
  resume: { fill: [['denim', 'M-45-57Q-45-66-36-66H50Q59-66 59-57V-3Q59 6 50 6H-36Q-45 6-45-3Z']], line: 'M-52-63Q-52-72-43-72H43Q52-72 52-63V-9Q52 0 43 0H-43Q-52 0-52-9ZM-20-72V-86Q-20-94-12-94H12Q20-94 20-86V-72M-52-44H52M-8-50V-37H8V-50' }, // a suitcase
  contact: { fill: [['paper', 'M-28-50Q-28-80 1-80H40V-36H-28Z'], ['coral', 'M16-114H36V-102H16Z']], line: 'M0 0V-42M-36-42V-58Q-36-86-7-86H32V-42ZM-36-58Q-36-86-20-86-4-82-4-58V-42M16-86V-114H36V-102H16' }, // a mailbox
  writing: { fill: [['butter', 'M-18-5 20-115 46-106 8 4Z']], line: 'M-8 0-24-12 14-122 40-113 2-3ZM-24-12 2-3M7-102 33-93' }, // a pencil
  community: { fill: [['butter', 'M-24 4Q-48-34-14-72-10-52 2-48 0-72 18-92 50-52 34-8 30 2 20 4Z'], ['pink', 'M-10-8Q-14-26 0-38 14-26 8-10Z']], line: 'M-32-4Q-56-42-22-80-18-60-6-56-8-80 10-100 42-60 26-16M-40 0 36-14M-38-14 34 0M-10-14Q-16-32 0-44 16-30 8-16' }, // a fire
  socials: { fill: [['paper', 'M-46-60 6-134V8Z'], ['sage', 'M6-134 52-92 6 8Z']], line: 'M-52-66 0-140 46-98 0 0ZM-52-66 46-98M0-140V0' }, // a kite
};

// One small drawing for every project, and each one is a hint. The colours get their offset when they are drawn (src/shelf.ts).
export const PROJECTS: Art = {
  'plumbline': { fill: [['sage', 'M4-60H38V-46L21-16 4-46Z']], line: 'M-34 0V-114H21V-60M-48 0H-20M-34-94-14-114M4-60H38V-46L21-16 4-46ZM4-46H38' }, // a plumb line
  'Routewise': { fill: [['butter', 'M-32-110H28L44-96 28-82H-32Z'], ['paper', 'M32-70H-28L-44-56-28-42H32Z']], line: 'M0 0V-42M0-70V-82M0-110V-120M-32-110H28L44-96 28-82H-32ZM32-70H-28L-44-56-28-42H32Z' }, // a signpost
  'batchsim': { fill: [['pink', 'M-56-14V-64Q-56-78-42-78H42Q56-78 56-64V-14Z']], line: 'M-42-14H-56V-64Q-56-78-42-78H42Q56-78 56-64V-14H42M-18-14H18M-42-12a12 12 0 1 0 24 0a12 12 0 1 0-24 0M18-12a12 12 0 1 0 24 0a12 12 0 1 0-24 0M-44-64H-20V-44H-44ZM-12-64H12V-44H-12ZM20-64H44V-44H20Z' }, // a bus: nobody leaves until it's full
  'faultline': { fill: [['paper', 'M-34-62Q-56-62-54-82-52-98-34-98-30-120-6-120 16-120 21-102 46-104 50-84 50-62 30-62Z'], ['butter', 'M8-74-16-36H0L-8-2 22-46H6L18-74Z']], line: 'M-12-62H-34Q-56-62-54-82-52-98-34-98-30-120-6-120 16-120 21-102 46-104 50-84 50-62 30-62H18M8-74-16-36H0L-8-2 22-46H6L18-74' }, // a retry storm
  'scalesim': { fill: [['denim', 'M-38-8Q-42-60-14-64H14Q42-60 38-8 38 0 30 0H-30Q-38 0-38-8Z']], line: 'M-38-8Q-42-60-14-64H14Q42-60 38-8 38 0 30 0H-30Q-38 0-38-8ZM-14-64Q0-78 14-64M0-71V-78M-28-56Q-32-104 0-104 32-104 28-56M39-26Q54-32 56-54L66-58M62-72Q70-80 62-88 54-96 62-104' }, // a kettle takes its time
  'behavioral-autoscaler': { fill: [['sage', 'M-28-62H28Q48-62 54-32 60 0 45 0 36 0 24-20H-24Q-36 0-45 0-60 0-54-32-48-62-28-62Z']], line: 'M-28-62H28Q48-62 54-32 60 0 45 0 36 0 24-20H-24Q-36 0-45 0-60 0-54-32-48-62-28-62ZM-28-52V-34M-37-43H-19M18-38a4 4 0 1 0 8 0a4 4 0 1 0-8 0M30-48a4 4 0 1 0 8 0a4 4 0 1 0-8 0M0-62Q-2-82 14-84T26-104' }, // a game controller
  'flowguard': { fill: [['pink', 'M-34 0V-58Q-34-84-8-84H14Q38-84 38-62V-52H16V-60H-6Q-12-60-12-54V0Z'], ['denim', 'M27-40Q14-22 27-18 40-22 27-40Z']], line: 'M-34 0V-58Q-34-84-8-84H14Q38-84 38-62V-52H16V-60H-6Q-12-60-12-54V0M-4-84V-102M-24-102H16M27-40Q14-22 27-18 40-22 27-40Z' }, // a tap decides what flows
  'promptsentinel': { fill: [['paper', 'M-32 0V-78H-42V-110H-25V-98H-9V-110H9V-98H25V-110H42V-78H32V0Z'], ['coral', 'M-10 0V-24Q-10-36 0-36 10-36 10-24V0Z']], line: 'M-32 0V-78H-42V-110H-25V-98H-9V-110H9V-98H25V-110H42V-78H32V0M-42-78H42M-10 0V-24Q-10-36 0-36 10-36 10-24V0M-16-60V-50M16-60V-50' }, // a watchtower
  'fuuin': { fill: [['paper', 'M-34-8V-72Q-34-84-24-90H24Q34-84 34-72V-8Q34 0 26 0H-26Q-34 0-34-8Z'], ['sage', 'M-16-20Q-26-42-10-60 6-68 10-48 14-26 0-14-10-10-16-20Z'], ['butter', 'M6-114H22V-58H6Z']], line: 'M-34-8V-72Q-34-84-24-90H6M22-90H24Q34-84 34-72V-8Q34 0 26 0H-26Q-34 0-34-8ZM6-106H-28V-90M22-106H28V-90M-16-20Q-26-42-10-60 0-64 6-56M10-46Q14-26 0-14-10-10-16-20M-12-40V-38M-4-26V-24M6-114H22V-58H6Z' }, // pickles in a sealed jar. The scanner never opens it
  'regress': { fill: [['paper', 'M-42-70 0-90 42-70 0-50Z'], ['pink', 'M-42-70 0-50V0L-42-20Z']], line: 'M-42-70 0-90 42-70 42-20 0 0-42-20ZM-42-70 0-50 42-70M0-50V0M-4-70a4 3 0 1 0 8 0a4 3 0 1 0-8 0M-34-46a3 4 0 1 0 6 0a3 4 0 1 0-6 0M-16-24a3 4 0 1 0 6 0a3 4 0 1 0-6 0M7-20a3 4 0 1 0 6 0a3 4 0 1 0-6 0M18-34a3 4 0 1 0 6 0a3 4 0 1 0-6 0M29-48a3 4 0 1 0 6 0a3 4 0 1 0-6 0' }, // a die: worse, or unlucky?
  'tsunagi': { fill: [['paper', 'M-36 0V-106H18L36-88V0Z'], ['coral', 'M10-22a10 10 0 1 0 20 0a10 10 0 1 0-20 0']], line: 'M-36 0V-106H18L36-88V0M18-106V-88H36M-22-84H4M-22-68H22M-22-52H22M-24-20Q-18-36-14-22T-6-24 2-20M10-22a10 10 0 1 0 20 0a10 10 0 1 0-20 0' }, // a signed contract
  'driftbench': { fill: [['butter', 'M0-96-30-38H30Z'], ['denim', 'M-54-38H54L34-6H-34Z']], line: 'M0-96-30-38H30ZM0-96V-38M-54-38H54L34-6H-34ZM-62-4Q-54-12-46-4M46-4Q54-12 62-4' }, // a paper boat, drifting
  'nyx': { fill: [['paper', 'M-32-52Q-32-88 0-88 32-88 32-52 32-38 18-38H-18Q-32-38-32-52Z'], ['pink', 'M-28 0Q-30-28 0-28 30-28 28 0Z']], line: 'M-32-52Q-32-88 0-88 32-88 32-52 32-38 18-38H-18Q-32-38-32-52ZM-22-58Q-22-74 0-74 22-74 22-58 22-48 12-48H-12Q-22-48-22-58ZM-8-64V-58M8-64V-58M-32-62H-39V-48H-32M32-62H39V-48H32M-6-38V-28M6-38V-28M-28 0Q-30-28 0-28 30-28 28 0M-24-104a24 6 0 1 0 48 0a24 6 0 1 0-48 0' }, // Nyx, badly drawn
  'mihari': { fill: [['butter', 'M-30-32Q-30-62-8-68-4-92 16-92 36-90 36-70 38-28 4-20-20-18-30-32Z'], ['coral', 'M36-76 52-69 36-62Z']], line: 'M-30-32Q-30-62-8-68-4-92 16-92 36-90 36-70 38-28 4-20-20-18-30-32ZM-30-32-56-18M-27-26-48-10M36-76 52-69 36-62M20-76V-73M-14-46Q6-50 12-32-6-26-14-46M-4-20V0M10-21V0M-10 0H4M4 0H18' }, // a canary, on the lookout
  'pod-neha': { fill: [['pink', 'M0 0-28-52Q-40-108 0-110 40-108 28-52Z'], ['paper', 'M-13-72a13 13 0 1 0 26 0a13 13 0 1 0-26 0']], line: 'M0 0-28-52Q-40-108 0-110 40-108 28-52ZM-13-72a13 13 0 1 0 26 0a13 13 0 1 0-26 0' }, // you are here
};

// The studies that aren't done yet. Nothing is coloured in before the numbers are.
export const RUNNING: Art = {
  'deadheat': { fill: [], line: 'M-38-46a38 38 0 1 0 76 0a38 38 0 1 0-76 0M-8-84V-96H8V-84M-12-104H12M28-76 36-84M0-46V-68M0-46 14-38M0-76V-74M0-18V-16M-30-46H-28M28-46H30' }, // a stopwatch: who comes first?
  'batch-leak': { fill: [], line: 'M-32-76H32L25 0H-25ZM-32-76Q0-122 32-76M-34-76H34M30-46 42-48M50-40Q42-26 50-22 58-26 50-40' }, // a bucket with a leak
};

// The steps on the Résumé page.
export const STEPS: Art = {
  cap: { fill: [['denim', 'M-52-46 0-70 52-46 0-22Z'], ['paper', 'M-30-36 0-22 30-36V-8Q0 8-30-8Z']], line: 'M-52-46 0-70 52-46 0-22ZM-30-36V-8Q0 8 30-8V-36M52-46V-18M46-18H58L55-4H49Z' },
  phone: { fill: [['sage', 'M-26-8V-98Q-26-106-18-106H18Q26-106 26-98V-8Q26 0 18 0H-18Q-26 0-26-8Z'], ['paper', 'M0-34-11-55Q-14-76 0-76 14-76 11-55Z']], line: 'M-26-8V-98Q-26-106-18-106H18Q26-106 26-98V-8Q26 0 18 0H-18Q-26 0-26-8ZM-26-90H26M-26-18H26M-5-98H5M-2-9H2M0-34-11-55Q-14-76 0-76 14-76 11-55ZM-1-60H1' },
  cloud: { fill: [['denim', 'M-30-34Q-52-34-50-52-48-68-32-68-28-90-4-90 18-90 22-73 46-75 50-54 50-34 30-34Z']], line: 'M-12-34H-30Q-52-34-50-52-48-68-32-68-28-90-4-90 18-90 22-73 46-75 50-54 50-34 30-34H12M0 0V-58M-13-45 0-59 13-45' },
  match: { fill: [['paper', 'M-12 0 8-58 17-55-3 0Z'], ['butter', 'M14-54Q-6-72 14-108 38-80 30-62 24-50 14-54Z'], ['coral', 'M14-56Q6-66 16-80 26-66 22-58Z']], line: 'M-12 0 8-58 17-55-2 0M14-54Q-6-72 14-108 38-80 30-62 24-50 14-54ZM14-57Q7-66 16-80 26-66 21-57' },
  pipe: { fill: [['pink', 'M-38-28H-8Q4-28 4-40V-66H32V-34Q32 0-2 0H-38Z'], ['paper', 'M-50-34H-38V0H-50Z'], ['paper', 'M-3-80H39V-66H-3Z']], line: 'M-38-28H-8Q4-28 4-40V-66M32-66V-34Q32 0-2 0H-38M-50-34H-38V0H-50ZM-3-80H39V-66H-3ZM18-92V-104M4-91-5-100M32-91 41-100' },
  mic: { fill: [['butter', 'M-17-84a17 17 0 1 1 34 0V-66a17 17 0 1 1-34 0Z']], line: 'M-17-84a17 17 0 1 1 34 0V-66a17 17 0 1 1-34 0ZM-28-74V-66Q-28-36 0-36 28-36 28-66V-74M0-36V0M-22 0H22M-17-82H-5M-17-70H-5' },
  puzzle: { fill: [['sage', 'M-38 0V-66H-14Q-21-77-12-85-3-92 6-85 15-77 8-66H32V-43Q43-50 51-41 57-33 51-25 43-16 32-22V0Z']], line: 'M-38 0V-66H-14Q-21-77-12-85-3-92 6-85 15-77 8-66H32V-43Q43-50 51-41 57-33 51-25 43-16 32-22V0Z' },
  door: { fill: [], line: 'M-34 0V-110H34V0M-34-110 10-98V-8L-34 0M1-54V-50' }, // it's open. No colour, because nobody has walked through it yet
  pad: PROJECTS['behavioral-autoscaler']!, tower: PROJECTS['promptsentinel']!, plumb: PROJECTS['plumbline']!, flask: { fill: [['paper', 'M-42-3-14-56V-84H12V-55L40-3Z'], ['sage', 'M-32-6-20-32H20L34-6Z']], line: THINGS['research']!.line },
};
