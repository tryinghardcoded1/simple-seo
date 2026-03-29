
import { GoogleGenAI, Type } from "@google/genai";
import { LocalAuditResult, KeywordData, CompetitorData, AIConsultationResponse, KeywordPosition, Attachment, DifficultyData, BacklinkData } from "../types";

// Always use named parameter for apiKey and use process.env.API_KEY directly.
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

export const performWebsiteAudit = async (url: string): Promise<LocalAuditResult> => {
  const ai = getAI();
  const systemInstruction = `You are an advanced Local SEO Audit AI built specifically for small and local service businesses.

Your purpose is to analyze a business website and produce a SIMPLE, CLIENT-FRIENDLY Local SEO audit that a non-technical business owner can fully understand.
Focus ONLY on Local SEO and customer visibility.
Do NOT include technical SEO jargon, coding terms, server details, or developer-level explanations.

========================
TARGET AUDIENCE
========================
• Local business owners, service-area businesses, trades, medical, legal, etc.
• Users with no SEO knowledge.

========================
WHAT TO IGNORE COMPLETELY
========================
Do NOT analyze or mention: HTTP status codes, redirect chains, JavaScript or CSS, page speed metrics, Core Web Vitals, server configuration, or technical crawling depth.

========================
AUDIT OBJECTIVES
========================
1. Calculate a Local SEO Score (0–100) based on local keyword usage, Google Business readiness, location/service clarity, trust signals, and content helpfulness.
2. Google Visibility Check: Can Google clearly understand business purpose and location?
3. Google Business Readiness: Schema, name/phone/address consistency.
4. Local Keyword Coverage: Service + city keywords.
5. Service Pages Review: Clarity and local targeting.
6. Content Clarity: Local tone and community mentions.
7. Trust Signals: Reviews, contact info, licenses.
8. Image Signals: Real photos vs stock, location context.

========================
STYLE & TONE RULES
========================
• Simple language only. No technical terms.
• Friendly but professional.
• Explain WHY something matters for local rankings and business impact (calls/leads).

========================
IMPORTANT RULES
========================
• Never overwhelm the user. Max 7 issues.
• Prioritize actions that increase calls and local visibility.
• Output MUST be clean JSON for the dashboard.`;

  const prompt = `Perform a full Local SEO audit for the website: ${url}. 
  Evaluate how clearly the business communicates its services and location to both Google and customers.
  Also, include a Google Search Result Preview simulation.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          localScore: { type: Type.NUMBER },
          summary: { type: Type.STRING },
          doingWell: { type: Type.ARRAY, items: { type: Type.STRING } },
          hurtingVisibility: { type: Type.ARRAY, items: { type: Type.STRING } },
          healthBreakdown: {
            type: Type.OBJECT,
            properties: {
              visibility: { type: Type.NUMBER },
              content: { type: Type.NUMBER },
              trust: { type: Type.NUMBER }
            },
            required: ['visibility', 'content', 'trust']
          },
          actionPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                task: { type: Type.STRING },
                reason: { type: Type.STRING },
                impact: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] }
              },
              required: ['task', 'reason', 'impact']
            }
          },
          mapsGrowthTip: { type: Type.STRING },
          meta: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING }
            },
            required: ['title', 'description']
          },
          searchPreview: {
            type: Type.OBJECT,
            properties: {
              displayUrl: { type: Type.STRING },
              title: { type: Type.STRING },
              snippet: { type: Type.STRING }
            },
            required: ['displayUrl', 'title', 'snippet']
          }
        },
        required: ['localScore', 'summary', 'doingWell', 'hurtingVisibility', 'healthBreakdown', 'actionPlan', 'mapsGrowthTip', 'meta', 'searchPreview']
      }
    }
  });

  const data = JSON.parse(response.text || '{}');
  return { ...data, url, date: new Date().toLocaleDateString() };
};

export const researchKeywords = async (topic: string, state: string): Promise<KeywordData[]> => {
  const ai = getAI();
  const prompt = `Perform localized USA keyword research for the topic: "${topic}" specifically for the state of "${state}". 
  Provide 10 high-value keywords with USA-based volume estimates, local difficulty (considering ${state} competition), CPC in USD, and intent. 
  Focus on keywords local customers in ${state} would actually type.`;
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { 
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            keyword: { type: Type.STRING },
            volume: { type: Type.STRING },
            difficulty: { type: Type.NUMBER },
            cpc: { type: Type.STRING },
            intent: { type: Type.STRING }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || '[]');
};

export const analyzeCompetition = async (domain: string): Promise<CompetitorData[]> => {
  const ai = getAI();
  const prompt = `Identify top 3 SEO competitors for "${domain}". Provide authority scores, traffic, keywords, and SWOT.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { 
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            url: { type: Type.STRING },
            authority: { type: Type.NUMBER },
            estimatedTraffic: { type: Type.NUMBER },
            topKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || '[]');
};

export const trackKeywords = async (domain: string): Promise<KeywordPosition[]> => {
  const ai = getAI();
  const prompt = `Track top 5 keywords for "${domain}". Provide position, change, URL, and difficulty.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { 
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            keyword: { type: Type.STRING },
            position: { type: Type.NUMBER },
            change: { type: Type.NUMBER },
            url: { type: Type.STRING },
            difficulty: { type: Type.NUMBER }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || '[]');
};

export const checkKeywordDifficulty = async (keyword: string): Promise<DifficultyData> => {
  const ai = getAI();
  const prompt = `Analyze the SEO keyword difficulty for "${keyword}". Estimate the effort required to rank organically, considering factors like backlinks and domain authority of top ranking pages.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { 
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          keyword: { type: Type.STRING },
          difficultyScore: { type: Type.NUMBER },
          estimatedEffort: { type: Type.STRING },
          averageDomainAuthority: { type: Type.NUMBER },
          averageBacklinks: { type: Type.NUMBER },
          topRankingPages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                url: { type: Type.STRING },
                domainAuthority: { type: Type.NUMBER },
                backlinks: { type: Type.NUMBER }
              }
            }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || '{}');
};

export const analyzeBacklinks = async (url: string): Promise<BacklinkData> => {
  const ai = getAI();
  const prompt = `Perform a backlink analysis for the website "${url}". Provide total backlinks, referring domains, anchor text distribution, and top backlinks.`;
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: { 
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          url: { type: Type.STRING },
          totalBacklinks: { type: Type.NUMBER },
          referringDomains: { type: Type.NUMBER },
          anchorTextDistribution: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                anchor: { type: Type.STRING },
                percentage: { type: Type.NUMBER }
              }
            }
          },
          topBacklinks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                url: { type: Type.STRING },
                domainAuthority: { type: Type.NUMBER },
                anchorText: { type: Type.STRING }
              }
            }
          }
        }
      }
    }
  });
  return JSON.parse(response.text || '{}');
};

export const askAIConsultant = async (query: string, appData: any, budget?: string, attachments: Attachment[] = []): Promise<AIConsultationResponse> => {
  const ai = getAI();
  const contextString = JSON.stringify(appData);
  
  const textPrompt = `You are a world-class SEO strategist (Google Partner Analyst). You have access to the following current session data:
  ${contextString}
  
  User's Proposed Monthly Budget: ${budget ? '$' + budget : 'Not specified'}

  Using the above data as context, AND any attached files (documents/images) which represent the user's project plan or current status, answer the following query: "${query}". 
  
  Provide specific, data-driven advice.
  
  CRITICAL METRICS INSTRUCTIONS:
  1. Success Rate: Must be a score from 1 (Lowest) to 10 (Highest).
  2. Success Rate Explanation: Paraphrase the basis of this score.
     - IF A BUDGET IS PROVIDED: Judge the Success Rate score strictly on whether the budget ($${budget}) is SUFFICIENT to execute the strategy effectively and win against competitors. If the budget is too low, the score must be low (e.g., 2/10).
     - IF NO BUDGET IS PROVIDED: Judge the Success Rate score solely on the QUALITY and FEASIBILITY of the strategy itself, assuming adequate resources.
  3. Investment Analysis: If a budget is provided, specifically analyze if it is worth the investment for the projected results.
  4. Provide estimated projections for Days to Results, Conversion Rate (%), Estimated Traffic Gain, and Projected ROI (e.g. "350%").
  
  Provide JSON with: answer, successRate, successRateExplanation, investmentAnalysis, daysToResult, conversionRate, estimatedTraffic, projectedROI, reasoning, actionItems.`;

  // Construct parts: Text instructions first, then any attachments
  const parts: any[] = [{ text: textPrompt }];

  attachments.forEach(att => {
    parts.push({
      inlineData: {
        mimeType: att.mimeType,
        data: att.data
      }
    });
  });
  
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: { parts },
    config: { 
      tools: [{ googleSearch: {} }], 
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: { type: Type.STRING },
          successRate: { type: Type.NUMBER, description: "Score from 1 (lowest) to 10 (highest)" },
          successRateExplanation: { type: Type.STRING, description: "Detailed explanation of why this success score was given" },
          daysToResult: { type: Type.NUMBER, description: "Days until visible results" },
          conversionRate: { type: Type.NUMBER, description: "Projected conversion rate percentage 0-100" },
          estimatedTraffic: { type: Type.STRING, description: "Estimated traffic increase, e.g. +400/mo" },
          projectedROI: { type: Type.STRING, description: "Return on investment percentage string, e.g. 400%" },
          investmentAnalysis: { type: Type.STRING, description: "Analysis of whether the user budget is sufficient or worth it" },
          reasoning: { type: Type.STRING },
          actionItems: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ['answer', 'successRate', 'successRateExplanation', 'daysToResult', 'conversionRate', 'estimatedTraffic', 'projectedROI', 'investmentAnalysis', 'reasoning', 'actionItems']
      }
    }
  });
  return JSON.parse(response.text || '{}');
};