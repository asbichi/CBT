import { Question } from './types';
import { english60Questions } from './englishQuestions';
import { jambStemQuestions } from './lib/jambStemQuestions';
import { jambSocialQuestions } from './lib/jambSocialQuestions';
import { jambArtsQuestions } from './lib/jambArtsQuestions';

export const mockQuestions: Question[] = [
  ...english60Questions,
  ...jambStemQuestions,
  ...jambSocialQuestions,
  ...jambArtsQuestions,
];

export const CANDIDATE_INFO = {
  name: 'Alex Mercer',
  id: 'JAMB-2027-PROJ1',
  examTitle: 'JAMB 2027 Mock Examination',
  subject: 'Multidisciplinary Core'
};

export const EXAM_DURATION_SECONDS = 120 * 60; // 120 minutes
