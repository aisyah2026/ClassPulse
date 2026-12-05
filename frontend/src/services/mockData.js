// ---------------------------------------------------------------------------
// MOCK DATA — clearly separated placeholder data for Part 1 (UI only).
// In Part 4+ every consumer here will be swapped for real Java-backend API
// responses; the shapes below mirror the planned REST payloads.
// No localStorage is used as an application database.
// ---------------------------------------------------------------------------

export const mockTeacher = {
  id: 'tch-001',
  fullName: 'Dr. Aisyah Rahman',
  email: 'aisyah@um.edu.my',
}

export const mockSessions = [
  {
    id: 'ses-101',
    joinCode: 'K7QP2M',
    title: 'Week 5 — Introduction to Data Structures',
    course: 'FOP WIX1002',
    createdAt: '2026-11-24T09:00:00',
    status: 'ended',
    participantCount: 34,
    questionCount: 5,
    responseCount: 152,
  },
  {
    id: 'ses-102',
    joinCode: 'B3XR8T',
    title: 'Week 6 — Arrays and Counters',
    course: 'FOP WIX1002',
    createdAt: '2026-11-27T14:00:00',
    status: 'active',
    participantCount: 28,
    questionCount: 2,
    responseCount: 51,
  },
  {
    id: 'ses-103',
    joinCode: 'M9DW4L',
    title: 'Week 4 — Loops Revision',
    course: 'FOP WIX1002',
    createdAt: '2026-11-17T10:00:00',
    status: 'ended',
    participantCount: 31,
    questionCount: 4,
    responseCount: 118,
  },
  {
    id: 'ses-104',
    joinCode: 'T5HJ7N',
    title: 'Week 3 — Methods and Parameters',
    course: 'FOP WIX1002',
    createdAt: '2026-11-10T10:00:00',
    status: 'ended',
    participantCount: 29,
    questionCount: 3,
    responseCount: 84,
  },
]

export const mockQuestions = [
  {
    id: 'q-1',
    type: 'mcq',
    text: 'Which of the following correctly declares an array of 10 integers in Java?',
    options: ['int[] arr = new int[10];', 'int arr = new int[10];', 'int arr[10];', 'array int arr = 10;'],
    correctIndex: 0,
    answerKey: 'Option A — standard Java array declaration with size 10.',
    status: 'ended',
    responses: 32,
  },
  {
    id: 'q-2',
    type: 'short',
    text: 'In your own words, explain what an array counter is used for.',
    answerKey: 'A counter tracks how many elements have actually been stored in a partially filled array.',
    rubric: 'Must mention tracking number of valid elements; partial credit for mentioning array size vs elements.',
    status: 'active',
    responses: 19,
  },
  {
    id: 'q-3',
    type: 'mcq',
    text: 'What is the default value of elements in a newly created int array?',
    options: ['null', '0', 'undefined', 'Depends on the compiler'],
    correctIndex: 1,
    answerKey: 'Option B — numeric arrays default to zero.',
    status: 'pending',
    responses: 0,
  },
]

// Answer distribution per option for the currently active MCQ (mock analytics)
export const mockAnswerDistribution = [
  { option: 'A', count: 21 },
  { option: 'B', count: 6 },
  { option: 'C', count: 3 },
  { option: 'D', count: 2 },
]

export const mockConfidenceDistribution = [
  { level: 'Very confident', count: 14 },
  { level: 'Somewhat confident', count: 11 },
  { level: 'Just guessing', count: 4 },
  { level: 'Not sure', count: 3 },
]

export const mockShortAnswers = [
  { id: 'p-8f2a', answer: 'It counts how many slots are actually filled so we do not read empty elements.', confidence: 'Very confident', wordCount: 16 },
  { id: 'p-31bc', answer: 'to track size of array when we add stuff', confidence: 'Somewhat confident', wordCount: 9 },
  { id: 'p-77d9', answer: 'I think it is like a variable that goes up each loop', confidence: 'Just guessing', wordCount: 10 },
  { id: 'p-c4e0', answer: 'Counter stores the number of elements, different from array length which is fixed.', confidence: 'Very confident', wordCount: 13 },
  { id: 'p-92ab', answer: 'no idea', confidence: 'Not sure', wordCount: 2 },
]

export const mockAiInsights = {
  isMock: true, // Part 1 placeholder: real analysis arrives from the Java backend in Part 6
  summary:
    'Most students correctly identified array declaration syntax and the default-value rule. Confidence is generally high, but the short-answer question on array counters reveals a gap between recognising the term and explaining its purpose.',
  misconceptions: [
    'Several students confuse an array counter (number of valid elements) with the array length property.',
    'A minority believe arrays resize automatically when the counter increases.',
  ],
  recommendations: [
    'Demonstrate a partially filled array live, showing the counter vs arr.length side by side.',
    'Add a short exercise where students predict output when reading beyond the counter.',
  ],
  followUpQuestion: 'If an int array has length 10 but a counter of 4, what happens when you print arr[7]?',
}
