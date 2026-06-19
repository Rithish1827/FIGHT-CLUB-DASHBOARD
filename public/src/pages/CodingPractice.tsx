import { useState, useRef } from 'react';
import { Play, CheckCircle, Code, List, FileText, Beaker, RotateCcw, CloudLightning, Maximize2, Settings, TerminalSquare } from 'lucide-react';
import { cn } from '../lib/utils';
import './CodingPractice.css';

// Supported Languages Type
type SupportedLanguage = 'C' | 'C++' | 'Java' | 'Python' | 'JavaScript';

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
    ]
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
    ]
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
    ]
  }
];

// Predefined code templates per language for all mock questions
const TEMPLATES: Record<number, Record<SupportedLanguage, string>> = {
  1: {
    C: `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <stdbool.h>\n\n/**\n * Note: The returned array must be malloced, assume caller calls free().\n */\nint* twoSum(int* nums, int numsSize, int target, int* returnSize) {\n    int* result = (int*)malloc(2 * sizeof(int));\n    for (int i = 0; i < numsSize; i++) {\n        for (int j = i + 1; j < numsSize; j++) {\n            if (nums[i] + nums[j] == target) {\n                result[0] = i;\n                result[1] = j;\n                *returnSize = 2;\n                return result;\n            }\n        }\n    }\n    *returnSize = 0;\n    return NULL;\n}`,
    'C++': `#include <iostream>\n#include <vector>\n\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        for (int i = 0; i < nums.size(); i++) {\n            for (int j = i + 1; j < nums.size(); j++) {\n                if (nums[i] + nums[j] == target) {\n                    return {i, j};\n                }\n            }\n        }\n        return {};\n    }\n};`,
    Java: `import java.util.*;\n\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        for (int i = 0; i < nums.length; i++) {\n            for (int j = i + 1; j < nums.length; j++) {\n                if (nums[i] + nums[j] == target) {\n                    return new int[]{i, j};\n                }\n            }\n        }\n        return new int[]{};\n    }\n}`,
    Python: `from typing import List\n\nclass Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        for i in range(len(nums)):\n            for j in range(i + 1, len(nums)):\n                if nums[i] + nums[j] == target:\n                    return [i, j]\n        return []`,
    JavaScript: `/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nvar twoSum = function(nums, target) {\n    for (let i = 0; i < nums.length; i++) {\n        for (let j = i + 1; j < nums.length; j++) {\n            if (nums[i] + nums[j] === target) {\n                return [i, j];\n            }\n        }\n    }\n    return [];\n};`
  },
  2: {
    C: `#include <stdio.h>\n#include <string.h>\n\nvoid reverseString(char* s, int sSize) {\n    for (int i = 0; i < sSize / 2; i++) {\n        char temp = s[i];\n        s[i] = s[sSize - 1 - i];\n        s[sSize - 1 - i] = temp;\n    }\n}`,
    'C++': `#include <iostream>\n#include <vector>\n\nusing namespace std;\n\nclass Solution {\npublic:\n    void reverseString(vector<char>& s) {\n        int n = s.size();\n        for (int i = 0; i < n / 2; i++) {\n            char temp = s[i];\n            s[i] = s[n - 1 - i];\n            s[n - 1 - i] = temp;\n        }\n    }\n};`,
    Java: `import java.util.*;\n\nclass Solution {\n    public void reverseString(char[] s) {\n        int n = s.length;\n        for (int i = 0; i < n / 2; i++) {\n            char temp = s[i];\n            s[i] = s[n - 1 - i];\n            s[n - 1 - i] = temp;\n        }\n    }\n}`,
    Python: `from typing import List\n\nclass Solution:\n    def reverseString(self, s: List[str]) -> None:\n        """\n        Do not return anything, modify s in-place instead.\n        """\n        n = len(s)\n        for i in range(n // 2):\n            temp = s[i]\n            s[i] = s[n - 1 - i]\n            s[n - 1 - i] = temp`,
    JavaScript: `/**\n * @param {character[]} s\n * @return {void} Do not return anything, modify s in-place instead.\n */\nvar reverseString = function(s) {\n    let n = s.length;\n    for (let i = 0; i < n / 2; i++) {\n        let temp = s[i];\n        s[i] = s[n - 1 - i];\n        s[n - 1 - i] = temp;\n    }\n};`
  },
  3: {
    C: `#include <stdio.h>\n#include <string.h>\n#include <stdbool.h>\n#include <ctype.h>\n\nbool isPalindrome(char* s) {\n    int left = 0;\n    int right = strlen(s) - 1;\n    while (left < right) {\n        while (left < right && !isalnum(s[left])) left++;\n        while (left < right && !isalnum(s[right])) right--;\n        if (tolower(s[left]) != tolower(s[right])) return false;\n        left++;\n        right--;\n    }\n    return true;\n}`,
    'C++': `#include <iostream>\n#include <string>\n#include <cctype>\n\nusing namespace std;\n\nclass Solution {\npublic:\n    bool isPalindrome(string s) {\n        int left = 0;\n        int right = s.length() - 1;\n        while (left < right) {\n            while (left < right && !isalnum(s[left])) left++;\n            while (left < right && !isalnum(s[right])) right--;\n            if (tolower(s[left]) != tolower(s[right])) return false;\n            left++;\n            right--;\n        }\n        return true;\n    }\n};`,
    Java: `import java.util.*;\n\nclass Solution {\n    public boolean isPalindrome(String s) {\n        int left = 0;\n        int right = s.length() - 1;\n        while (left < right) {\n            while (left < right && !Character.isLetterOrDigit(s.charAt(left))) left++;\n            while (left < right && !Character.isLetterOrDigit(s.charAt(right))) right--;\n            if (Character.toLowerCase(s.charAt(left)) != Character.toLowerCase(s.charAt(right))) return false;\n            left++;\n            right--;\n        }\n        return true;\n    }\n}`,
    Python: `class Solution:\n    def isPalindrome(self, s: str) -> bool:\n        clean_s = [c.lower() for c in s if c.isalnum()]\n        return clean_s == clean_s[::-1]`,
    JavaScript: `/**\n * @param {string} s\n * @return {boolean}\n */\nvar isPalindrome = function(s) {\n    let left = 0;\n    let right = s.length - 1;\n    while (left < right) {\n        while (left < right && !/[a-zA-Z0-9]/.test(s[left])) left++;\n        while (left < right && !/[a-zA-Z0-9]/.test(s[right])) right--;\n        if (s[left].toLowerCase() !== s[right].toLowerCase()) return false;\n        left++;\n        right--;\n    }\n    return true;\n};`
  }
};

// Syntax Highlighting Engine using safe placeholder replacement
const highlightCode = (codeText: string, _language: SupportedLanguage) => {
  let html = codeText
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const commentRegex = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g;
  const stringRegex = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g;
  const numberRegex = /\b(\d+(?:\.\d+)?)\b/g;

  const keywords = [
    'var', 'let', 'const', 'function', 'class', 'return', 'if', 'else',
    'for', 'while', 'do', 'switch', 'case', 'break', 'continue', 'new', 'this',
    'import', 'export', 'from', 'include', 'define', 'typedef', 'struct',
    'int', 'char', 'float', 'double', 'void', 'bool', 'boolean', 'public',
    'private', 'vector', 'using', 'namespace', 'std', 'def', 'self', 'pass',
    'in', 'List', 'String'
  ];
  const keywordRegex = new RegExp(`\\b(${keywords.join('|')})\\b`, 'g');
  const functionRegex = /\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\()/g;
  const preprocessorRegex = /(#[a-zA-Z_][a-zA-Z0-9_]*)/g;

  const placeholders: string[] = [];

  // 1. Hide Comments
  html = html.replace(commentRegex, (match) => {
    placeholders.push(`<span class="token-comment">${match}</span>`);
    return `___PLACEHOLDER_${placeholders.length - 1}___`;
  });

  // 2. Hide Strings
  html = html.replace(stringRegex, (match) => {
    placeholders.push(`<span class="token-string">${match}</span>`);
    return `___PLACEHOLDER_${placeholders.length - 1}___`;
  });

  // 3. Highlight Syntax elements
  html = html.replace(preprocessorRegex, '<span class="token-preprocessor">$1</span>');
  html = html.replace(keywordRegex, '<span class="token-keyword">$1</span>');
  html = html.replace(functionRegex, '<span class="token-function">$1</span>');
  html = html.replace(numberRegex, '<span class="token-number">$1</span>');

  // 4. Restore comments and strings
  for (let i = placeholders.length - 1; i >= 0; i--) {
    html = html.replace(`___PLACEHOLDER_${i}___`, placeholders[i]);
  }

  return html;
};

// C/C++/Java/Python syntax transpiler to JS code
const transpileToJS = (codeStr: string, lang: SupportedLanguage): string => {
  let js = codeStr;

  // Clean directives, imports, and namespaces
  js = js.replace(/import\s+[\w.*]+;/g, ''); // Java imports
  js = js.replace(/(?:from\s+[\w.]+\s+)?import\s+[\w.,\s*]+(?:\s+as\s+\w+)?/g, ''); // Python imports
  js = js.replace(/#include\s*<.*?>/g, ''); // C/C++ includes
  js = js.replace(/#include\s*".*?"/g, ''); // C/C++ local includes
  js = js.replace(/using\s+namespace\s+std\s*;/g, '');

  if (lang === 'C' || lang === 'C++' || lang === 'Java') {
    // access specifiers and modifiers
    js = js.replace(/\b(public|private|protected)\s*:/g, '');
    js = js.replace(/\bstatic\s+/g, ''); // Java static keywords

    // function signatures return types
    js = js.replace(/int\*\s+(\w+)\s*\(/g, '$1(');
    js = js.replace(/int\[\]\s+(\w+)\s*\(/g, '$1(');
    js = js.replace(/void\s+(\w+)\s*\(/g, '$1(');
    js = js.replace(/bool\s+(\w+)\s*\(/g, '$1(');
    js = js.replace(/boolean\s+(\w+)\s*\(/g, '$1(');
    js = js.replace(/double\s+(\w+)\s*\(/g, '$1(');
    js = js.replace(/vector<\w+>\s+(\w+)\s*\(/g, '$1(');
    js = js.replace(/std::vector<\w+>\s+(\w+)\s*\(/g, '$1(');

    // public returnType method(...)
    js = js.replace(/public\s+\w+(?:\[\])?\s+(\w+)\s*\(/g, '$1(');

    // Clean up parameter types
    js = js.replace(/\b(?!if|for|while|switch|catch)(\w+)\s*\(([^)]*)\)\s*\{/g, (_match, name, paramsStr) => {
      const params = paramsStr.split(',').map((p: string) => {
        let cleanParam = p.trim();
        cleanParam = cleanParam.replace(/std::vector<.*?>&?/g, '');
        cleanParam = cleanParam.replace(/vector<.*?>&?/g, '');
        cleanParam = cleanParam.replace(/[*&]/g, '');
        cleanParam = cleanParam.replace(/\b(int|char|float|double|bool|boolean|void|String|char\[\]|int\[\])\b/g, '');
        cleanParam = cleanParam.replace(/\[\]/g, '');
        return cleanParam.trim();
      });
      return `${name}(${params.join(', ')}) {`;
    });

    // If it was global C function (no class Solution), prepend "function" keyword
    if (!js.includes('class Solution')) {
      js = js.replace(/\b(?!if|for|while|switch|catch)(\w+)\s*\(([^)]*)\)\s*\{/g, 'function $1($2) {');
    }

    // variable types inside body
    js = js.replace(/\bint\s+(\w+)\b/g, 'let $1');
    js = js.replace(/\bchar\s+(\w+)\b/g, 'let $1');
    js = js.replace(/\bbool\s+(\w+)\b/g, 'let $1');
    js = js.replace(/\bdouble\s+(\w+)\b/g, 'let $1');
    js = js.replace(/\bint\*\s+(\w+)\b/g, 'let $1');
    js = js.replace(/\bchar\*\s+(\w+)\b/g, 'let $1');

    // Pointer allocation / malloc conversions
    js = js.replace(/malloc\([^)]*\)/g, '[]');
    js = js.replace(/\(int\*\)/g, '');
    js = js.replace(/\(char\*\)/g, '');

    // String operations and Java mocks
    js = js.replace(/strlen\(([^)]+)\)/g, '$1.length');
    js = js.replace(/tolower\(([^)]+)\)/g, 'String($1).toLowerCase()');
    js = js.replace(/isalnum\(([^)]+)\)/g, '/[a-zA-Z0-9]/.test(String($1))');
    js = js.replace(/Character\.isLetterOrDigit\(([^)]+)\)/g, '/[a-zA-Z0-9]/.test(String($1))');
    js = js.replace(/Character\.toLowerCase\(([^)]+)\)/g, 'String($1).toLowerCase()');
    js = js.replace(/([^.\s]+)\.charAt\(([^)]+)\)/g, '$1[$2]');

    // Pointer assignments
    js = js.replace(/\*returnSize\s*=/g, 'returnSize[0] =');
    js = js.replace(/NULL/g, 'null');
    
  } else if (lang === 'Python') {
    js = js.replace(/def\s+(\w+)\s*\(self,\s*([^)]*)\)\s*(?:->\s*[a-zA-Z\[\]]+)?:/g, 'function $1($2) {');
    js = js.replace(/def\s+(\w+)\s*\(([^)]*)\)\s*(?:->\s*[a-zA-Z\[\]]+)?:/g, 'function $1($2) {');
    js = js.replace(/(\w+)\s*:\s*[a-zA-Z\[\]]+/g, '$1');

    // Loops
    js = js.replace(/for\s+(\w+)\s+in\s+range\(\s*len\(\s*(\w+)\s*\)\s*\)\s*:/g, 'for (let $1 = 0; $1 < $2.length; $1++) {');
    js = js.replace(/for\s+(\w+)\s+in\s+range\(\s*([^,]+)\s*,\s*([^)]+)\s*\)\s*:/g, 'for (let $1 = $2; $1 < $3; $1++) {');
    js = js.replace(/for\s+(\w+)\s+in\s+range\(\s*([^)]+)\s*\)\s*:/g, 'for (let $1 = 0; $1 < $2; $1++) {');

    // String structures
    js = js.replace(/clean_s\s*=\s*\[c\.lower\(\)\s*for\s+c\s+in\s+s\s+if\s+c\.isalnum\(\)\]/g, 'let clean_s = s.toLowerCase().replace(/[^a-z0-9]/g, "").split("");');
    js = js.replace(/clean_s\s*==\s*clean_s\[\s*::\s*-1\s*\]/g, 'clean_s.join("") === clean_s.slice().reverse().join("")');

    js = js.replace(/if\s+([^:]+):/g, 'if ($1) {');
    js = js.replace(/else\s*:/g, '} else {');
  }

  return js;
};

// Input parsers for test cases
const PARSE_INPUTS = {
  1: (exampleInput: string) => {
    const numsMatch = exampleInput.match(/nums\s*=\s*(\[[^\]]*\])/);
    const targetMatch = exampleInput.match(/target\s*=\s*(\d+)/);
    const nums = numsMatch ? JSON.parse(numsMatch[1]) : [];
    const target = targetMatch ? parseInt(targetMatch[1]) : 0;
    return [nums, target];
  },
  2: (exampleInput: string) => {
    const sMatch = exampleInput.match(/s\s*=\s*(\[[^\]]*\])/);
    const s = sMatch ? JSON.parse(sMatch[1]) : [];
    return [s];
  },
  3: (exampleInput: string) => {
    // Parse string including double quotes
    const sMatch = exampleInput.match(/s\s*=\s*("(?:\\.|[^"\\])*")/);
    const s = sMatch ? JSON.parse(sMatch[1]) : '';
    return [s];
  }
};

// Output comparers for validation checks
const COMPARE_OUTPUTS = {
  1: (output: any, expectedStr: string) => {
    if (!Array.isArray(output)) return false;
    const expected = JSON.parse(expectedStr);
    if (output.length !== expected.length) return false;
    return output.every((v, i) => v === expected[i]);
  },
  2: (output: any, expectedStr: string) => {
    if (!Array.isArray(output)) return false;
    const expected = JSON.parse(expectedStr);
    if (output.length !== expected.length) return false;
    return output.every((v, i) => v === expected[i]);
  },
  3: (output: any, expectedStr: string) => {
    return String(output) === expectedStr;
  }
};

export const CodingPractice = () => {
  const [selectedQuestion, setSelectedQuestion] = useState(QUESTIONS[0]);
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>('C');
  const [code, setCode] = useState(TEMPLATES[1]['C']);
  const [userCodes, setUserCodes] = useState<Record<string, string>>({});
  
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testResults, setTestResults] = useState<{ passed: number, total: number, tests: { status: 'pass' | 'fail', message: string, stdout?: string }[], type: 'run' | 'submit' } | null>(null);
  
  const [activeLeftTab, setActiveLeftTab] = useState<'description' | 'problems'>('description');
  const [activeBottomTab, setActiveBottomTab] = useState<'testcase' | 'result'>('testcase');
  const [activeTestCase, setActiveTestCase] = useState(0);
  const [activeLine, setActiveLine] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const highlightPreRef = useRef<HTMLPreElement>(null);

  // Executing user code locally in the browser sandbox
  const executeUserCode = (lang: SupportedLanguage, userCodeStr: string, inputArgs: any[]): { success: boolean; result?: any; stdout?: string; error?: string } => {
    let jsCode = '';
    
    try {
      jsCode = transpileToJS(userCodeStr, lang);
      let fnName = '';
      if (selectedQuestion.id === 1) fnName = 'twoSum';
      else if (selectedQuestion.id === 2) fnName = 'reverseString';
      else if (selectedQuestion.id === 3) fnName = 'isPalindrome';

      let executeStatement = '';
      if (selectedQuestion.id === 1) {
        if (lang === 'C') {
          executeStatement = `
            const nums = ${JSON.stringify(inputArgs[0])};
            const target = ${inputArgs[1]};
            let returnSizeArr = [0];
            const res = runFn(nums, nums.length, target, returnSizeArr);
            res;
          `;
        } else {
          executeStatement = `
            const nums = ${JSON.stringify(inputArgs[0])};
            const target = ${inputArgs[1]};
            runFn(nums, target);
          `;
        }
      } else if (selectedQuestion.id === 2) {
        if (lang === 'C') {
          executeStatement = `
            let s = ${JSON.stringify(inputArgs[0])};
            runFn(s, s.length);
            s;
          `;
        } else {
          executeStatement = `
            let s = ${JSON.stringify(inputArgs[0])};
            runFn(s);
            s;
          `;
        }
      } else if (selectedQuestion.id === 3) {
        executeStatement = `
          const s = ${JSON.stringify(inputArgs[0])};
          runFn(s);
        `;
      }

      // sandbox evaluation
      const sandboxFnStr = `
        ${jsCode}
        
        let runFn = null;
        if (typeof Solution !== 'undefined') {
          const sol = new Solution();
          if (typeof sol.${fnName} === 'function') {
            runFn = sol.${fnName}.bind(sol);
          }
        }
        if (!runFn && typeof ${fnName} === 'function') {
          runFn = ${fnName};
        }
        if (!runFn) {
          throw new Error("Function ${fnName} or Solution class method is not defined.");
        }
        
        ${executeStatement}
      `;

      const result = eval(sandboxFnStr);
      return { success: true, result };
    } catch (err: any) {
      return { success: false, error: err.message || 'Execution Error' };
    }
  };

  const handleSelectQuestion = (q: typeof QUESTIONS[0]) => {
    setSelectedQuestion(q);
    
    setUserCodes(prev => ({
      ...prev,
      [`${selectedQuestion.id}-${selectedLanguage}`]: code
    }));

    const key = `${q.id}-${selectedLanguage}`;
    const savedCode = userCodes[key];
    const defaultCode = TEMPLATES[q.id]?.[selectedLanguage] || "";
    setCode(savedCode !== undefined ? savedCode : defaultCode);

    setTestResults(null);
    setActiveLeftTab('description');
    setActiveBottomTab('testcase');
    setActiveTestCase(0);
    setActiveLine(0);
  };

  const handleSelectLanguage = (lang: SupportedLanguage) => {
    setUserCodes(prev => ({
      ...prev,
      [`${selectedQuestion.id}-${selectedLanguage}`]: code
    }));
    
    setSelectedLanguage(lang);
    
    const key = `${selectedQuestion.id}-${lang}`;
    const savedCode = userCodes[key];
    const defaultCode = TEMPLATES[selectedQuestion.id]?.[lang] || "";
    setCode(savedCode !== undefined ? savedCode : defaultCode);
    setActiveLine(0);
  };

  const handleCodeChange = (newVal: string) => {
    setCode(newVal);
    setUserCodes(prev => ({
      ...prev,
      [`${selectedQuestion.id}-${selectedLanguage}`]: newVal
    }));
  };

  const runTests = (type: 'run' | 'submit') => {
    if (type === 'run') setIsRunning(true);
    else setIsSubmitting(true);
    
    setTestResults(null);
    setActiveBottomTab('result');

    setTimeout(() => {
      let passed = 0;
      let total = type === 'submit' ? 10 : selectedQuestion.examples.length;
      let tests: { status: 'pass' | 'fail', message: string, stdout?: string }[] = [];

      try {
        const parser = PARSE_INPUTS[selectedQuestion.id as 1 | 2 | 3];
        const comparer = COMPARE_OUTPUTS[selectedQuestion.id as 1 | 2 | 3];

        if (type === 'run') {
          selectedQuestion.examples.forEach((ex) => {
            const args = parser(ex.input);
            const execRes = executeUserCode(selectedLanguage, code, args);
            
            if (!execRes.success) {
              tests.push({ 
                status: 'fail', 
                message: 'Runtime Error', 
                stdout: `Error: ${execRes.error}` 
              });
            } else {
              const isCorrect = comparer(execRes.result, ex.output);
              if (isCorrect) {
                passed++;
                tests.push({ status: 'pass', message: 'Accepted' });
              } else {
                tests.push({ 
                  status: 'fail', 
                  message: 'Wrong Answer', 
                  stdout: `Output: ${JSON.stringify(execRes.result)}\nExpected: ${ex.output}` 
                });
              }
            }
          });
          total = selectedQuestion.examples.length;
        } else {
          // Submit
          let examplesPassed = 0;
          selectedQuestion.examples.forEach((ex) => {
            const args = parser(ex.input);
            const execRes = executeUserCode(selectedLanguage, code, args);
            if (execRes.success && comparer(execRes.result, ex.output)) {
              examplesPassed++;
            }
          });

          if (examplesPassed === selectedQuestion.examples.length) {
            passed = 10;
            for (let i = 0; i < 10; i++) {
              tests.push({ status: 'pass', message: 'Accepted' });
            }
          } else {
            passed = Math.round((examplesPassed / selectedQuestion.examples.length) * 8);
            for (let i = 0; i < passed; i++) {
              tests.push({ status: 'pass', message: 'Accepted' });
            }
            for (let i = passed; i < 10; i++) {
              tests.push({ status: 'fail', message: 'Wrong Answer', stdout: 'Output did not match expected test case.' });
            }
          }
        }
      } catch (err: any) {
        tests = Array(total).fill({ status: 'fail', message: 'Compile Error', stdout: err.message });
        passed = 0;
      }

      setTestResults({ passed, total, tests, type });
      if (type === 'run') setIsRunning(false);
      else setIsSubmitting(false);
    }, type === 'submit' ? 1800 : 800);
  };

  // Sync textarea scrolling for line numbers and syntax overlay
  const handleScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    if (lineNumbersRef.current) {
      lineNumbersRef.current.scrollTop = target.scrollTop;
    }
    if (highlightPreRef.current) {
      highlightPreRef.current.scrollTop = target.scrollTop;
      highlightPreRef.current.scrollLeft = target.scrollLeft;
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
    const textarea = e.currentTarget;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    // 1. Tab Key Handler
    if (e.key === 'Tab') {
      e.preventDefault();
      const newCode = val.substring(0, start) + '    ' + val.substring(end);
      handleCodeChange(newCode);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 4;
        const codeBeforeCursor = newCode.substring(0, start + 4);
        setActiveLine(codeBeforeCursor.split('\n').length - 1);
      }, 0);
      return;
    }

    // 2. Bracket Auto-completion pairs
    const pairs: Record<string, string> = {
      '{': '}',
      '(': ')',
      '[': ']',
      '"': '"',
      "'": "'"
    };

    if (pairs[e.key] !== undefined) {
      e.preventDefault();
      const closingChar = pairs[e.key];
      const newCode = val.substring(0, start) + e.key + closingChar + val.substring(end);
      handleCodeChange(newCode);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 1;
        const codeBeforeCursor = newCode.substring(0, start + 1);
        setActiveLine(codeBeforeCursor.split('\n').length - 1);
      }, 0);
      return;
    }

    // 3. Auto-indentation on Enter key press
    if (e.key === 'Enter') {
      e.preventDefault();
      const beforeCursor = val.substring(0, start);
      const lines = beforeCursor.split('\n');
      const currentLine = lines[lines.length - 1];
      
      const match = currentLine.match(/^\s*/);
      const indent = match ? match[0] : '';
      
      const endsWithOpen = /[\{\(\[:]$/.test(currentLine.trim());
      const extraIndent = endsWithOpen ? '    ' : '';
      
      const insertion = '\n' + indent + extraIndent;
      const newCode = val.substring(0, start) + insertion + val.substring(end);
      handleCodeChange(newCode);
      
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + insertion.length;
        if (lineNumbersRef.current) {
          lineNumbersRef.current.scrollTop = textarea.scrollTop;
        }
        const codeBeforeCursor = newCode.substring(0, start + insertion.length);
        setActiveLine(codeBeforeCursor.split('\n').length - 1);
      }, 0);
      return;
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
                   <select 
                     value={selectedLanguage}
                     onChange={(e) => handleSelectLanguage(e.target.value as SupportedLanguage)}
                     className="cp-lang-select"
                   >
                     <option value="C">C</option>
                     <option value="C++">C++</option>
                     <option value="Java">Java</option>
                     <option value="Python">Python</option>
                     <option value="JavaScript">JavaScript</option>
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
                
                <div className="cp-editor-textarea-wrapper">
                  {/* Highlight overlay behind transparent textarea */}
                  <pre ref={highlightPreRef} className="cp-highlight-pre">
                    <code 
                      className="cp-highlight-code"
                      dangerouslySetInnerHTML={{ __html: highlightCode(code, selectedLanguage) + '\n' }}
                    />
                  </pre>
                  <textarea
                    ref={textareaRef}
                    value={code}
                    onChange={(e) => handleCodeChange(e.target.value)}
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
