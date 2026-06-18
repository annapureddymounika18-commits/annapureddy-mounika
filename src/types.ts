export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  streak: number;
  lastStudyDate?: any;
  totalTimeSpent: number;
}

export interface StudyMaterial {
  explanation: string;
  importantPoints: string[];
  shortNotes: string;
  detailedNotes: string;
  summary: string;
  examples: string[];
  keyFormulas: string[];
  interviewQuestions: { q: string; a: string }[];
  previousYearQuestions: string[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface Flashcard {
  front: string;
  back: string;
}

export interface PYQAnalysis {
  repeatedQuestions: string[];
  frequentlyAskedTopics: string[];
  topicWeightage: { topic: string; weight: string }[];
  difficultyAnalysis: string;
  predictedQuestions: string[];
}

export interface Bookmark {
  id?: string;
  userId: string;
  type: "note" | "quiz" | "flashcard" | "pyq";
  title: string;
  data: any;
  timestamp: any;
}
