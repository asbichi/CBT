import { db } from './firebase';
import { collection, writeBatch, doc, getDocs } from 'firebase/firestore';
import { english60Questions } from '../englishQuestions';
import { HIDE_JAMB_CONTENT, isJambSubject } from './jambArchive';
import { recruitmentQuestions } from './recruitmentQuestions';
import { defaultCandidates } from './defaultCandidates';

const SUBJECTS = ['EXCEL', 'MICROSOFT WORD', 'POWERPOINT', 'ACCESS', 'MATHEMATICS', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY', 'ECONOMICS', 'GOVERNMENT'];
const Q_PER_SUBJECT = HIDE_JAMB_CONTENT ? 150 : 50;

function generateQuestionsForSubject(subject: string) {
  const questions = [];
  const baseTopics: Record<string, Array<{ topic: string; q: string; ans: string; opts: string[] }>> = {
    'MATHEMATICS': [
      { topic: 'Algebra', q: 'Solve for x: 2x + 7 = 19', ans: '6', opts: ['6', '5', '7', '8'] },
      { topic: 'Calculus', q: 'What is the derivative of f(x) = 3x^2 + 4x - 5?', ans: '6x + 4', opts: ['6x + 4', '3x + 4', '6x - 5', '6x'] },
      { topic: 'Trigonometry', q: 'What is the exact value of sin(30°)?', ans: '1/2', opts: ['1/2', '√3/2', '1', '√2/2'] },
      { topic: 'Logarithms', q: 'Evaluate log10(1000).', ans: '3', opts: ['3', '2', '4', '10'] },
      { topic: 'Geometry', q: 'The sum of angles in a triangle is equal to:', ans: '180°', opts: ['180°', '360°', '90°', '270°'] }
    ],
    'PHYSICS': [
      { topic: 'Mechanics', q: 'What is the SI unit of force?', ans: 'Newton (N)', opts: ['Newton (N)', 'Joule (J)', 'Watt (W)', 'Pascal (Pa)'] },
      { topic: 'Optics', q: 'Which type of mirror produces a virtual, erect, and diminished image for all real objects?', ans: 'Convex mirror', opts: ['Convex mirror', 'Concave mirror', 'Plane mirror', 'Parabolic mirror'] },
      { topic: 'Thermodynamics', q: 'Absolute zero temperature is equivalent to:', ans: '-273.15°C', opts: ['-273.15°C', '0°C', '-100°C', '-373.15°C'] },
      { topic: 'Electricity', q: "Ohm's Law is stated mathematically as:", ans: 'V = IR', opts: ['V = IR', 'P = IV', 'F = ma', 'E = mc²'] },
      { topic: 'Waves', q: 'Sound waves are classified as which type of waves?', ans: 'Longitudinal mechanical waves', opts: ['Longitudinal mechanical waves', 'Transverse electromagnetic waves', 'Surface waves', 'Torsional waves'] }
    ],
    'CHEMISTRY': [
      { topic: 'Atomic Structure', q: 'What is the atomic number of Carbon?', ans: '6', opts: ['6', '12', '14', '8'] },
      { topic: 'Periodic Table', q: 'Which element is an alkali metal?', ans: 'Sodium (Na)', opts: ['Sodium (Na)', 'Magnesium (Mg)', 'Aluminum (Al)', 'Chlorine (Cl)'] },
      { topic: 'Acids and Bases', q: 'What is the pH of a neutral aqueous solution at 25°C?', ans: '7', opts: ['7', '0', '14', '1'] },
      { topic: 'Organic Chemistry', q: 'What is the molecular formula of Ethane?', ans: 'C2H6', opts: ['C2H6', 'CH4', 'C2H4', 'C2H2'] },
      { topic: 'Gas Laws', q: 'At STP, one mole of any ideal gas occupies a volume of:', ans: '22.4 dm³', opts: ['22.4 dm³', '24.0 dm³', '11.2 dm³', '44.8 dm³'] }
    ],
    'BIOLOGY': [
      { topic: 'Cell Biology', q: 'Which organelle is known as the powerhouse of the cell?', ans: 'Mitochondrion', opts: ['Mitochondrion', 'Ribosome', 'Golgi apparatus', 'Nucleus'] },
      { topic: 'Genetics', q: 'Who is regarded as the father of modern genetics?', ans: 'Gregor Mendel', opts: ['Gregor Mendel', 'Charles Darwin', 'Louis Pasteur', 'Robert Hooke'] },
      { topic: 'Plant Physiology', q: 'The green pigment in plants responsible for photosynthesis is:', ans: 'Chlorophyll', opts: ['Chlorophyll', 'Carotene', 'Xanthophyll', 'Anthocyanin'] },
      { topic: 'Human Physiology', q: 'Which blood group is known as the universal donor?', ans: 'O negative', opts: ['O negative', 'AB positive', 'A positive', 'B negative'] },
      { topic: 'Ecology', q: 'An organism that makes its own food is called an:', ans: 'Autotroph', opts: ['Autotroph', 'Heterotroph', 'Saprophyte', 'Parasite'] }
    ]
  };

  const genericTopics = [
    { topic: 'General Knowledge', q: `What is the foundational concept in ${subject}?`, ans: `Core principle of ${subject}`, opts: [`Core principle of ${subject}`, 'Alternative concept', 'Secondary law', 'External factor'] },
    { topic: 'Application', q: `How is ${subject} applied in real-world situations?`, ans: `Practical utility in ${subject}`, opts: [`Practical utility in ${subject}`, 'Entertainment only', 'Manual calculation', 'Hypothetical study'] },
    { topic: 'Terminology', q: `Identify the primary terminology used in ${subject}:`, ans: `Standard metric of ${subject}`, opts: [`Standard metric of ${subject}`, 'Unrelated metric', 'Deprecated system', 'Informal notation'] }
  ];

  const pool = baseTopics[subject] || genericTopics;

  for (let i = 0; i < Q_PER_SUBJECT; i++) {
    const base = pool[i % pool.length];
    let difficulty = 'Beginner';
    if (i >= 15 && i < 35) difficulty = 'Middle Class';
    if (i >= 35) difficulty = 'Professional';
    
    let qText = base.q;
    if (i >= pool.length) {
      qText = `(${difficulty} Item #${i + 1}) ` + qText;
    }

    questions.push({
      subject: subject,
      question_type: 'mcq',
      question_text: qText,
      options: base.opts,
      correct_answer: base.ans,
      points: 1,
      difficulty: difficulty,
      topic: base.topic,
      created_at: new Date().toISOString()
    });
  }

  return questions;
}

export async function syncRecruitmentExamDB() {
  try {
    const qCollRef = collection(db, 'questions');
    const existingQSnap = await getDocs(qCollRef);
    const existingQTexts = new Set<string>();
    existingQSnap.forEach((d) => {
      const data = d.data();
      const txt = String(data.question_text || data.text || '').trim().toLowerCase();
      if (txt) existingQTexts.add(txt);
    });

    const toInsert = recruitmentQuestions.filter(
      (q) => !existingQTexts.has(q.text.trim().toLowerCase()),
    );

    const batches = [];
    let currentBatch = writeBatch(db);
    let opCount = 0;

    for (const q of toInsert) {
      const newDocRef = doc(qCollRef);
      currentBatch.set(newDocRef, {
        subject: q.subject || 'Recruitment Aptitude',
        question_type: q.type || 'mcq',
        question_text: q.text,
        options: q.options || [],
        correct_answer: q.correctAnswer,
        points: 1,
        difficulty: q.difficulty || 'Middle Class',
        created_at: new Date().toISOString(),
      });
      opCount++;
      if (opCount === 400) {
        batches.push(currentBatch);
        currentBatch = writeBatch(db);
        opCount = 0;
      }
    }

    // Also clean up any misplaced question-text rows from candidates & ensure all registered candidates exist
    const cCollRef = collection(db, 'candidates');
    const existingCSnap = await getDocs(cCollRef);
    const existingCIds = new Set<string>();
    let cleanedMisplaced = 0;

    existingCSnap.forEach((d) => {
      const cid = String(d.data().candidate_id || '').trim();
      const looksLikeQuestionRow =
        cid.length > 25 ||
        cid.includes('?') ||
        /^[A-D]\.\s+/.test(cid) ||
        cid.startsWith('Correct answers appear');
      if (looksLikeQuestionRow) {
        currentBatch.delete(d.ref);
        cleanedMisplaced++;
        opCount++;
        if (opCount === 400) {
          batches.push(currentBatch);
          currentBatch = writeBatch(db);
          opCount = 0;
        }
      } else if (cid) {
        existingCIds.add(cid);
      }
    });

    let addedCandidates = 0;
    for (const cand of defaultCandidates) {
      if (!existingCIds.has(cand.id)) {
        const newCandRef = doc(cCollRef);
        currentBatch.set(newCandRef, {
          candidate_id: cand.id,
          first_name: cand.firstName,
          last_name: cand.lastName,
          password: cand.id,
          created_at: new Date().toISOString(),
        });
        addedCandidates++;
        opCount++;
        if (opCount === 400) {
          batches.push(currentBatch);
          currentBatch = writeBatch(db);
          opCount = 0;
        }
      }
    }

    if (opCount > 0) {
      batches.push(currentBatch);
    }

    for (const b of batches) {
      await b.commit();
    }

    return {
      success: true,
      message: `Synced ${toInsert.length} recruitment questions (${recruitmentQuestions.length} total active), cleaned ${cleanedMisplaced} misplaced rows from Students, and ensured ${defaultCandidates.length} registered phone-number candidates (${addedCandidates} added).`,
    };
  } catch (error: any) {
    console.error('Error syncing recruitment exam DB:', error);
    return { success: false, message: error.message || 'Failed to sync recruitment database.' };
  }
}

export async function seedQuestionsDB() {
  try {
    const collRef = collection(db, 'questions');
    let allQuestions: any[] = [];

    if (!HIDE_JAMB_CONTENT) {
      const { jambStemQuestions } = await import('./jambStemQuestions');
      const { jambSocialQuestions } = await import('./jambSocialQuestions');
      const { jambArtsQuestions } = await import('./jambArtsQuestions');
      const realJambPool = [
        ...english60Questions,
        ...jambStemQuestions,
        ...jambSocialQuestions,
        ...jambArtsQuestions,
      ];
      realJambPool.forEach(q => {
        allQuestions.push({
          subject: q.subject,
          question_type: q.type || 'mcq',
          question_text: q.text,
          options: q.options || [],
          correct_answer: q.correctAnswer,
          points: q.points || 1,
          difficulty: q.difficulty || 'Middle Class',
          section: q.section || null,
          topic: q.topic || q.subject,
          created_at: new Date().toISOString()
        });
      });
    } else {
      // Add course subjects (excluding JAMB subjects while hidden)
      SUBJECTS.filter(sub => !isJambSubject(sub)).forEach(sub => {
        allQuestions = allQuestions.concat(generateQuestionsForSubject(sub));
      });
    }

    const batches = [];
    let currentBatch = writeBatch(db);
    let opCount = 0;

    for (const q of allQuestions) {
      const newDocRef = doc(collRef);
      currentBatch.set(newDocRef, q);
      opCount++;
      if (opCount === 400) {
        batches.push(currentBatch);
        currentBatch = writeBatch(db);
        opCount = 0;
      }
    }
    
    if (opCount > 0) {
      batches.push(currentBatch);
    }

    for (const b of batches) {
      await b.commit();
    }

    return { 
      success: true, 
      message: HIDE_JAMB_CONTENT
        ? `Successfully seeded ${allQuestions.length} course questions (EXCEL, MICROSOFT WORD, POWERPOINT, ACCESS).`
        : `Successfully seeded ${allQuestions.length} real JAMB UTME questions across all 15 subjects.` 
    };

  } catch (error: any) {
    console.error("Error seeding:", error);
    return { success: false, message: error.message };
  }
}
