import { useState, useRef, useEffect } from 'react';
import { Play, CheckCircle, XCircle, Code, List, FileText, Beaker, RotateCcw, CloudLightning, Maximize2, Settings, TerminalSquare } from 'lucide-react';
import { cn } from '../lib/utils';

// Mock questions
const QUESTIONS = [
  {
    id: 1,
    title: 'Two Sum',
    difficulty: 'Easy',
    description: '<p>Given an array of integers <code>nums</code> and an integer <code>target</code>, return <em>indices of the two numbers such that they add up to <code>target</code></em>.</p><p>You may assume that each input would have <strong><em>exactly</em> one solution</strong>, and you may not use the <em>same</em> element twice.</p><p>You can return the answer in any order.</p>',
    examples: [
      { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]', explanation: 'Because nums[0] + nums[1] == 9, we return [0, 1].' },
      { input: 'nums = [3,2,4], target = 6', output: '[1,2]', explanation: '' },
      { input: 'nums = [3,3], target = 6', output: '[0,1]', explanation: '' }
    ],
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      '-10^9 <= target <= 10^9',
      'Only one valid answer exists.'
    ],
    initialCode: '/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nvar twoSum = function(nums, target) {\n    \n};'
  },
  {
    id: 2,
    title: 'Reverse String',
    difficulty: 'Easy',
    description: '<p>Write a function that reverses a string. The input string is given as an array of characters <code>s</code>.</p><p>You must do this by modifying the input array <a href="#" target="_blank">in-place</a> with <code>O(1)</code> extra memory.</p>',
    examples: [
      { input: 's = ["h","e","l","l","o"]', output: '["o","l","l","e","h"]', explanation: '' },
      { input: 's = ["H","a","n","n","a","h"]', output: '["h","a","n","n","a","H"]', explanation: '' }
    ],
    constraints: [
      '1 <= s.length <= 10^5',
      's[i] is a printable ascii character.'
    ],
    initialCode: '/**\n * @param {character[]} s\n * @return {void} Do not return anything, modify s in-place instead.\n */\nvar reverseString = function(s) {\n    \n};'
  },
  {
    id: 3,
    title: 'Valid Palindrome',
    difficulty: 'Medium',
    description: '<p>A phrase is a <strong>palindrome</strong> if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward. Alphanumeric characters include letters and numbers.</p><p>Given a string <code>s</code>, return <code>true</code><em> if it is a <strong>palindrome</strong>, or </em><code>false</code><em> otherwise</em>.</p>',
    examples: [
      { input: 's = "A man, a plan, a canal: Panama"', output: 'true', explanation: '"amanaplanacanalpanama" is a palindrome.' },
      { input: 's = "race a car"', output: 'false', explanation: '"raceacar" is not a palindrome.' }
    ],
    constraints: [
      '1 <= s.length <= 2 * 10^5',
      's consists only of printable ASCII characters.'
    ],
    initialCode: '/**\n * @param {string} s\n * @return {boolean}\n */\nvar isPalindrome = function(s) {\n    \n};'
  }
];

export const CodingPractice = () => {
  const [selectedQuestion, setSelectedQuestion] = useState(QUESTIONS[0]);
  const [code, setCode] = useState(selectedQuestion.initialCode);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testResults, setTestResults] = useState<{ passed: number, total: number, tests: { status: 'pass' | 'fail', message: string, stdout?: string }[], type: 'run' | 'submit' } | null>(null);
  
  const [activeLeftTab, setActiveLeftTab] = useState<'description' | 'problems'>('description');
  const [activeBottomTab, setActiveBottomTab] = useState<'testcase' | 'result'>('testcase');
  const [activeTestCase, setActiveTestCase] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // When question changes, reset code and results
  const handleSelectQuestion = (q: typeof QUESTIONS[0]) => {
    setSelectedQuestion(q);
    setCode(q.initialCode);
    setTestResults(null);
    setActiveLeftTab('description');
    setActiveBottomTab('testcase');
    setActiveTestCase(0);
  };

  const runTests = (type: 'run' | 'submit') => {
    if (type === 'run') setIsRunning(true);
    else setIsSubmitting(true);
    
    setTestResults(null);
    setActiveBottomTab('result');

    // Simulate network request/test running
    setTimeout(() => {
      let passed = 0;
      let total = type === 'submit' ? 15 : selectedQuestion.examples.length;
      let tests: { status: 'pass' | 'fail', message: string, stdout?: string }[] = [];

      // Mock random result based on code length just to show different states
      if (code.length > selectedQuestion.initialCode.length + 10) {
        passed = total;
        for(let i = 0; i < total; i++) {
          tests.push({ status: 'pass', message: 'Accepted' });
        }
      } else {
        passed = Math.max(0, total - 1);
        for(let i = 0; i < passed; i++) {
          tests.push({ status: 'pass', message: 'Accepted' });
        }
        if (passed < total) {
           tests.push({ status: 'fail', message: 'Wrong Answer', stdout: 'Output did not match expected.' });
        }
      }

      setTestResults({ passed, total, tests, type });
      if (type === 'run') setIsRunning(false);
      else setIsSubmitting(false);
    }, type === 'submit' ? 2000 : 1000);
  };

  // Sync textarea scrolling for line numbers (if we implement them)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = e.currentTarget.selectionStart;
      const end = e.currentTarget.selectionEnd;
      const newCode = code.substring(0, start) + '    ' + code.substring(end);
      setCode(newCode);
      // Wait for React to update the state, then set cursor position
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      }, 0);
    }
  };

  return (
    <div className="sh-flex sh-flex-col sh-bg-[#0a0a0a] sh-text-[#dfdfdf] leetcode-container" style={{ height: '100vh', fontFamily: 'Inter, sans-serif' }}>
      <style>{`
        .leetcode-container h1, .leetcode-container h2, .leetcode-container h3, .leetcode-container h4 {
          text-transform: none !important;
          letter-spacing: normal !important;
          text-shadow: none !important;
        }
        .leetcode-html code {
          background-color: #282828;
          padding: 0.125rem 0.25rem;
          border-radius: 0.25rem;
          font-family: monospace;
          color: #d4d4d4;
        }
        .leetcode-html p {
          margin-bottom: 1rem;
        }
        .leetcode-html a {
          color: #3b82f6;
        }
      `}</style>
      
      {/* Top Navbar */}
      <div className="sh-flex sh-items-center sh-justify-between sh-px-4 sh-py-2 sh-bg-[#1a1a1a] sh-border-b sh-border-[#333]">
        <div className="sh-flex sh-items-center sh-gap-4">
          <div className="sh-flex sh-items-center sh-gap-2 sh-font-bold sh-text-lg">
            <Code className="sh-text-orange-500" />
            <span>PracticeCode</span>
          </div>
          <div className="sh-flex sh-gap-1 sh-bg-[#282828] sh-rounded-md sh-p-1">
            <button 
              onClick={() => setActiveLeftTab('problems')}
              className={cn("sh-px-3 sh-py-1 sh-rounded sh-text-sm sh-transition-colors sh-flex sh-items-center sh-gap-2", activeLeftTab === 'problems' ? "sh-bg-[#3e3e42] sh-text-white" : "hover:sh-bg-[#333] sh-text-gray-400")}
            >
              <List size={14} /> Problem List
            </button>
          </div>
        </div>
        
        <div className="sh-flex sh-items-center sh-gap-3">
          <button 
            onClick={() => runTests('run')}
            disabled={isRunning || isSubmitting}
            className="sh-bg-[#2c2c2c] hover:sh-bg-[#3d3d3d] sh-text-gray-200 sh-px-4 sh-py-1.5 sh-rounded sh-text-sm sh-flex sh-items-center sh-gap-2 sh-transition-colors"
          >
            {isRunning ? <RotateCcw size={14} className="sh-animate-spin" /> : <Play size={14} className="sh-text-green-500" />}
            Run
          </button>
          <button 
            onClick={() => runTests('submit')}
            disabled={isRunning || isSubmitting}
            className="sh-bg-green-600 hover:sh-bg-green-500 sh-text-white sh-px-4 sh-py-1.5 sh-rounded sh-text-sm sh-flex sh-items-center sh-gap-2 sh-transition-colors"
          >
            {isSubmitting ? <RotateCcw size={14} className="sh-animate-spin" /> : <CloudLightning size={14} />}
            Submit
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="sh-flex sh-flex-1 sh-overflow-hidden sh-p-2 sh-gap-2">
        
        {/* Left Panel: Description or Problem List */}
        <div className="sh-w-1/2 lg:sh-w-[45%] sh-bg-[#1e1e1e] sh-rounded-md sh-border sh-border-[#333] sh-flex sh-flex-col sh-overflow-hidden">
          <div className="sh-flex sh-items-center sh-bg-[#252526] sh-px-2 sh-border-b sh-border-[#333] sh-overflow-x-auto">
             <button 
                onClick={() => setActiveLeftTab('description')}
                className={cn("sh-px-4 sh-py-2 sh-text-sm sh-flex sh-items-center sh-gap-2 sh-border-t-2 sh-transition-colors", activeLeftTab === 'description' ? "sh-border-blue-500 sh-text-white sh-bg-[#1e1e1e]" : "sh-border-transparent sh-text-gray-400 hover:sh-text-gray-200")}
              >
                <FileText size={14} className="sh-text-blue-400" /> Description
             </button>
             <button 
                className="sh-px-4 sh-py-2 sh-text-sm sh-flex sh-items-center sh-gap-2 sh-border-t-2 sh-border-transparent sh-text-gray-400 hover:sh-text-gray-200 sh-transition-colors"
              >
                <Beaker size={14} className="sh-text-purple-400" /> Editorial
             </button>
          </div>
          
          <div className="sh-flex-1 sh-overflow-y-auto sh-p-5 code-description-content">
            {activeLeftTab === 'problems' ? (
               <div>
                  <h2 className="sh-text-xl sh-font-bold sh-mb-4">Problem Set</h2>
                  <div className="sh-flex sh-flex-col sh-gap-2">
                    {QUESTIONS.map(q => (
                      <div 
                        key={q.id}
                        onClick={() => handleSelectQuestion(q)}
                        className={cn(
                          "sh-flex sh-justify-between sh-items-center sh-p-3 sh-rounded-md sh-cursor-pointer sh-transition-colors",
                          selectedQuestion.id === q.id ? "sh-bg-[#2a2a2a] sh-border sh-border-[#444]" : "hover:sh-bg-[#2a2a2a] sh-border sh-border-transparent"
                        )}
                      >
                        <span className="sh-font-medium">{q.id}. {q.title}</span>
                        <span className={cn(
                          "sh-text-xs sh-px-2 sh-py-1 sh-rounded",
                          q.difficulty === 'Easy' ? "sh-text-green-400 sh-bg-green-400/10" :
                          q.difficulty === 'Medium' ? "sh-text-yellow-400 sh-bg-yellow-400/10" :
                          "sh-text-red-400 sh-bg-red-400/10"
                        )}>
                          {q.difficulty}
                        </span>
                      </div>
                    ))}
                  </div>
               </div>
            ) : (
              <div>
                <h2 className="sh-text-2xl sh-font-bold sh-mb-2">{selectedQuestion.id}. {selectedQuestion.title}</h2>
                <div className="sh-flex sh-items-center sh-gap-3 sh-mb-6">
                   <span className={cn(
                      "sh-text-xs sh-px-2 sh-py-1 sh-rounded sh-font-medium",
                      selectedQuestion.difficulty === 'Easy' ? "sh-text-green-400 sh-bg-green-400/10" :
                      selectedQuestion.difficulty === 'Medium' ? "sh-text-yellow-400 sh-bg-yellow-400/10" :
                      "sh-text-red-400 sh-bg-red-400/10"
                    )}>
                      {selectedQuestion.difficulty}
                    </span>
                </div>

                <div 
                  className="sh-text-[15px] sh-leading-relaxed sh-text-gray-300 sh-mb-8 leetcode-html" 
                  dangerouslySetInnerHTML={{ __html: selectedQuestion.description }} 
                />

                <div className="sh-space-y-6 sh-mb-8">
                  {selectedQuestion.examples.map((ex, idx) => (
                    <div key={idx}>
                      <p className="sh-font-bold sh-mb-2 sh-text-white">Example {idx + 1}:</p>
                      <div className="sh-bg-[#282828] sh-border-l-2 sh-border-gray-500 sh-p-3 sh-rounded-r-md sh-font-mono sh-text-sm sh-text-gray-300 sh-space-y-1">
                        <div><strong className="sh-text-gray-400">Input:</strong> {ex.input}</div>
                        <div><strong className="sh-text-gray-400">Output:</strong> {ex.output}</div>
                        {ex.explanation && <div><strong className="sh-text-gray-400">Explanation:</strong> {ex.explanation}</div>}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <p className="sh-font-bold sh-mb-2 sh-text-white">Constraints:</p>
                  <ul className="sh-list-disc sh-list-inside sh-space-y-1 sh-text-sm sh-text-gray-300">
                    {selectedQuestion.constraints.map((c, i) => (
                      <li key={i}><code className="sh-bg-[#282828] sh-px-1.5 sh-py-0.5 sh-rounded sh-text-gray-200">{c}</code></li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Editor & Console */}
        <div className="sh-w-1/2 lg:sh-w-[55%] sh-flex sh-flex-col sh-gap-2">
          
          {/* Editor */}
          <div className="sh-flex-1 sh-bg-[#1e1e1e] sh-rounded-md sh-border sh-border-[#333] sh-flex sh-flex-col sh-overflow-hidden">
             <div className="sh-flex sh-items-center sh-justify-between sh-bg-[#252526] sh-px-4 sh-py-1.5 sh-border-b sh-border-[#333]">
                <div className="sh-flex sh-items-center sh-gap-2">
                   <Code size={14} className="sh-text-green-500" />
                   <span className="sh-text-sm sh-font-medium sh-text-gray-300">Code</span>
                </div>
                <div className="sh-flex sh-items-center sh-gap-2">
                   <select className="sh-bg-[#333] sh-border sh-border-[#444] sh-text-xs sh-text-gray-200 sh-px-2 sh-py-1 sh-rounded focus:sh-outline-none">
                     <option>JavaScript</option>
                     <option>Python</option>
                     <option>Java</option>
                     <option>C++</option>
                   </select>
                   <button className="sh-p-1 sh-text-gray-400 hover:sh-text-white"><Settings size={14} /></button>
                   <button className="sh-p-1 sh-text-gray-400 hover:sh-text-white"><Maximize2 size={14} /></button>
                </div>
             </div>
             <div className="sh-flex-1 sh-relative sh-flex">
                {/* Fake Line Numbers */}
                <div className="sh-w-10 sh-bg-[#1e1e1e] sh-border-r sh-border-[#333] sh-text-right sh-py-3 sh-pr-2 sh-text-[#858585] sh-font-mono sh-text-[13px] sh-select-none sh-flex sh-flex-col">
                  {code.split('\n').map((_, i) => (
                    <div key={i} style={{ lineHeight: '1.5' }}>{i + 1}</div>
                  ))}
                </div>
                <textarea
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="sh-flex-1 sh-w-full sh-h-full sh-p-3 sh-bg-[#1e1e1e] sh-text-[#d4d4d4] sh-font-mono sh-text-[13px] sh-resize-none focus:sh-outline-none"
                  spellCheck={false}
                  style={{ lineHeight: '1.5', tabSize: 4 }}
                />
             </div>
          </div>

          {/* Console / Testcases */}
          <div className="sh-h-64 sh-bg-[#1e1e1e] sh-rounded-md sh-border sh-border-[#333] sh-flex sh-flex-col sh-overflow-hidden">
             <div className="sh-flex sh-items-center sh-bg-[#252526] sh-px-2 sh-border-b sh-border-[#333]">
                <button 
                  onClick={() => setActiveBottomTab('testcase')}
                  className={cn("sh-px-4 sh-py-2 sh-text-sm sh-flex sh-items-center sh-gap-2 sh-transition-colors sh-border-t-2", activeBottomTab === 'testcase' ? "sh-text-white sh-bg-[#1e1e1e] sh-border-gray-500" : "sh-text-gray-400 hover:sh-text-gray-200 sh-border-transparent")}
                >
                   <TerminalSquare size={14} /> Testcases
                </button>
                <button 
                  onClick={() => setActiveBottomTab('result')}
                  className={cn("sh-px-4 sh-py-2 sh-text-sm sh-flex sh-items-center sh-gap-2 sh-transition-colors sh-border-t-2", activeBottomTab === 'result' ? "sh-text-white sh-bg-[#1e1e1e] sh-border-green-500" : "sh-text-gray-400 hover:sh-text-gray-200 sh-border-transparent")}
                >
                   <CheckCircle size={14} className={testResults?.passed === testResults?.total ? "sh-text-green-500" : (testResults ? "sh-text-red-500" : "")} /> Test Result
                </button>
             </div>
             
             <div className="sh-flex-1 sh-overflow-y-auto sh-p-4">
                {activeBottomTab === 'testcase' && (
                  <div className="sh-flex sh-flex-col sh-h-full">
                    <div className="sh-flex sh-gap-2 sh-mb-4">
                      {selectedQuestion.examples.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveTestCase(idx)}
                          className={cn(
                            "sh-px-3 sh-py-1.5 sh-rounded sh-text-sm sh-font-medium sh-transition-colors",
                            activeTestCase === idx ? "sh-bg-[#3e3e42] sh-text-white" : "sh-bg-[#2d2d2d] sh-text-gray-400 hover:sh-bg-[#3d3d3d]"
                          )}
                        >
                          Case {idx + 1}
                        </button>
                      ))}
                    </div>
                    
                    <div className="sh-flex-1">
                      {selectedQuestion.examples[activeTestCase] && (
                        <div className="sh-space-y-4">
                           {selectedQuestion.examples[activeTestCase].input.split(', ').map((inp, i) => (
                             <div key={i}>
                                <div className="sh-text-xs sh-text-gray-400 sh-mb-1">{inp.split(' = ')[0]} =</div>
                                <div className="sh-bg-[#282828] sh-p-2 sh-rounded sh-font-mono sh-text-sm sh-text-gray-300">
                                  {inp.split(' = ')[1]}
                                </div>
                             </div>
                           ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeBottomTab === 'result' && (
                  <div className="sh-h-full">
                    {!testResults && !isRunning && !isSubmitting && (
                      <div className="sh-h-full sh-flex sh-items-center sh-justify-center sh-text-gray-500 sh-text-sm">
                        You must run your code first
                      </div>
                    )}

                    {(isRunning || isSubmitting) && (
                      <div className="sh-h-full sh-flex sh-items-center sh-justify-center sh-text-gray-400 sh-gap-3">
                        <RotateCcw className="sh-animate-spin" size={20} />
                        <span>{isSubmitting ? 'Judging...' : 'Running...'}</span>
                      </div>
                    )}

                    {testResults && !isRunning && !isSubmitting && (
                      <div>
                         <h3 className={cn(
                           "sh-text-2xl sh-font-bold sh-mb-4",
                           testResults.passed === testResults.total ? "sh-text-green-500" : "sh-text-red-500"
                         )}>
                           {testResults.passed === testResults.total ? "Accepted" : "Wrong Answer"}
                         </h3>

                         {testResults.type === 'run' && (
                           <div className="sh-flex sh-gap-2 sh-mb-4">
                             {testResults.tests.map((test, idx) => (
                               <button
                                 key={idx}
                                 onClick={() => setActiveTestCase(idx)}
                                 className={cn(
                                   "sh-px-3 sh-py-1.5 sh-rounded sh-text-sm sh-font-medium sh-flex sh-items-center sh-gap-2",
                                   activeTestCase === idx ? "sh-bg-[#3e3e42] sh-text-white" : "sh-bg-[#2d2d2d] sh-text-gray-400",
                                 )}
                               >
                                 <div className={cn("sh-w-1.5 sh-h-1.5 sh-rounded-full", test.status === 'pass' ? "sh-bg-green-500" : "sh-bg-red-500")} />
                                 Case {idx + 1}
                               </button>
                             ))}
                           </div>
                         )}
                         
                         {testResults.type === 'submit' && (
                           <div className="sh-bg-[#282828] sh-p-4 sh-rounded-md sh-mb-4">
                              <div className="sh-text-gray-300 sh-mb-2">
                                <span className="sh-text-gray-500">Test Cases Passed: </span>
                                <strong className="sh-text-white">{testResults.passed}</strong> / {testResults.total}
                              </div>
                              <div className="sh-w-full sh-bg-[#333] sh-h-2 sh-rounded-full sh-overflow-hidden">
                                <div 
                                  className={cn("sh-h-full", testResults.passed === testResults.total ? "sh-bg-green-500" : "sh-bg-red-500")} 
                                  style={{ width: `${(testResults.passed / testResults.total) * 100}%` }}
                                />
                              </div>
                           </div>
                         )}

                         {testResults.type === 'run' && selectedQuestion.examples[activeTestCase] && (
                           <div className="sh-space-y-4">
                              {testResults.tests[activeTestCase]?.status === 'fail' && (
                                <div className="sh-bg-red-500/10 sh-border sh-border-red-500/20 sh-p-3 sh-rounded sh-text-red-400 sh-text-sm">
                                  {testResults.tests[activeTestCase].stdout}
                                </div>
                              )}
                              <div>
                                <div className="sh-text-xs sh-text-gray-400 sh-mb-1">Input</div>
                                <div className="sh-bg-[#282828] sh-p-2 sh-rounded sh-font-mono sh-text-sm sh-text-gray-300">
                                  {selectedQuestion.examples[activeTestCase].input}
                                </div>
                              </div>
                              <div>
                                <div className="sh-text-xs sh-text-gray-400 sh-mb-1">Expected Output</div>
                                <div className="sh-bg-[#282828] sh-p-2 sh-rounded sh-font-mono sh-text-sm sh-text-gray-300">
                                  {selectedQuestion.examples[activeTestCase].output}
                                </div>
                              </div>
                           </div>
                         )}
                      </div>
                    )}
                  </div>
                )}
             </div>
          </div>

        </div>
      </div>
      
    </div>
  );
};
