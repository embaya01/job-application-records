import type { EmploymentType, Remote } from "@/lib/db/schema";
import type { BoardId } from "./detect-board";

export type ExtractedFields = {
  title?: string;
  company?: string;
  location?: string;
  url: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  employmentType?: EmploymentType;
  remote?: Remote;
};

export type ExtractConfidence = "high" | "medium" | "low" | "none";

export type ExtractResult = {
  detectedBoard: BoardId;
  fields: ExtractedFields;
  confidence: ExtractConfidence;
  source: "parser" | "llm" | "none";
  jobDescription?: string;
  warnings?: string[];
};
