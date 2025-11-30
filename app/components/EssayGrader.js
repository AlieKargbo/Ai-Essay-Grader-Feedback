'use client';

import React, { useState, useCallback } from 'react';
import {
  Award,
  Target,
  BookOpen,
  Clock,
  XCircle,
  Loader2
} from 'lucide-react';

/* =========================================
   HELPER: Calculate word count + readability
   ========================================= */
function calcReadability(text) {
  const words = text.trim().split(/\s+/).length;
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length || 1;
  const syllables = text.toLowerCase().match(/[aeiouy]+/g)?.length || 1;

  // Flesch-Kincaid Grade Level formula
  const grade =
    0.39 * (words / sentences) +
    11.8 * (syllables / words) -
    15.59;

  return {
    wordCount: words,
    gradeLevel: grade.toFixed(1)
  };
}

/* =========================================
   HELPER: Highlight Weak Sentences
   ========================================= */
function highlightWeakSentences(essay, weakSentences) {
  const sentences = essay.split(/(?<=[.!?])\s+/).map(s => s.trim());
  const weakMap = new Map();

  weakSentences?.forEach(ws => {
    weakMap.set(ws.sentence_index, ws);
  });

  return sentences.map((sentence, idx) => {
    const weak = weakMap.get(idx);
    if (!weak) {
      return (
        <span key={idx} className="text-gray-800">
          {sentence + ' '}
        </span>
      );
    }

    return (
      <span
        key={idx}
        className="bg-yellow-200 text-gray-900 px-1 rounded-md"
        title={weak.issue}
      >
        {sentence + ' '}
      </span>
    );
  });
}

/* =========================================
   BEFORE / AFTER SPLIT PANEL
   ========================================= */
const BeforeAfterPanel = ({
  originalEssay,
  weakSentences,
  rewrittenEssay,
  readability
}) => {
  return (
    <div className="mt-8">
      <h2 className="text-2xl font-extrabold text-center mb-6 text-indigo-700">
        Before & After Improvement
      </h2>

      <div className="flex flex-col md:flex-row gap-6 justify-center">
        {/* ORIGINAL (Highlighted) */}
        <div className="w-full md:w-1/2 p-6 bg-white border rounded-xl shadow">
          <h3 className="text-xl font-bold text-indigo-700 mb-3">
            Original Essay (Highlighted)
          </h3>

          <div className="leading-relaxed text-gray-800">
            {highlightWeakSentences(originalEssay, weakSentences)}
          </div>

          <p className="mt-4 text-sm text-gray-500">
            ⚠️ Hover highlighted sentences to see issues.
          </p>

          <p className="mt-2 text-xs text-gray-400">
            Word Count: {readability.wordCount} • Readability Grade: {readability.gradeLevel}
          </p>
        </div>

        {/* REWRITTEN VERSION */}
        <div className="w-full md:w-1/2 p-6 bg-white border rounded-xl shadow">
          <h3 className="text-xl font-bold text-green-700 mb-3">
            Improved Essay (After)
          </h3>

          <p className="whitespace-pre-wrap leading-relaxed text-gray-800">
            {rewrittenEssay}
          </p>
        </div>
      </div>
    </div>
  );
};

/* =========================================
   MAIN COMPONENT
   ========================================= */
export function EssayGrader() {
  const [essayText, setEssayText] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [collapsed, setCollapsed] = useState(false);

  const isEssayValid = essayText.trim().length > 50;

  const handleSubmit = useCallback(async () => {
    if (!isEssayValid) {
      setError(
        'Please enter a longer essay (minimum 50 characters) to receive meaningful feedback.'
      );
      setFeedback(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch('/api/grade-essay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ essayText })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.error ||
            `Server responded with status ${response.status}`
        );
      }

      const parsed = await response.json();
      setFeedback(parsed);

      // Auto-collapse textarea after analysis
      setCollapsed(true);

    } catch (err) {
      console.error('API error:', err);
      setError(
        `Failed to get feedback: ${err.message}. Make sure GEMINI_API_KEY is set.`
      );
    } finally {
      setIsLoading(false);
    }
  }, [essayText, isEssayValid]);

  const readability = calcReadability(essayText);

  return (
    <div className="min-h-screen bg-gray-50 font-inter p-6">
      <header className="text-center mb-8">
        <h1 className="text-4xl font-extrabold text-indigo-700 flex items-center justify-center">
          <BookOpen className="w-8 h-8 mr-3" />
          AI Essay & Portfolio Grader
        </h1>

        <p className="mt-2 text-gray-600 max-w-2xl mx-auto">
          Paste your essay below. After analysis, the system will automatically
          highlight weak sentences and show a full improved rewrite.
        </p>
      </header>

      <div className="max-w-4xl mx-auto">
        {/* TEXT AREA (collapsible) */}
        {!collapsed && (
          <div className="mb-8 p-6 bg-white rounded-xl shadow-lg border border-indigo-100 transition-all">
            <label
              htmlFor="essay-input"
              className="block text-lg font-semibold text-gray-700 mb-3"
            >
              Paste Your Essay Here:
            </label>

            <textarea
              id="essay-input"
              className="w-full p-4 h-64 border-2 border-gray-300 rounded-lg 
                         focus:border-indigo-500 focus:ring-indigo-500 resize-none 
                         transition duration-150 text-gray-800"
              placeholder="Paste your essay here..."
              value={essayText}
              onChange={e => setEssayText(e.target.value)}
              disabled={isLoading}
            />

            {/* Word count */}
            <p className="text-right text-sm text-gray-500 mt-1">
              {readability.wordCount} words • Readability Grade:{' '}
              {readability.gradeLevel}
            </p>

            <div className="flex justify-end mt-4">
              <button
                onClick={handleSubmit}
                disabled={isLoading || !isEssayValid}
                className={`px-6 py-3 rounded-xl font-bold text-white transition duration-300 transform shadow-md
                  ${
                    isLoading || !isEssayValid
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] hover:shadow-lg'
                  }`}
              >
                {isLoading ? (
                  <span className="flex items-center">
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Analyzing...
                  </span>
                ) : (
                  'Get Feedback & Grade'
                )}
              </button>
            </div>
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border-l-4 border-red-500 text-red-700 rounded-lg flex items-center shadow-md">
            <XCircle className="w-5 h-5 mr-3 flex-shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        {/* FEEDBACK PANEL */}
        {feedback && (
          <>
            <div className="mt-6">
              <GradeDisplay feedback={feedback} />
            </div>

            {/* BEFORE/AFTER PANEL placed immediately under grading */}
            <BeforeAfterPanel
              originalEssay={essayText}
              weakSentences={feedback.weak_sentences}
              rewrittenEssay={feedback.rewritten_essay}
              readability={readability}
            />
          </>
        )}
      </div>
    </div>
  );
}

/* =========================================
   GRADE DISPLAY — unchanged from your UI
   ========================================= */
const GradeDisplay = ({ feedback }) => {
  const getColor = score => {
    if (score >= 90) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 80) return 'text-lime-600 bg-lime-50 border-lime-200';
    if (score >= 70) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const {
    overall_score_percentage,
    grade_letter,
    summary,
    rubric_breakdown,
    actionable_improvements
  } = feedback;

  return (
    <div className="space-y-8 p-6 bg-white shadow-xl rounded-xl border border-gray-100">
      {/* Header */}
      <div
        className={`p-6 rounded-lg border-2 ${getColor(
          overall_score_percentage
        )} transition duration-300`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Award className="w-8 h-8 flex-shrink-0" />
            <h2 className="text-2xl font-extrabold">Overall Assessment</h2>
          </div>

          <div className="text-right">
            <p className="text-5xl font-black">{grade_letter}</p>
            <p className="text-lg font-semibold">
              {overall_score_percentage}%
            </p>
          </div>
        </div>

        <p className="mt-4 text-gray-700 italic border-l-4 pl-4 border-current">
          {summary}
        </p>
      </div>

      {/* Rubric */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-gray-800 border-b pb-2">
          Detailed Rubric Breakdown
        </h3>

        {rubric_breakdown.map((item, index) => (
          <div
            key={index}
            className="flex flex-col sm:flex-row justify-between p-4 bg-gray-50 rounded-lg shadow-sm border-l-4 border-indigo-400"
          >
            <div className="w-full sm:w-2/3">
              <h4 className="font-semibold text-indigo-700">
                {item.criterion}
              </h4>
              <p className="text-sm text-gray-600 mt-1">
                {item.comment}
              </p>
            </div>

            <div className="sm:w-1/3 text-left sm:text-right mt-2 sm:mt-0">
              <span className="inline-block px-3 py-1 text-sm font-bold rounded-full bg-indigo-100 text-indigo-800">
                {item.score_out_of_10} / 10
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Improvements */}
      <div className="space-y-4">
        <h3 className="text-xl font-bold text-gray-800 border-b pb-2 flex items-center">
          <Target className="w-5 h-5 mr-2 text-red-500" />
          Actionable Steps for Revision
        </h3>

        <ul className="list-none space-y-3 pl-0">
          {actionable_improvements.map((step, index) => (
            <li
              key={index}
              className="flex items-start text-gray-700"
            >
              <Clock className="w-5 h-5 text-red-500 mt-1 flex-shrink-0 mr-3" />
              <span className="flex-1">{step}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
