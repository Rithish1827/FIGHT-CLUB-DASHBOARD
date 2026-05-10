import React, { useState } from 'react';
import { Play, CheckCircle, XCircle, Code, List } from 'lucide-react';
import { cn } from '../lib/utils';

// Mock questions
const QUESTIONS = [
  {
    id: 1,
    title: 'Two Sum',
    difficulty: 'Easy',
    description: 'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input would have exactly one solution, and you may not use the same element twice. You can return the answer in any order.',
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]' }
    ],
    initialCode: 'function twoSum(nums, target) {\n  // Write your code here\n  \n}'
  },
  {
    id: 2,
    title: 'Reverse String',
    difficulty: 'Easy',
    description: 'Write a function that reverses a string. The input string is given as an array of characters s. You must do this by modifying the input array in-place with O(1) extra memory.',
    examples: [
      { input: 's = ["h","e","l","l","o"]', output: '["o","l","l","e","h"]' }
    ],
    initialCode: 'function reverseString(s) {\n  // Write your code here\n  \n}'
  },
  {
    id: 3,
    title: 'Valid Palindrome',
    difficulty: 'Medium',
    description: 'A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward. Alphanumeric characters include letters and numbers. Given a string s, return true if it is a palindrome, or false otherwise.',
    examples: [
      { input: 's = "A man, a plan, a canal: Panama"', output: 'true' },
      { input: 's = "race a car"', output: 'false' }
    ],
    initialCode: 'function isPalindrome(s) {\n  // Write your code here\n  \n}'
  }
];

export const CodingPractice = () => {
  const [selectedQuestion, setSelectedQuestion] = useState(QUESTIONS[0]);
  const [code, setCode] = useState(selectedQuestion.initialCode);
  const [isRunning, setIsRunning] = useState(false);
  const [testResults, setTestResults] = useState<{ passed: number, total: number, tests: { status: 'pass' | 'fail', message: string }[] } | null>(null);

  // When question changes, reset code and results
  const handleSelectQuestion = (q: typeof QUESTIONS[0]) => {
    setSelectedQuestion(q);
    setCode(q.initialCode);
    setTestResults(null);
  };

  const runTests = () => {
    setIsRunning(true);
    setTestResults(null);

    // Simulate network request/test running
    setTimeout(() => {
      // Very basic simulated logic for testing to show UI
      // In a real app this would execute the code securely on a backend
      let passed = 0;
      let total = 2;
      let tests: { status: 'pass' | 'fail', message: string }[] = [];

      // Mock random result based on code length just to show different states
      if (code.length > 50) {
        passed = 2;
        tests = [
          { status: 'pass', message: 'Test Case 1 Passed' },
          { status: 'pass', message: 'Test Case 2 Passed' }
        ];
      } else {
        passed = 1;
        tests = [
          { status: 'pass', message: 'Test Case 1 Passed' },
          { status: 'fail', message: 'Test Case 2 Failed: Output did not match expected.' }
        ];
      }

      setTestResults({ passed, total, tests });
      setIsRunning(false);
    }, 1500);
  };

  return (
    <div className="sh-container sh-mx-auto sh-py-6 sh-px-4 sh-flex sh-flex-col" style={{ height: 'calc(100vh - 40px)', maxHeight: '100%' }}>
      <div className="sh-flex sh-items-center sh-gap-3 sh-mb-6">
        <Code size={32} className="sh-text-primary" />
        <div>
          <h1 className="sh-text-3xl sh-font-bold sh-tracking-tight">Coding Practice</h1>
          <p className="sh-text-muted-foreground">Sharpen your skills with competitive programming challenges</p>
        </div>
      </div>

      <div className="sh-grid sh-grid-cols-1 lg:sh-grid-cols-3 sh-gap-6 sh-flex-1 sh-min-h-0">
        
        {/* Left Column: Problem List & Description */}
        <div className="sh-col-span-1 sh-flex sh-flex-col sh-gap-6 sh-min-h-0">
          {/* Question Selector */}
          <div className="sh-card sh-p-4 sh-flex-shrink-0">
            <h2 className="sh-text-lg sh-font-semibold sh-mb-3 sh-flex sh-items-center sh-gap-2">
              <List size={20} /> Problem List
            </h2>
            <div className="sh-flex sh-flex-col sh-gap-2 sh-max-h-48 sh-overflow-y-auto">
              {QUESTIONS.map(q => (
                <button
                  key={q.id}
                  onClick={() => handleSelectQuestion(q)}
                  className={cn(
                    "sh-text-left sh-px-3 sh-py-2 sh-rounded-md sh-text-sm sh-transition-colors",
                    selectedQuestion.id === q.id 
                      ? "sh-bg-primary/20 sh-text-primary sh-font-medium" 
                      : "hover:sh-bg-secondary sh-text-muted-foreground"
                  )}
                >
                  <div className="sh-flex sh-justify-between sh-items-center">
                    <span>{q.id}. {q.title}</span>
                    <span className={cn(
                      "sh-text-[10px] sh-px-2 sh-py-1 sh-rounded-full",
                      q.difficulty === 'Easy' ? "sh-bg-green-500/20 sh-text-green-500" :
                      q.difficulty === 'Medium' ? "sh-bg-yellow-500/20 sh-text-yellow-500" :
                      "sh-bg-red-500/20 sh-text-red-500"
                    )}>
                      {q.difficulty}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="sh-card sh-p-4 sh-flex-1 sh-overflow-y-auto">
            <h2 className="sh-text-xl sh-font-semibold sh-mb-2">{selectedQuestion.title}</h2>
            <div className="sh-mb-4">
               <span className={cn(
                  "sh-text-xs sh-px-2 sh-py-1 sh-rounded-full",
                  selectedQuestion.difficulty === 'Easy' ? "sh-bg-green-500/20 sh-text-green-500" :
                  selectedQuestion.difficulty === 'Medium' ? "sh-bg-yellow-500/20 sh-text-yellow-500" :
                  "sh-bg-red-500/20 sh-text-red-500"
                )}>
                  {selectedQuestion.difficulty}
                </span>
            </div>
            
            <div className="sh-text-sm sh-text-foreground/90 sh-leading-relaxed sh-mb-6">
              {selectedQuestion.description}
            </div>

            <div className="sh-space-y-4">
              {selectedQuestion.examples.map((ex, idx) => (
                <div key={idx} className="sh-bg-secondary sh-p-3 sh-rounded-md sh-text-sm">
                  <p className="sh-font-semibold sh-mb-1">Example {idx + 1}:</p>
                  <p><span className="sh-text-muted-foreground">Input:</span> <code className="sh-font-mono sh-text-primary">{ex.input}</code></p>
                  <p><span className="sh-text-muted-foreground">Output:</span> <code className="sh-font-mono sh-text-primary">{ex.output}</code></p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Code Editor & Results */}
        <div className="sh-col-span-1 lg:sh-col-span-2 sh-flex sh-flex-col sh-gap-4 sh-min-h-0">
          
          {/* Editor */}
          <div className="sh-card sh-flex-1 sh-flex sh-flex-col sh-overflow-hidden">
            <div className="sh-bg-secondary/50 sh-px-4 sh-py-2 sh-border-b sh-border-border sh-flex sh-justify-between sh-items-center">
              <span className="sh-text-sm sh-font-medium sh-text-muted-foreground">JavaScript</span>
              <button 
                onClick={runTests}
                disabled={isRunning}
                className="sh-button sh-button-primary sh-h-8 sh-px-4"
              >
                {isRunning ? (
                  <span className="sh-flex sh-items-center sh-gap-2">
                    <span className="sh-animate-spin sh-h-4 sh-w-4 sh-border-2 sh-border-current sh-border-t-transparent sh-rounded-full" /> Running...
                  </span>
                ) : (
                  <span className="sh-flex sh-items-center sh-gap-2">
                    <Play size={16} /> Run Code
                  </span>
                )}
              </button>
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="sh-flex-1 sh-w-full sh-p-4 sh-bg-background sh-text-foreground sh-font-mono sh-text-sm sh-resize-none focus:sh-outline-none"
              spellCheck={false}
              style={{ tabSize: 2 }}
            />
          </div>

          {/* Test Results */}
          <div className="sh-card sh-p-4 sh-h-64 sh-overflow-y-auto sh-flex-shrink-0">
            <h3 className="sh-text-lg sh-font-semibold sh-mb-3">Test Results</h3>
            
            {!testResults && !isRunning && (
              <div className="sh-h-full sh-flex sh-items-center sh-justify-center sh-text-muted-foreground sh-text-sm">
                Run your code to see results here
              </div>
            )}

            {isRunning && (
              <div className="sh-h-full sh-flex sh-flex-col sh-items-center sh-justify-center sh-text-muted-foreground sh-text-sm sh-gap-3">
                <span className="sh-animate-spin sh-h-8 sh-w-8 sh-border-4 sh-border-primary sh-border-t-transparent sh-rounded-full" />
                Executing Test Cases...
              </div>
            )}

            {testResults && (
              <div className="sh-space-y-4">
                <div className="sh-flex sh-items-center sh-gap-4 sh-pb-3 sh-border-b sh-border-border">
                  <div className="sh-text-sm">
                    Status: <span className={testResults.passed === testResults.total ? "sh-text-green-500 sh-font-bold" : "sh-text-red-500 sh-font-bold"}>
                      {testResults.passed === testResults.total ? "Accepted" : "Wrong Answer"}
                    </span>
                  </div>
                  <div className="sh-text-sm">
                    Passed: <span className="sh-font-bold">{testResults.passed}/{testResults.total}</span>
                  </div>
                </div>

                <div className="sh-space-y-2">
                  {testResults.tests.map((test, idx) => (
                    <div key={idx} className={cn(
                      "sh-p-3 sh-rounded-md sh-flex sh-items-start sh-gap-3",
                      test.status === 'pass' ? "sh-bg-green-500/10 sh-border sh-border-green-500/20" : "sh-bg-red-500/10 sh-border sh-border-red-500/20"
                    )}>
                      {test.status === 'pass' ? (
                        <CheckCircle size={20} className="sh-text-green-500 sh-mt-0.5" />
                      ) : (
                        <XCircle size={20} className="sh-text-red-500 sh-mt-0.5" />
                      )}
                      <div>
                        <div className={cn(
                          "sh-font-medium sh-text-sm",
                          test.status === 'pass' ? "sh-text-green-600 dark:sh-text-green-400" : "sh-text-red-600 dark:sh-text-red-400"
                        )}>
                          Test Case {idx + 1}
                        </div>
                        <div className="sh-text-sm sh-mt-1 sh-text-foreground/80">
                          {test.message}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
