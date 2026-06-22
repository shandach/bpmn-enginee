import type { ProcessDefinition } from '@xmonitor/shared';

const CLIENTS = [
  'Aziz Karimov',
  'Nodira Saidova',
  'Bobur Tashkentov',
  'Malika Yusupova',
  'Sardor Aliyev',
  'Gulnora Rashidova',
];
const BRANCHES = [
  'Yunusabad Branch',
  'Chilanzar Branch',
  'Mirzo Ulugbek Branch',
  'Samarkand Central',
  'Bukhara Branch',
];

const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const rand = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;

export function buildCreditApplication(): Record<string, unknown> {
  const amount = rand(10, 80) * 1000;
  const score = rand(580, 820);
  return {
    clientName: pick(CLIENTS),
    passport: `AA ${rand(1_000_000, 9_999_999)}`,
    branch: pick(BRANCHES),
    loanAmount: `${amount.toLocaleString('en-US')} USD`,
    loanTerm: `${pick([12, 24, 36, 48, 60])} months`,
    monthlyIncome: `${rand(800, 4500).toLocaleString('en-US')} USD`,
    scoringResult: `${score} / 850 (${
      score >= 700 ? 'Low risk' : score >= 640 ? 'Medium risk' : 'High risk'
    })`,
    documents: ['Passport copy.pdf', 'Income statement.pdf', 'Collateral appraisal.pdf'],
    comments: 'Submitted via branch front office.',
  };
}

export function buildPurchaseRequest(): Record<string, unknown> {
  return {
    requestedBy: pick(['IT Department', 'Facilities', 'Security', 'Operations']),
    item: pick(['10x Office laptops', 'Network switches', 'UPS units', 'CCTV cameras']),
    amount: `${rand(3, 25) * 1000} USD`,
    branch: pick(BRANCHES),
    justification: 'Replacement of end-of-life equipment.',
    documents: ['Vendor quote.pdf', 'Specification sheet.pdf'],
  };
}

export function buildBranchOpening(): Record<string, unknown> {
  return {
    proposedName: `${pick(['Sergeli', 'Olmazor', 'Yakkasaray'])} Branch`,
    city: pick(['Tashkent', 'Samarkand', 'Bukhara', 'Andijan']),
    estimatedStaff: rand(8, 24),
    capexBudget: `${rand(80, 250) * 1000} USD`,
    documents: ['Location survey.pdf', 'Budget plan.xlsx'],
  };
}

export function buildFurniture(): Record<string, unknown> {
  return {
    requestedBy: pick(['Facilities', 'HR', 'Operations']),
    items: pick(['20x Office chairs', 'Reception desk', 'Meeting room tables']),
    amount: `${rand(2, 9) * 1000} USD`,
    branch: pick(BRANCHES),
  };
}

/** Pick a mock payload that fits the process being run. */
export function buildInstanceData(def: ProcessDefinition): Record<string, unknown> {
  const key = `${def.id} ${def.name}`.toLowerCase();
  if (key.includes('credit')) return buildCreditApplication();
  if (key.includes('equipment')) return buildPurchaseRequest();
  if (key.includes('branch')) return buildBranchOpening();
  if (key.includes('furniture')) return buildFurniture();
  return { summary: `${def.name} request`, submittedBy: 'Front office', documents: ['Request.pdf'] };
}
