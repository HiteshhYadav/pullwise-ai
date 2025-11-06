import React from 'react';
import { Card } from '../ui/card';
import { Separator } from '../ui/separator';
import { AlertCircle, Brain, Target, AlertTriangle, Lightbulb } from 'lucide-react';
import { Progress } from '../ui/progress';

interface MLAnalysisViewProps {
  analysis: {
    summary: string;
    risk_score: number;
    complexity_score: number;
    recommendations: string[];
    focus_areas: string[];
  } | null;
  loading: boolean;
  error?: string | null;
}

export function MLAnalysisView({ analysis, loading, error }: MLAnalysisViewProps) {
  if (loading) {
    return (
      <Card className="p-6 space-y-4 bg-white/5 border-white/10">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-white/10 rounded w-1/4"></div>
          <div className="h-24 bg-white/10 rounded"></div>
          <div className="space-y-2">
            <div className="h-4 bg-white/10 rounded w-3/4"></div>
            <div className="h-4 bg-white/10 rounded w-2/3"></div>
          </div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-6 space-y-4 bg-white/5 border-white/10">
        <div className="flex items-center gap-2 text-yellow-500">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </div>
      </Card>
    );
  }

  if (!analysis) return null;

  return (
    <Card className="p-6 space-y-6 bg-white/5 border-white/10">
      <div className="flex items-center gap-2">
        <Brain className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold text-white">ML Analysis</h3>
      </div>

      <div className="space-y-4">
        <div className="p-4 bg-white/5 rounded-lg">
          <h4 className="text-sm font-medium text-white/80 mb-2">Summary</h4>
          <p className="text-white/60">{analysis.summary}</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-white/5 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium text-white/80">Risk Score</h4>
              <span className="text-sm text-white/60">{analysis.risk_score}/10</span>
            </div>
            <Progress 
              value={analysis.risk_score * 10}
              className={`h-2 ${analysis.risk_score > 7 ? 'bg-red-500/20' : analysis.risk_score > 4 ? 'bg-yellow-500/20' : 'bg-green-500/20'}`}
              style={{
                ['--progress-foreground' as string]: analysis.risk_score > 7 ? '#ef4444' : analysis.risk_score > 4 ? '#eab308' : '#22c55e'
              }}
            />
          </div>

          <div className="p-4 bg-white/5 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium text-white/80">Complexity Score</h4>
              <span className="text-sm text-white/60">{analysis.complexity_score}/10</span>
            </div>
            <Progress 
              value={analysis.complexity_score * 10}
              className={`h-2 ${analysis.complexity_score > 7 ? 'bg-red-500/20' : analysis.complexity_score > 4 ? 'bg-yellow-500/20' : 'bg-green-500/20'}`}
              style={{
                ['--progress-foreground' as string]: analysis.complexity_score > 7 ? '#ef4444' : analysis.complexity_score > 4 ? '#eab308' : '#22c55e'
              }}
            />
          </div>
        </div>

        <Separator className="bg-white/10" />

        <div className="space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Target className="h-4 w-4 text-white/80" />
              <h4 className="text-sm font-medium text-white/80">Focus Areas</h4>
            </div>
            <ul className="space-y-2">
              {analysis.focus_areas.map((area, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5" />
                  <span className="text-sm text-white/60">{area}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <Lightbulb className="h-4 w-4 text-white/80" />
              <h4 className="text-sm font-medium text-white/80">Recommendations</h4>
            </div>
            <ul className="space-y-2">
              {analysis.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-primary">•</span>
                  <span className="text-sm text-white/60">{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Card>
  );
}