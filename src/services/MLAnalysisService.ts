import { supabase } from '@/integrations/supabase/client';

export interface MLAnalysisRequest {
  title: string;
  description: string;
  files: {
    path: string;
    content: string;
    patch?: string;
  }[];
  commits: {
    message: string;
    additions: number;
    deletions: number;
  }[];
}

export interface MLAnalysisResult {
  summary: string;
  recommendations: string[];
  impact: {
    score: number;
    reason: string;
  };
  risks: {
    level: 'low' | 'medium' | 'high';
    description: string;
    mitigation?: string;
  }[];
  bestPractices: {
    followed: string[];
    violations: string[];
  };
  codeQuality: {
    score: number;
    feedback: string[];
  };
}

export class MLAnalysisService {
  private static instance: MLAnalysisService;
  private analysisCache: Map<string, MLAnalysisResult>;
  private geminiApiKey: string | null = null;

  private constructor() {
    this.analysisCache = new Map();
    this.initializeApiKey();
  }

  private async initializeApiKey() {
    // The API key is managed server-side
    this.geminiApiKey = 'SERVER_MANAGED_KEY';
  }

  public static getInstance(): MLAnalysisService {
    if (!MLAnalysisService.instance) {
      MLAnalysisService.instance = new MLAnalysisService();
    }
    return MLAnalysisService.instance;
  }

  private async callGeminiApi(prompt: string): Promise<any> {
    // Instead of calling Gemini API directly, we'll call our backend endpoint
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt: prompt
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.statusText}`);
    }

    return response.json();
  }

  private generateAnalysisPrompt(request: MLAnalysisRequest): string {
    return `Analyze this pull request:

Title: ${request.title}
Description: ${request.description}

Changes:
${request.files.map(file => `
File: ${file.path}
Patch:
${file.patch || 'No patch available'}`).join('\n')}

Commit Messages:
${request.commits.map(commit => `- ${commit.message} (${commit.additions} additions, ${commit.deletions} deletions)`).join('\n')}

Please analyze for:
1. Code quality and best practices
2. Potential risks and security concerns
3. Impact assessment
4. Implementation recommendations
5. Review recommendations

Provide structured analysis in a way that can be parsed into:
- Summary
- Recommendations
- Impact score and reasoning
- Risks with severity levels
- Best practices followed and violated
- Code quality assessment`;
  }

  public async analyzeCode(request: MLAnalysisRequest): Promise<MLAnalysisResult> {
    // Generate cache key from request
    const cacheKey = JSON.stringify({
      title: request.title,
      files: request.files.map(f => ({ path: f.path, patch: f.patch }))
    });

    // Check cache
    if (this.analysisCache.has(cacheKey)) {
      return this.analysisCache.get(cacheKey)!;
    }

    try {
      // Generate analysis prompt
      const prompt = this.generateAnalysisPrompt(request);

      // Call Gemini API
      const response = await this.callGeminiApi(prompt);

      // Parse and structure the response
      const analysisText = response.candidates[0].content.parts[0].text;
      
      // Extract structured data from the response
      const analysis = this.parseAnalysisResponse(analysisText);

      // Cache the result
      this.analysisCache.set(cacheKey, analysis);

      return analysis;
    } catch (error) {
      console.error('ML analysis failed:', error);
      throw error;
    }
  }

  private parseAnalysisResponse(text: string): MLAnalysisResult {
    // Initialize default structure
    const result: MLAnalysisResult = {
      summary: '',
      recommendations: [],
      impact: {
        score: 0,
        reason: ''
      },
      risks: [],
      bestPractices: {
        followed: [],
        violations: []
      },
      codeQuality: {
        score: 0,
        feedback: []
      }
    };

    try {
      // Split text into sections
      const sections = text.split('\n\n');
      
      for (const section of sections) {
        if (section.toLowerCase().includes('summary')) {
          result.summary = this.extractParagraph(section);
        }
        else if (section.toLowerCase().includes('recommendation')) {
          result.recommendations = this.extractListItems(section);
        }
        else if (section.toLowerCase().includes('impact')) {
          const impactText = this.extractParagraph(section);
          // Try to extract a numeric score from 0-100
          const scoreMatch = impactText.match(/\b(\d{1,3})\b/);
          result.impact.score = scoreMatch ? Math.min(100, parseInt(scoreMatch[1])) : 50;
          result.impact.reason = impactText;
        }
        else if (section.toLowerCase().includes('risk')) {
          const risks = this.extractListItems(section);
          result.risks = risks.map(risk => {
            const levelMatch = risk.match(/\b(low|medium|high)\b/i);
            return {
              level: (levelMatch ? levelMatch[1].toLowerCase() : 'medium') as 'low' | 'medium' | 'high',
              description: risk,
              mitigation: ''  // Could be enhanced with more specific parsing
            };
          });
        }
        else if (section.toLowerCase().includes('best practice')) {
          const practices = this.extractListItems(section);
          result.bestPractices.followed = practices.filter(p => !p.includes('not') && !p.includes('violation'));
          result.bestPractices.violations = practices.filter(p => p.includes('not') || p.includes('violation'));
        }
        else if (section.toLowerCase().includes('code quality')) {
          const qualityText = this.extractParagraph(section);
          const scoreMatch = qualityText.match(/\b(\d{1,3})\b/);
          result.codeQuality.score = scoreMatch ? Math.min(100, parseInt(scoreMatch[1])) : 70;
          result.codeQuality.feedback = this.extractListItems(section);
        }
      }

      return result;
    } catch (error) {
      console.error('Error parsing analysis response:', error);
      throw error;
    }
  }

  private extractParagraph(text: string): string {
    const lines = text.split('\n').filter(line => line.trim());
    return lines.length > 1 ? lines.slice(1).join('\n') : lines[0] || '';
  }

  private extractListItems(text: string): string[] {
    return text
      .split('\n')
      .filter(line => line.trim().startsWith('-') || line.trim().startsWith('*'))
      .map(line => line.replace(/^[-*]\s*/, '').trim());
  }

  public async setApiKey(key: string): Promise<void> {
    try {
      // Get the current user's session
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      // Validate the key by making a test call
      this.geminiApiKey = key;
      await this.callGeminiApi('Test prompt to verify API key');

      // If successful, save to database
      await supabase.from('user_settings').upsert({
        user_id: session.user.id,
        gemini_api_key: key
      }, {
        onConflict: 'user_id'
      });

      this.geminiApiKey = key;
    } catch (error) {
      this.geminiApiKey = null;
      throw new Error(error instanceof Error ? error.message : 'Invalid API key');
    }
  }

  public clearCache(): void {
    this.analysisCache.clear();
  }
}