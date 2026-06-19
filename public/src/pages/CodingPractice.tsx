import { useState, useRef } from 'react';
import { Play, CheckCircle, Code, List, FileText, Beaker, RotateCcw, CloudLightning, Maximize2, Settings, TerminalSquare } from 'lucide-react';
import { cn } from '../lib/utils';
import './CodingPractice.css';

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
  const [activeLine, setActiveLine] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);

  // When question changes, reset code, results, and cursor line
  const handleSelectQuestion = (q: typeof QUESTIONS[0]) => {
    setSelectedQuestion(q);
    setCode(q.initialCode);
    setTestResults(null);
    setActiveLeftTab('description');
    setActiveBottomTab('testcase');
    setActiveTestCase(0);
    setActiveLine(0);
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

  // Sync textarea scrolling for line numbers
  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  // Track the active cursor line to highlight in gutter
  const updateActiveLine = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const selectionStart = e.currentTarget.selectionStart;
    const codeBeforeCursor = code.substring(0, selectionStart);
    const lineNumber = codeBeforeCursor.split('\n').length - 1;
    setActiveLine(lineNumber);
  };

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
          // Trigger line update
          const codeBeforeCursor = newCode.substring(0, start + 4);
          setActiveLine(codeBeforeCursor.split('\n').length - 1);
        }
      }, 0);
    }
  };

  return (
    <div className="cp-container">
      {/* Top Navbar */}
      <div className="cp-topbar">
        <div className="cp-topbar-left">
          <div className="cp-logo">
            <Code className="cp-logo-icon" />
            <span>PracticeCode</span>
          </div>
          <div className="cp-problem-list-toggle">
            <button 
              onClick={() => setActiveLeftTab(activeLeftTab === 'problems' ? 'description' : 'problems')}
              className={cn("cp-btn-toggle", activeLeftTab === 'problems' && "active")}
            >
              <List size={14} /> Problem List
            </button>
          </div>
        </div>
        
        <div className="cp-topbar-right">
          <button 
            onClick={() => runTests('run')}
            disabled={isRunning || isSubmitting}
            className="cp-btn-run"
          >
            {isRunning ? <RotateCcw size={14} className="sh-animate-spin" /> : <Play size={14} className="cp-icon-run" />}
            Run
          </button>
          <button 
            onClick={() => runTests('submit')}
            disabled={isRunning || isSubmitting}
            className="cp-btn-submit"
          >
            {isSubmitting ? <RotateCcw size={14} className="sh-animate-spin" /> : <CloudLightning size={14} />}
            Submit
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="cp-workspace">
        
        {/* Left Panel: Description or Problem List */}
        <div className="cp-left-panel">
          <div className="cp-panel-header">
             <button 
                onClick={() => setActiveLeftTab('description')}
                className={cn("cp-tab-btn", activeLeftTab === 'description' && "active")}
              >
                <FileText size={14} style={{ color: '#3b82f6' }} /> Description
             </button>
             <button 
                className="cp-tab-btn"
              >
                <Beaker size={14} style={{ color: '#a855f7' }} /> Editorial
             </button>
          </div>
          
          <div className="cp-panel-content code-description-content">
            {activeLeftTab === 'problems' ? (
               <div>
                  <h2 className="cp-problem-title" style={{ fontSize: '1.25rem' }}>Problem Set</h2>
                  <div className="cp-problem-list">
                    {QUESTIONS.map(q => (
                      <div 
                        key={q.id}
                        onClick={() => handleSelectQuestion(q)}
                        className={cn(
                          "cp-problem-item",
                          selectedQuestion.id === q.id && "active"
                        )}
                      >
                        <span style={{ fontWeight: 500 }}>{q.id}. {q.title}</span>
                        <span className={cn(
                          q.difficulty === 'Easy' ? "cp-difficulty-easy" :
                          q.difficulty === 'Medium' ? "cp-difficulty-medium" :
                          "cp-difficulty-hard"
                        )}>
                          {q.difficulty}
                        </span>
                      </div>
                    ))}
                  </div>
               </div>
            ) : (
              <div>
                <h2 className="cp-problem-title">{selectedQuestion.id}. {selectedQuestion.title}</h2>
                <div className="cp-problem-meta">
                   <span className={cn(
                      selectedQuestion.difficulty === 'Easy' ? "cp-difficulty-easy" :
                      selectedQuestion.difficulty === 'Medium' ? "cp-difficulty-medium" :
                      "cp-difficulty-hard"
                    )}>
                      {selectedQuestion.difficulty}
                    </span>
                </div>

                <div 
                  className="cp-description-html" 
                  dangerouslySetInnerHTML={{ __html: selectedQuestion.description }} 
                />

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {selectedQuestion.examples.map((ex, idx) => (
                    <div key={idx} className="cp-example-block">
                      <p className="cp-example-title">Example {idx + 1}:</p>
                      <div className="cp-example-content">
                        <div><strong className="cp-example-label">Input:</strong> {ex.input}</div>
                        <div><strong className="cp-example-label">Output:</strong> {ex.output}</div>
                        {ex.explanation && <div><strong className="cp-example-label">Explanation:</strong> {ex.explanation}</div>}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: '1.5rem' }}>
                  <p className="cp-example-title" style={{ fontSize: '0.875rem' }}>Constraints:</p>
                  <ul className="cp-constraints-list">
                    {selectedQuestion.constraints.map((c, i) => (
                      <li key={i} className="cp-constraint-item">
                        <code>{c}</code>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: Editor & Console */}
        <div className="cp-right-panel">
          
          {/* Editor */}
          <div className={cn("cp-editor-container", (isRunning || isSubmitting) && "compiling")}>
             <div className="cp-editor-header">
                <div className="cp-editor-title">
                   <Code size={14} style={{ color: '#22c55e' }} />
                   <span>Code</span>
                </div>
                <div className="cp-editor-actions">
                   <select className="cp-lang-select">
                     <option>JavaScript</option>
                     <option>Python</option>
                     <option>Java</option>
                     <option>C++</option>
                   </select>
                   <button className="cp-icon-btn"><Settings size={14} /></button>
                   <button className="cp-icon-btn"><Maximize2 size={14} /></button>
                </div>
             </div>
             <div className="cp-editor-body">
                {/* Scroll-locked Line Numbers */}
                <div ref={lineNumbersRef} className="cp-line-numbers">
                  {code.split('\n').map((_, i) => (
                    <div 
                      key={i} 
                      className={cn("cp-line-number", activeLine === i && "active")}
                    >
                      {i + 1}
                    </div>
                  ))}
                </div>
                <textarea
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onScroll={handleScroll}
                  onKeyUp={updateActiveLine}
                  onMouseUp={updateActiveLine}
                  onFocus={updateActiveLine}
                  className="cp-textarea"
                  spellCheck={false}
                />
             </div>
          </div>

          {/* Console / Testcases */}
          <div className={cn(
            "cp-console-container",
            testResults && (testResults.passed === testResults.total ? "success" : "error")
          )}>
             <div className="cp-panel-header">
                <button 
                  onClick={() => setActiveBottomTab('testcase')}
                  className={cn(
                    "cp-tab-btn", 
                    activeBottomTab === 'testcase' && "active"
                  )}
                >
                   <TerminalSquare size={14} /> Testcases
                </button>
                <button 
                  onClick={() => setActiveBottomTab('result')}
                  className={cn(
                    "cp-tab-btn", 
                    activeBottomTab === 'result' && "active",
                    activeBottomTab === 'result' && testResults && (testResults.passed === testResults.total ? "active-result" : "active-fail")
                  )}
                >
                   <CheckCircle size={14} className={testResults?.passed === testResults?.total ? "sh-text-green-500" : (testResults ? "sh-text-red-500" : "")} /> Test Result
                </button>
             </div>
             
             <div className="cp-panel-content">
                {activeBottomTab === 'testcase' && (
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div className="cp-case-nav">
                      {selectedQuestion.examples.map((_, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveTestCase(idx)}
                          className={cn(
                            "cp-case-btn",
                            activeTestCase === idx ? "active" : "inactive"
                          )}
                        >
                          Case {idx + 1}
                        </button>
                      ))}
                    </div>
                    
                    <div style={{ flex: 1 }}>
                      {selectedQuestion.examples[activeTestCase] && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                           {selectedQuestion.examples[activeTestCase].input.split(', ').map((inp, i) => (
                             <div key={i} className="cp-io-group">
                                <div className="cp-io-label">{inp.split(' = ')[0]} =</div>
                                <div className="cp-io-value">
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
                  <div style={{ height: '100%' }}>
                    {!testResults && !isRunning && !isSubmitting && (
                      <div className="cp-empty-state">
                        You must run your code first
                      </div>
                    )}

                    {(isRunning || isSubmitting) && (
                      <div className="cp-loading-state">
                        <RotateCcw className="sh-animate-spin" size={20} />
                        <span>{isSubmitting ? 'Judging...' : 'Running...'}</span>
                      </div>
                    )}

                    {testResults && !isRunning && !isSubmitting && (
                      <div>
                         <h3 className={cn(
                           "cp-status-text",
                           testResults.passed === testResults.total ? "cp-text-green" : "cp-text-red"
                         )}>
                           {testResults.passed === testResults.total ? "Accepted" : "Wrong Answer"}
                         </h3>

                         {testResults.type === 'run' && (
                           <div className="cp-case-nav">
                             {testResults.tests.map((test, idx) => (
                               <button
                                 key={idx}
                                 onClick={() => setActiveTestCase(idx)}
                                 className={cn(
                                   "cp-case-btn",
                                   activeTestCase === idx ? "active" : "inactive"
                                 )}
                               >
                                 <div className={test.status === 'pass' ? "cp-case-dot-pass" : "cp-case-dot-fail"} />
                                 Case {idx + 1}
                               </button>
                             ))}
                           </div>
                         )}
                         
                         {testResults.type === 'submit' && (
                           <div className="cp-submit-stats">
                              <div style={{ color: '#d1d5db', marginBottom: '0.5rem' }}>
                                <span style={{ color: '#6b7280' }}>Test Cases Passed: </span>
                                <strong style={{ color: 'white' }}>{testResults.passed}</strong> / {testResults.total}
                              </div>
                              <div className="cp-progress-bg">
                                <div 
                                  className={cn("cp-progress-bar", testResults.passed === testResults.total ? "cp-progress-pass" : "cp-progress-fail")} 
                                  style={{ width: `${(testResults.passed / testResults.total) * 100}%` }}
                                />
                              </div>
                           </div>
                         )}

                         {testResults.type === 'run' && selectedQuestion.examples[activeTestCase] && (
                           <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                              {testResults.tests[activeTestCase]?.status === 'fail' && (
                                <div className="cp-error-msg">
                                  {testResults.tests[activeTestCase].stdout}
                                </div>
                              )}
                              <div className="cp-io-group">
                                <div className="cp-io-label">Input</div>
                                <div className="cp-io-value">
                                  {selectedQuestion.examples[activeTestCase].input}
                                </div>
                              </div>
                              <div className="cp-io-group">
                                <div className="cp-io-label">Expected Output</div>
                                <div className="cp-io-value">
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
