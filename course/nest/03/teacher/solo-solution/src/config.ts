// Настройки школы — внедряются по токену SCHOOL_CONFIG
export const SCHOOL_CONFIG = "SCHOOL_CONFIG";
export type SchoolConfig = { school: string; passMark: number; maxScore: number };
export const config: SchoolConfig = { school: "Школа №5", passMark: 60, maxScore: 100 };
