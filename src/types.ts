export type ExerciseType = "CHOICE" | "PREDICT" | "FILL" | "CODE";

export type Choice = {
  id: string;
  text: string;
};

export type Exercise = {
  id: string;
  type: ExerciseType;
  prompt: string;
  code?: string;
  template?: string;
  choices?: Choice[];
  fileName?: string;
  starter?: string;
  solved: boolean;
  explanation?: string;
};

export type LessonLink = {
  id: string;
  title: string;
  exerciseIds: string[];
};

export type Module = {
  id: string;
  title: string;
  summary: string;
  lessons: LessonLink[];
};

export type CourseCard = {
  id: string;
  title: string;
  summary: string;
  level: string;
  accent: string;
  follows?: string;
  startLabel?: string;
  moduleCount: number;
  lessonCount: number;
  exerciseCount: number;
  exerciseIds: string[];
};

export type Course = {
  id: string;
  title: string;
  summary: string;
  level: string;
  accent: string;
  follows?: string;
  startLabel?: string;
  modules: Module[];
};

export type Lesson = {
  id: string;
  courseId: string;
  courseTitle: string;
  moduleId: string;
  moduleTitle: string;
  title: string;
  theory: string;
  exercises: Exercise[];
  previousLessonId?: string;
  nextLessonId?: string;
};

export type Progress = {
  entries: { exerciseId: string; solved: boolean; attempts: number }[];
};

export type SubmitResult = {
  correct: boolean;
  message: string;
  explanation?: string;
  attempts: number;
  solved: boolean;
};
