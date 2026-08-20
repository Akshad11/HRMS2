export type WorkflowCategory = 'ONBOARDING' | 'OFFBOARDING' | 'INTERVIEWING';

export type FieldType = 'CHECKBOX' | 'TEXT' | 'FILE_UPLOAD' | 'DATE' | 'SELECT';

export interface ChecklistField {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  options?: string[]; // for SELECT type
  description?: string;
}

export interface ChecklistTemplate {
  id: string;
  title: string;
  category: WorkflowCategory;
  description?: string;
  fields: ChecklistField[];
  createdAt: string;
}

export interface CandidateChecklistValue {
  fieldId: string;
  completed: boolean;
  value?: string; // Text answer, choice, date string, or file name
  fileName?: string;
  fileUrl?: string;
  updatedAt?: string;
}

export interface OnboardingCandidate {
  id: string;
  candidateId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password?: string;
  departmentId?: string;
  departmentName?: string;
  designationId?: string;
  designationTitle?: string;
  category: WorkflowCategory;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';
  assignedTemplateId?: string;
  assignedTemplateTitle?: string;
  checklistValues: CandidateChecklistValue[];
  createdAt: string;
}

export interface CompletedHistoryRecord {
  id: string;
  candidateId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  departmentName?: string;
  designationTitle?: string;
  category: WorkflowCategory;
  outcome: 'REJECTED_CANDIDATE' | 'HIRED_TO_ONBOARDING' | 'DEACTIVATED_STAFF' | 'PROMOTED_STAFF';
  assignedTemplateTitle?: string;
  completedAt: string;
  checklistValues: CandidateChecklistValue[];
}

