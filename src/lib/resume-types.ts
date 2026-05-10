export type ResumeExperience = {
  company: string;
  role: string;
  start: string;
  end: string;
  bullets: string[];
};

export type ResumeEducation = {
  school: string;
  degree: string;
  start: string;
  end: string;
  details?: string;
};

export type ResumeData = {
  name: string;
  title: string;
  photo?: string; // data URL
  email: string;
  phone: string;
  location: string;
  website?: string;
  profile: string;
  experience: ResumeExperience[];
  education: ResumeEducation[];
  skills: string[];
  languages?: string[];
};

export const emptyResume: ResumeData = {
  name: "",
  title: "",
  email: "",
  phone: "",
  location: "",
  website: "",
  profile: "",
  experience: [],
  education: [],
  skills: [],
  languages: [],
};

export type TemplateId =
  | "classic-sidebar"
  | "minimal-centered"
  | "modern-timeline"
  | "two-column-left"
  | "banner-sections"
  | "elegant-header";