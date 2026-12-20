export type ResumeSectionLayout = 'entries' | 'onecol' | 'header';

export type ResumeSectionType =
  | 'header'
  | 'summary'
  | 'experience'
  | 'education'
  | 'projects'
  | 'skills'
  | 'custom';

export type EmploymentType =
  | 'full-time'
  | 'part-time'
  | 'internship'
  | 'contract'
  | 'freelance';

export interface DetailFragment {
  boldPrefix?: string;
  text: string;
}

export interface ResumeItem {
  id: string;
  type: string;
  title: string;
  subtitle?: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  details?: (string | DetailFragment)[];
  skills?: string[];
  technologies?: string[];
  employmentType?: EmploymentType;
  gpa?: string;
  isCurrent?: boolean;
  isRemote?: boolean;
  linkUrl?: string;
  linkLabel?: string;
  email?: string;
  phone?: string;
  website?: string;
  linkedin?: string;
  github?: string;
}

export interface ResumeSection {
  id: string;
  title: string;
  sectionType?: ResumeSectionType;
  layout?: ResumeSectionLayout;
  items: ResumeItem[];
}

export type LatexTemplateId = 'rendercv' | 'moderncv' | 'sb2nov';
