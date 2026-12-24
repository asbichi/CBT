export const HIDE_JAMB_CONTENT = false;
export const RECRUITMENT_EXAM_FROZEN = true;

export const JAMB_SUBJECTS = new Set<string>([
  'english language',
  'english',
  'mathematics',
  'physics',
  'chemistry',
  'biology',
  'economics',
  'government',
  'commerce',
  'crk',
  'irk',
  'geography',
  'history',
  'literature in english',
  'agricultural science',
  'principles of accounts',
  'jamb',
]);

export const RECRUITMENT_SUBJECTS = new Set<string>([
  'recruitment aptitude',
  'customer service',
  'ict & office skills',
  'verbal reasoning',
  'numerical & retail math',
  'retail & inventory',
  'workplace safety',
  'workplace ethics',
]);

export function isJambSubject(subject?: string): boolean {
  if (!subject) return false;
  return JAMB_SUBJECTS.has(subject.trim().toLowerCase());
}

export function isRecruitmentSubject(subject?: string): boolean {
  if (!subject) return false;
  return RECRUITMENT_SUBJECTS.has(subject.trim().toLowerCase());
}

export function isJambQuestion(q: {
  subject?: string;
  text?: string;
  question_text?: string;
  section?: string;
}): boolean {
  if (isJambSubject(q.subject)) return true;

  const text = (q.text || q.question_text || '').toLowerCase();
  if (
    text.includes('(jamb') ||
    text.includes('jamb utme') ||
    text.includes('jamb 2027')
  ) {
    return true;
  }

  const section = (q.section || '').toLowerCase();
  if (
    section.includes('prescribed novel') ||
    section.includes('wounds to wings') ||
    section.includes('lexis & structure') ||
    section.includes('oral english')
  ) {
    return true;
  }

  return false;
}

export function isRecruitmentQuestion(q: {
  id?: string;
  subject?: string;
}): boolean {
  if (q.id && q.id.startsWith('recruit-')) return true;
  return isRecruitmentSubject(q.subject);
}
