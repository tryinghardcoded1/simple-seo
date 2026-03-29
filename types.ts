
export enum ToolMode {
  AUDIT = 'AUDIT',
  KEYWORD = 'KEYWORD',
  COMPETITION = 'COMPETITION',
  CONSULTANT = 'CONSULTANT',
  TRACKER = 'TRACKER',
  DIFFICULTY = 'DIFFICULTY',
  BACKLINKS = 'BACKLINKS',
  SETTINGS = 'SETTINGS'
}

export const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia", 
  "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", 
  "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", 
  "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", 
  "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming"
];

export interface ApiSettings {
  keywordKey: string;
  rankKey: string;
  competitorKey: string;
  localSeoKey: string;
}

export interface Attachment {
  name: string;
  mimeType: string;
  data: string; // Base64 string
}

export interface LocalAuditResult {
  url: string;
  date: string;
  localScore: number;
  summary: string;
  doingWell: string[];
  hurtingVisibility: string[];
  healthBreakdown: {
    visibility: number;
    content: number;
    trust: number;
  };
  actionPlan: Array<{
    task: string;
    reason: string;
    impact: 'Low' | 'Medium' | 'High';
  }>;
  mapsGrowthTip: string;
  meta: {
    title: string;
    description: string;
  };
  searchPreview: {
    displayUrl: string;
    title: string;
    snippet: string;
  };
}

export interface KeywordData {
  keyword: string;
  volume: string;
  difficulty: number;
  cpc: string;
  intent: 'Informational' | 'Commercial' | 'Transactional' | 'Navigational';
}

export interface CompetitorData {
  url: string;
  authority: number;
  estimatedTraffic: number;
  topKeywords: string[];
  strengths: string[];
  weaknesses: string[];
}

export interface KeywordPosition {
  keyword: string;
  position: number;
  change: number;
  url: string;
  difficulty: number;
}

export interface DifficultyData {
  keyword: string;
  difficultyScore: number;
  estimatedEffort: string;
  averageDomainAuthority: number;
  averageBacklinks: number;
  topRankingPages: Array<{
    url: string;
    domainAuthority: number;
    backlinks: number;
  }>;
}

export interface BacklinkData {
  url: string;
  totalBacklinks: number;
  referringDomains: number;
  anchorTextDistribution: Array<{
    anchor: string;
    percentage: number;
  }>;
  topBacklinks: Array<{
    url: string;
    domainAuthority: number;
    anchorText: string;
  }>;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  attachments?: Attachment[];
  consultation?: AIConsultationResponse;
}

export interface AIConsultationResponse {
  answer: string;
  successRate: number;
  successRateExplanation: string;
  daysToResult: number;
  conversionRate: number;
  estimatedTraffic: string;
  projectedROI: string;
  investmentAnalysis: string;
  reasoning: string;
  actionItems: string[];
}