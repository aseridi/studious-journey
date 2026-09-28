'use client';
import { useState } from 'react';
import { X, Loader2, BookOpen, BrainCircuit, MessageSquare, FileText, Download, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ExtractedMaterialData } from '@/lib/ai/gemini';
interface MaterialAnalysisModalProps {
    isOpen: boolean;
    onClose: () => void;
    materialTitle: string;
    materialId?: string;
    analysisResults: {
        success: boolean;
        extracted: ExtractedMaterialData;
        summary: {
            totalKeyConcepts: number;
            totalFlashcards: number;
            totalPracticeQuestions: number;
            hasStructuredContent: boolean;
        };
        message: string;
        createdAt?: string;
        updatedAt?: string;
    } | null;
    isAnalyzing: boolean;
    onReanalyze?: () => void;
}
type TabType = 'summary' | 'concepts' | 'flashcards' | 'practice' | 'formatted';
export function MaterialAnalysisModal({ isOpen, onClose, materialTitle, materialId, analysisResults, isAnalyzing, onReanalyze, }: MaterialAnalysisModalProps) {
    const [activeTab, setActiveTab] = useState<TabType>('summary');
    const [flippedCards, setFlippedCards] = useState<Set<number>>(new Set());
    if (!isOpen)
        return null;
    const toggleFlipCard = (index: number) => {
        const newFlipped = new Set(flippedCards);
        if (newFlipped.has(index)) {
            newFlipped.delete(index);
        }
        else {
            newFlipped.add(index);
        }
        setFlippedCards(newFlipped);
    };
    return (<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col">

        <div className="flex items-center justify-between p-6 border-b dark:border-gray-700">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Material Analysis</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{materialTitle}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500 dark:text-gray-400"/>
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
          {isAnalyzing ? (<div className="flex-1 flex flex-col items-center justify-center py-12">
              <Loader2 className="w-12 h-12 animate-spin text-purple-600 mb-4"/>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Analyzing Material...</h3>
              <p className="text-gray-500 dark:text-gray-400 text-center max-w-md">
                AI is extracting key concepts, generating flashcards, and creating study materials from your document.
              </p>
            </div>) : analysisResults ? (<>

              <div className="flex gap-1 px-6 pt-4 border-b dark:border-gray-700 overflow-x-auto">
                <button onClick={() => setActiveTab('summary')} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === 'summary'
                ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>
                  <BookOpen className="w-4 h-4 inline mr-1"/>
                  Summary
                </button>
                <button onClick={() => setActiveTab('concepts')} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === 'concepts'
                ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>
                  <BrainCircuit className="w-4 h-4 inline mr-1"/>
                  Key Concepts ({analysisResults.summary.totalKeyConcepts})
                </button>
                <button onClick={() => setActiveTab('flashcards')} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === 'flashcards'
                ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>
                  <MessageSquare className="w-4 h-4 inline mr-1"/>
                  Flashcards ({analysisResults.summary.totalFlashcards})
                </button>
                <button onClick={() => setActiveTab('practice')} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === 'practice'
                ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>
                  Practice Questions ({analysisResults.summary.totalPracticeQuestions})
                </button>
                {analysisResults.summary.hasStructuredContent && (<button onClick={() => setActiveTab('formatted')} className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${activeTab === 'formatted'
                    ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>
                    <FileText className="w-4 h-4 inline mr-1"/>
                    Formatted Content
                  </button>)}
              </div>

              <div className="flex-1 overflow-y-auto p-6">

                {activeTab === 'summary' && (<div className="space-y-6">
                    <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Analysis Summary</h3>
                      <p className="text-gray-700 dark:text-gray-300 mb-4">{analysisResults.extracted.summary}</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center">
                          <div className="text-2xl font-bold text-purple-600">{analysisResults.summary.totalKeyConcepts}</div>
                          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Key Topics</div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center">
                          <div className="text-2xl font-bold text-blue-600">{analysisResults.summary.totalFlashcards}</div>
                          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Flashcards</div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center">
                          <div className="text-2xl font-bold text-green-600">{analysisResults.summary.totalPracticeQuestions}</div>
                          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Questions</div>
                        </div>
                        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center">
                          <div className="text-2xl font-bold text-orange-600">{analysisResults.summary.hasStructuredContent ? '✓' : '–'}</div>
                          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Formatted</div>
                        </div>
                      </div>
                    </div>
                  </div>)}

                {activeTab === 'concepts' && (<div className="space-y-6">
                    {analysisResults.extracted.keyConcepts.map((concept, index) => (<div key={index} className="border dark:border-gray-700 rounded-lg p-5 bg-white dark:bg-gray-800">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">{concept.topic}</h4>

                        {concept.concepts.length > 0 && (<div className="mb-4">
                            <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Concepts:</h5>
                            <ul className="list-disc list-inside space-y-1 text-gray-600 dark:text-gray-400">
                              {concept.concepts.map((item, i) => (<li key={i}>{item}</li>))}
                            </ul>
                          </div>)}

                        {concept.definitions && concept.definitions.length > 0 && (<div className="mb-4">
                            <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Definitions:</h5>
                            <div className="space-y-2">
                              {concept.definitions.map((def, i) => (<div key={i} className="bg-gray-50 dark:bg-gray-700 rounded p-3">
                                  <strong className="text-purple-600 dark:text-purple-400">{def.term}:</strong>
                                  <span className="text-gray-700 dark:text-gray-300 ml-2">{def.definition}</span>
                                </div>))}
                            </div>
                          </div>)}

                        {concept.formulas && concept.formulas.length > 0 && (<div className="mb-4">
                            <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Formulas:</h5>
                            <div className="bg-blue-50 dark:bg-blue-900/20 rounded p-3 font-mono text-sm text-blue-900 dark:text-blue-300">
                              {concept.formulas.map((formula, i) => (<div key={i} className="mb-1">{formula}</div>))}
                            </div>
                          </div>)}

                        {concept.notes && (<div className="mt-3 text-sm text-gray-600 dark:text-gray-400 italic">
                            {concept.notes}
                          </div>)}
                      </div>))}
                  </div>)}

                {activeTab === 'flashcards' && (<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {analysisResults.extracted.flashcards.map((card, index) => (<div key={index} className="relative h-48 cursor-pointer perspective-1000" onClick={() => toggleFlipCard(index)}>
                        <div className={`w-full h-full transition-transform duration-500 transform-style-3d ${flippedCards.has(index) ? 'rotate-y-180' : ''}`}>

                          <div className="absolute w-full h-full backface-hidden bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg p-6 flex items-center justify-center text-white shadow-lg">
                            <div className="text-center">
                              <div className="text-xs font-semibold mb-2 opacity-75">QUESTION</div>
                              <div className="text-lg font-medium">{card.front}</div>
                            </div>
                          </div>

                          <div className="absolute w-full h-full backface-hidden bg-gradient-to-br from-green-500 to-teal-500 rounded-lg p-6 flex items-center justify-center text-white shadow-lg rotate-y-180">
                            <div className="text-center">
                              <div className="text-xs font-semibold mb-2 opacity-75">ANSWER</div>
                              <div className="text-lg font-medium">{card.back}</div>
                            </div>
                          </div>
                        </div>
                      </div>))}
                  </div>)}

                {activeTab === 'practice' && (<div className="space-y-6">
                    {analysisResults.extracted.practiceQuestions.map((question, index) => (<div key={index} className="border dark:border-gray-700 rounded-lg p-5 bg-white dark:bg-gray-800">
                        <div className="flex items-start justify-between mb-3">
                          <h4 className="text-base font-medium text-gray-900 dark:text-white flex-1">
                            {index + 1}. {question.question}
                          </h4>
                          <div className="flex gap-2 ml-4">
                            <span className={`px-2 py-1 text-xs rounded-full ${question.difficulty === 'easy' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                        question.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                            'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                              {question.difficulty}
                            </span>
                            <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                              {question.type}
                            </span>
                          </div>
                        </div>
                        <div className="bg-gray-50 dark:bg-gray-700 rounded p-4 mt-3">
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Answer:</div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">{question.answer}</div>
                        </div>
                      </div>))}
                  </div>)}

                {activeTab === 'formatted' && analysisResults.summary.hasStructuredContent && (<div className="prose dark:prose-invert max-w-none">
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border dark:border-gray-700">
                      <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                        {analysisResults.extracted.structuredContent}
                      </div>
                    </div>
                  </div>)}
              </div>
            </>) : null}
        </div>

        {!isAnalyzing && analysisResults && (<div className="flex items-center justify-between p-6 border-t dark:border-gray-700">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {analysisResults.createdAt && (<span>
                  Analyzed {new Date(analysisResults.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit'
                })}
                </span>)}
            </div>
            <div className="flex items-center gap-3">
              {onReanalyze && (<Button variant="outline" onClick={onReanalyze} className="gap-2">
                  <Sparkles className="w-4 h-4"/>
                  Re-analyze
                </Button>)}
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>)}
      </div>

      <style jsx>{`
        .perspective-1000 {
          perspective: 1000px;
        }
        .transform-style-3d {
          transform-style: preserve-3d;
        }
        .backface-hidden {
          backface-visibility: hidden;
        }
        .rotate-y-180 {
          transform: rotateY(180deg);
        }
      `}</style>
    </div>);
}
