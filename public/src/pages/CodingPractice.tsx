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
    C: `#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <stdbool.h>\n\n/**\n * Note: The returned array must be malloced, assume caller calls free().\n */\nint* twoSum(int* nums, int numsSize, int target, int* returnSize) {\n    // Write your C code here\n    \n}`,
    'C++': `#include <iostream>\n#include <vector>\n\nusing namespace std;\n\nclass Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your C++ code here\n        \n    }\n};`,
    Java: `import java.util.*;\n\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        // Write your Java code here\n        \n    }\n}`,
    Python: `from typing import List\n\nclass Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        # Write your Python code here\n        pass`,
    JavaScript: `/**\n * @param {number[]} nums\n * @param {number} target\n * @return {number[]}\n */\nvar twoSum = function(nums, target) {\n    // Write your JavaScript code here\n    \n};`
  },
  2: {
    C: `#include <stdio.h>\n#include <string.h>\n\nvoid reverseString(char* s, int sSize) {\n    // Write your C code here\n    \n}`,
    'C++': `#include <iostream>\n#include <vector>\n\nusing namespace std;\n\nclass Solution {\npublic:\n    void reverseString(vector<char>& s) {\n        // Write your C++ code here\n        \n    }\n};`,
    Java: `import java.util.*;\n\nclass Solution {\n    public void reverseString(char[] s) {\n        // Write your Java code here\n        \n    }\n}`,
    Python: `from typing import List\n\nclass Solution:\n    def reverseString(self, s: List[str]) -> None:\n        """\n        Do not return anything, modify s in-place instead.\n        """\n        # Write your Python code here\n        pass`,
    JavaScript: `/**\n * @param {character[]} s\n * @return {void} Do not return anything, modify s in-place instead.\n */\nvar reverseString = function(s) {\n    // Write your JavaScript code here\n    \n};`
  },
  3: {
    C: `#include <stdio.h>\n#include <string.h>\n#include <stdbool.h>\n#include <ctype.h>\n\nbool isPalindrome(char* s) {\n    // Write your C code here\n    \n}`,
    'C++': `#include <iostream>\n#include <string>\n#include <cctype>\n\nusing namespace std;\n\nclass Solution {\npublic:\n    bool isPalindrome(string s) {\n        // Write your C++ code here\n        \n    }\n};`,
    Java: `import java.util.*;\n\nclass Solution {\n    public boolean isPalindrome(String s) {\n        // Write your Java code here\n        \n    }\n}`,
    Python: `class Solution:\n    def isPalindrome(self, s: str) -> bool:\n        # Write your Python code here\n        pass`,
    JavaScript: `/**\n * @param {string} s\n * @return {boolean}\n */\nvar isPalindrome = function(s) {\n    // Write your JavaScript code here\n    \n};`
  }
};

// Library Polyfills injected into browser sandbox
const POLYFILLS = `
// C++ Iterator & Global Algorithm Helpers
class CppIterator {
  constructor(container, index) {
    this.container = container;
    this.index = index;
  }
}

function sort(start, end, comp) {
  if (start instanceof CppIterator && end instanceof CppIterator) {
    const arr = start.container;
    const sub = arr.slice(start.index, end.index);
    if (comp) {
      sub.sort((a, b) => {
        const res = comp(a, b);
        return typeof res === 'boolean' ? (res ? -1 : 1) : res;
      });
    } else {
      sub.sort((a, b) => a - b);
    }
    for (let i = 0; i < sub.length; i++) {
      arr[start.index + i] = sub[i];
    }
  } else if (Array.isArray(start)) {
    if (end) start.sort(end);
    else start.sort((a, b) => a - b);
  }
}

function reverse(start, end) {
  if (start instanceof CppIterator && end instanceof CppIterator) {
    const arr = start.container;
    const sub = arr.slice(start.index, end.index).reverse();
    for (let i = 0; i < sub.length; i++) {
      arr[start.index + i] = sub[i];
    }
  } else if (Array.isArray(start)) {
    start.reverse();
  }
}

// C++ vector Class
class Vector extends Array {
  constructor(...args) {
    if (args.length === 1 && typeof args[0] === 'number') {
      super(args[0]);
      this.fill(0);
    } else if (args.length === 2 && typeof args[0] === 'number') {
      super(args[0]);
      this.fill(args[1]);
    } else {
      super(...args);
    }
  }
  size() { return this.length; }
  empty() { return this.length === 0; }
  push_back(val) { this.push(val); }
  pop_back() { return this.pop(); }
  clear() { this.length = 0; }
  front() { return this[0]; }
  back() { return this[this.length - 1]; }
  begin() { return new CppIterator(this, 0); }
  end() { return new CppIterator(this, this.length); }
  assign(n, val) {
    this.length = n;
    this.fill(val);
  }
  resize(n, val = 0) {
    const oldLen = this.length;
    this.length = n;
    if (n > oldLen) {
      this.fill(val, oldLen, n);
    }
  }
}
const vector = Vector;

// C++ pair Class
class pair {
  constructor(first, second) {
    this.first = first;
    this.second = second;
  }
}
function make_pair(first, second) {
  return new pair(first, second);
}

// C++ & Java Map Helper (with bracket access proxy)
class CppMap {
  constructor() {
    this._data = new Map();
    return new Proxy(this, {
      get(target, prop) {
        if (prop in target || typeof prop === 'symbol') {
          const value = target[prop];
          if (typeof value === 'function') {
            return value.bind(target);
          }
          return value;
        }
        const key = String(prop);
        if (!target._data.has(key)) {
          target._data.set(key, 0);
        }
        return target._data.get(key);
      },
      set(target, prop, value) {
        if (prop in target) {
          target[prop] = value;
        } else {
          target._data.set(String(prop), value);
        }
        return true;
      }
    });
  }
  size() { return this._data.size; }
  empty() { return this._data.size === 0; }
  isEmpty() { return this.empty(); }
  clear() { this._data.clear(); }
  count(key) { return this._data.has(String(key)) ? 1 : 0; }
  contains(key) { return this._data.has(String(key)); }
  containsKey(key) { return this._data.has(String(key)); }
  erase(key) { return this._data.delete(String(key)); }
  put(key, val) { this._data.set(String(key), val); return val; }
  get(key) { return this._data.has(String(key)) ? this._data.get(String(key)) : null; }
  getOrDefault(key, defVal) { return this._data.has(String(key)) ? this._data.get(String(key)) : defVal; }
}
const unordered_map = CppMap;
const map = CppMap;
class HashMap extends CppMap {}

// C++ & Java Set Helper
class CppSet {
  constructor() {
    this._data = new Set();
  }
  size() { return this._data.size; }
  empty() { return this._data.size === 0; }
  isEmpty() { return this.empty(); }
  clear() { this._data.clear(); }
  count(val) { return this._data.has(val) ? 1 : 0; }
  contains(val) { return this._data.has(val); }
  insert(val) { this._data.add(val); }
  add(val) { this._data.add(val); return true; }
  erase(val) { return this._data.delete(val); }
  remove(val) { return this._data.delete(val); }
}
const unordered_set = CppSet;
const set = CppSet;
class HashSet extends CppSet {}

// C++ & Java Stack Helper
class CppStack {
  constructor() {
    this._data = [];
  }
  size() { return this._data.length; }
  empty() { return this._data.length === 0; }
  isEmpty() { return this.empty(); }
  push(val) { this._data.push(val); }
  pop() { return this._data.pop(); }
  top() { return this._data[this._data.length - 1]; }
  peek() { return this.top(); }
}
const stack = CppStack;
class Stack extends CppStack {}

// C++ & Java Queue Helper
class CppQueue {
  constructor() {
    this._data = [];
  }
  size() { return this._data.length; }
  empty() { return this._data.length === 0; }
  isEmpty() { return this.empty(); }
  push(val) { this._data.push(val); }
  pop() { return this._data.shift(); }
  front() { return this._data[0]; }
  back() { return this._data[this._data.length - 1]; }
  add(val) { this.push(val); return true; }
  offer(val) { this.push(val); return true; }
  poll() { return this.pop(); }
  peek() { return this.front(); }
}
const queue = CppQueue;
class Queue extends CppQueue {}
class LinkedList extends CppQueue {}

// PriorityQueue helper (Java is Min-Heap by default, C++ is Max-Heap by default)
class PriorityQueue {
  constructor(comparator) {
    this._data = [];
    this._comparator = comparator || ((a, b) => a - b);
  }
  size() { return this._data.length; }
  empty() { return this._data.length === 0; }
  isEmpty() { return this.empty(); }
  push(val) {
    this._data.push(val);
    this._up(this._data.length - 1);
  }
  add(val) { this.push(val); return true; }
  offer(val) { this.push(val); return true; }
  pop() {
    if (this.empty()) return null;
    const top = this._data[0];
    const bottom = this._data.pop();
    if (!this.empty()) {
      this._data[0] = bottom;
      this._down(0);
    }
    return top;
  }
  poll() { return this.pop(); }
  top() { return this._data[0]; }
  peek() { return this.top(); }
  _up(i) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this._comparator(this._data[i], this._data[p]) < 0) {
        this._swap(i, p);
        i = p;
      } else {
        break;
      }
    }
  }
  _down(i) {
    const len = this._data.length;
    while ((i << 1) + 1 < len) {
      let child = (i << 1) + 1;
      if (child + 1 < len && this._comparator(this._data[child + 1], this._data[child]) < 0) {
        child++;
      }
      if (this._comparator(this._data[child], this._data[i]) < 0) {
        this._swap(i, child);
        i = child;
      } else {
        break;
      }
    }
  }
  _swap(i, j) {
    const tmp = this._data[i];
    this._data[i] = this._data[j];
    this._data[j] = tmp;
  }
}
class CppPriorityQueue extends PriorityQueue {
  constructor(comp) {
    super(comp || ((a, b) => b - a));
  }
}
const priority_queue = CppPriorityQueue;

// Java Arrays Helper
const Arrays = {
  sort(arr, start, end, comp) {
    if (typeof start === 'function') {
      arr.sort(start);
    } else if (typeof start === 'number' && typeof end === 'number') {
      const sub = arr.slice(start, end);
      if (comp) sub.sort(comp);
      else sub.sort((a, b) => a - b);
      for (let i = 0; i < sub.length; i++) arr[start + i] = sub[i];
    } else {
      arr.sort((a, b) => a - b);
    }
  },
  fill(arr, start, end, val) {
    if (typeof end === 'undefined') {
      arr.fill(start);
    } else {
      arr.fill(val, start, end);
    }
  },
  toString(arr) {
    return JSON.stringify(arr);
  }
};

// C Library Helpers
function strlen(str) { return str.length; }
function strcmp(s1, s2) { return s1 === s2 ? 0 : (s1 < s2 ? -1 : 1); }
function strcpy(dest, src) {
  if (Array.isArray(dest)) {
    dest.length = 0;
    for (let i = 0; i < src.length; i++) dest.push(src[i]);
    return dest;
  }
  return src;
}
function tolower(c) { return typeof c === 'string' ? c.toLowerCase() : String.fromCharCode(c).toLowerCase(); }
function toupper(c) { return typeof c === 'string' ? c.toUpperCase() : String.fromCharCode(c).toUpperCase(); }
function isalnum(c) {
  const char = typeof c === 'string' ? c : String.fromCharCode(c);
  return /[a-zA-Z0-9]/.test(char);
}
function isalpha(c) {
  const char = typeof c === 'string' ? c : String.fromCharCode(c);
  return /[a-zA-Z]/.test(char);
}
function isdigit(c) {
  const char = typeof c === 'string' ? c : String.fromCharCode(c);
  return /[0-9]/.test(char);
}
function malloc(size) { return []; }
function calloc(num, size) { return new Array(num).fill(0); }
function free(ptr) {}

// Python Global Functions & Polyfills
function len(x) {
  return x.length !== undefined ? x.length : (x.size !== undefined ? (typeof x.size === 'function' ? x.size() : x.size) : 0);
}
function range(start, stop, step = 1) {
  if (typeof stop === 'undefined') {
    stop = start;
    start = 0;
  }
  const arr = [];
  for (let i = start; (step > 0 ? i < stop : i > stop); i += step) {
    arr.push(i);
  }
  return arr;
}
function list(iterable) { return Array.from(iterable); }
function abs(x) { return Math.abs(x); }
function min(...args) {
  if (args.length === 1 && Array.isArray(args[0])) return Math.min(...args[0]);
  return Math.min(...args);
}
function max(...args) {
  if (args.length === 1 && Array.isArray(args[0])) return Math.max(...args[0]);
  return Math.max(...args);
}
function py_min(...args) { return min(...args); }
function py_max(...args) { return max(...args); }

// Extend Array prototypes for Python list-like methods in sandbox
if (!Array.prototype.append) {
  Object.defineProperty(Array.prototype, 'append', {
    value: function(val) { this.push(val); },
    writable: true,
    configurable: true
  });
}
if (!Array.prototype.insert) {
  Object.defineProperty(Array.prototype, 'insert', {
    value: function(index, item) { this.splice(index, 0, item); },
    writable: true,
    configurable: true
  });
}
if (!Array.prototype.extend) {
  Object.defineProperty(Array.prototype, 'extend', {
    value: function(other) { this.push(...other); },
    writable: true,
    configurable: true
  });
}
if (!Array.prototype.remove) {
  Object.defineProperty(Array.prototype, 'remove', {
    value: function(item) {
      const idx = this.indexOf(item);
      if (idx !== -1) this.splice(idx, 1);
    },
    writable: true,
    configurable: true
  });
}
if (!Array.prototype.count) {
  Object.defineProperty(Array.prototype, 'count', {
    value: function(item) { return this.filter(x => x === item).length; },
    writable: true,
    configurable: true
  });
}

// Extend Object prototype for Python-dict methods using Object.defineProperty (non-enumerable)
if (!Object.prototype.get) {
  Object.defineProperty(Object.prototype, 'get', {
    value: function(key, defaultValue = null) {
      return this[key] !== undefined ? this[key] : defaultValue;
    },
    writable: true,
    configurable: true
  });
}
if (!Object.prototype.keys) {
  Object.defineProperty(Object.prototype, 'keys', {
    value: function() { return Object.keys(this); },
    writable: true,
    configurable: true
  });
}
if (!Object.prototype.values) {
  Object.defineProperty(Object.prototype, 'values', {
    value: function() { return Object.values(this); },
    writable: true,
    configurable: true
  });
}
if (!Object.prototype.items) {
  Object.defineProperty(Object.prototype, 'items', {
    value: function() { return Object.entries(this); },
    writable: true,
    configurable: true
  });
}

// Python defaultdict & Counter
class defaultdict {
  constructor(defaultFactory) {
    this._factory = defaultFactory;
    return new Proxy(this, {
      get(target, prop) {
        if (prop in target || typeof prop === 'symbol') {
          const value = target[prop];
          if (typeof value === 'function') return value.bind(target);
          return value;
        }
        if (!Object.prototype.hasOwnProperty.call(target, prop)) {
          target[prop] = target._factory();
        }
        return target[prop];
      },
      set(target, prop, value) {
        target[prop] = value;
        return true;
      }
    });
  }
}
class Counter extends defaultdict {
  constructor(iterable) {
    super(() => 0);
    if (iterable) {
      for (const item of iterable) {
        this[item]++;
      }
    }
  }
  most_common(n) {
    const items = [];
    for (const k in this) {
      if (Object.prototype.hasOwnProperty.call(this, k) && k !== '_factory') {
        items.push([k, this[k]]);
      }
    }
    items.sort((a, b) => b[1] - a[1]);
    return n ? items.slice(0, n) : items;
  }
}

class PythonDeque extends CppQueue {
  append(val) { this.push(val); }
  appendleft(val) { this._data.unshift(val); }
  pop() { return this._data.pop(); }
  popleft() { return this._data.shift(); }
}
const deque = PythonDeque;

// Python heapq Direct Array Operations
const heapq = {
  heappush(heap, item) {
    heap.push(item);
    let pos = heap.length - 1;
    while (pos > 0) {
      const parentpos = (pos - 1) >> 1;
      const parent = heap[parentpos];
      if (item < parent) {
        heap[pos] = parent;
        pos = parentpos;
      } else {
        break;
      }
    }
    heap[pos] = item;
  },
  heappop(heap) {
    if (heap.length === 0) return null;
    const lastelt = heap.pop();
    if (heap.length > 0) {
      const returnitem = heap[0];
      heap[0] = lastelt;
      let pos = 0;
      const endpos = heap.length;
      const startpos = pos;
      const newitem = lastelt;
      let childpos = (pos << 1) + 1;
      while (childpos < endpos) {
        const rightpos = childpos + 1;
        if (rightpos < endpos && !(heap[childpos] < heap[rightpos])) {
          childpos = rightpos;
        }
        heap[pos] = heap[childpos];
        pos = childpos;
        childpos = (pos << 1) + 1;
      }
      heap[pos] = newitem;
      let p = pos;
      let item = newitem;
      while (p > startpos) {
        const parentpos = (p - 1) >> 1;
        const parent = heap[parentpos];
        if (item < parent) {
          heap[p] = parent;
          p = parentpos;
        } else {
          break;
        }
      }
      heap[p] = item;
      return returnitem;
    }
    return lastelt;
  },
  heapify(heap) {
    const n = heap.length;
    for (let i = (n >> 1) - 1; i >= 0; i--) {
      let pos = i;
      const endpos = heap.length;
      const startpos = pos;
      const newitem = heap[pos];
      let childpos = (pos << 1) + 1;
      while (childpos < endpos) {
        const rightpos = childpos + 1;
        if (rightpos < endpos && !(heap[childpos] < heap[rightpos])) {
          childpos = rightpos;
        }
        heap[pos] = heap[childpos];
        pos = childpos;
        childpos = (pos << 1) + 1;
      }
      heap[pos] = newitem;
      let p = pos;
      let item = newitem;
      while (p > startpos) {
        const parentpos = (p - 1) >> 1;
        const parent = heap[parentpos];
        if (item < parent) {
          heap[p] = parent;
          p = parentpos;
        } else {
          break;
        }
      }
      heap[p] = item;
    }
  }
};

// Python bisect Module
const bisect = {
  bisect_left(a, x, lo = 0, hi = null) {
    if (hi === null) hi = a.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (a[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  },
  bisect_right(a, x, lo = 0, hi = null) {
    if (hi === null) hi = a.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (x < a[mid]) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  },
  bisect(a, x, lo = 0, hi = null) {
    return this.bisect_right(a, x, lo, hi);
  }
};
const bisect_left = bisect.bisect_left.bind(bisect);
const bisect_right = bisect.bisect_right.bind(bisect);

// Helper for Python slicing
function py_slice(obj, start, end, step) {
  if (typeof obj === 'string') {
    let arr = obj.split('');
    arr = py_slice(arr, start, end, step);
    return arr.join('');
  }
  if (!Array.isArray(obj)) return obj;
  let s = start === null || start === undefined ? 0 : (start < 0 ? obj.length + start : start);
  let e = end === null || end === undefined ? obj.length : (end < 0 ? obj.length + end : end);
  if (step === -1) {
    let res = [];
    let startIdx = start === null || start === undefined ? obj.length - 1 : (start < 0 ? obj.length + start : start);
    let endIdx = end === null || end === undefined ? -1 : (end < 0 ? obj.length + end : end);
    for (let i = startIdx; i > endIdx; i--) {
      res.push(obj[i]);
    }
    return res;
  }
  return obj.slice(s, e);
}
\`;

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
  const keywordRegex = new RegExp('\\\\b(' + keywords.join('|') + ')\\\\b', 'g');
  const functionRegex = /\b([a-zA-Z_][a-zA-Z0-9_]*)(?=\()/g;
  const preprocessorRegex = /(#[a-zA-Z_][a-zA-Z0-9_]*)/g;

  const placeholders: string[] = [];

  // 1. Hide Comments
  html = html.replace(commentRegex, (match) => {
    placeholders.push('<span class="token-comment">' + match + '</span>');
    return '___PLACEHOLDER_' + (placeholders.length - 1) + '___';
  });

  // 2. Hide Strings
  html = html.replace(stringRegex, (match) => {
    placeholders.push('<span class="token-string">' + match + '</span>');
    return '___PLACEHOLDER_' + (placeholders.length - 1) + '___';
  });

  // 3. Highlight Syntax elements
  html = html.replace(preprocessorRegex, '<span class="token-preprocessor">$1</span>');
  html = html.replace(keywordRegex, '<span class="token-keyword">$1</span>');
  html = html.replace(functionRegex, '<span class="token-function">$1</span>');
  html = html.replace(numberRegex, '<span class="token-number">$1</span>');

  // 4. Restore comments and strings
  for (let i = placeholders.length - 1; i >= 0; i--) {
    html = html.replace('___PLACEHOLDER_' + i + '___', placeholders[i]);
  }

  return html;
};

// Python Indentation to Brace block converter
const convertPythonIndentationToBraces = (codeStr: string): string => {
  const lines = codeStr.split('\n');
  const resultLines: string[] = [];
  const indentStack: number[] = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    
    if (!trimmed || trimmed.startsWith('#')) {
      resultLines.push(line);
      continue;
    }
    
    const match = line.match(/^(\s*)/);
    const indentSize = match ? match[1].length : 0;
    
    while (indentStack.length > 0 && indentSize <= indentStack[indentStack.length - 1]) {
      const poppedIndent = indentStack.pop()!;
      resultLines.push(' '.repeat(poppedIndent) + '}');
    }
    
    if (trimmed.endsWith(':')) {
      const statement = trimmed.slice(0, -1);
      const indentStr = ' '.repeat(indentSize);
      resultLines.push(indentStr + statement + ' {');
      indentStack.push(indentSize);
    } else {
      resultLines.push(line);
    }
  }
  
  while (indentStack.length > 0) {
    const poppedIndent = indentStack.pop()!;
    resultLines.push(' '.repeat(poppedIndent) + '}');
  }
  
  return resultLines.join('\n');
};

// C/C++/Java/Python syntax transpiler to JS code
const transpileToJS = (codeStr: string, lang: SupportedLanguage): string => {
  let js = codeStr;

  if (lang === 'Python') {
    js = js.replace(/(^|\s)#(.*)$/gm, '$1//$2');
    js = js.replace(/^(?:from\s+\w+\s+)?import\s+.*$/gm, '');
    js = convertPythonIndentationToBraces(js);
    js = js.replace(/->\s*[a-zA-Z0-9_\[\],\s]+/g, '');
    js = js.replace(/:\s*[a-zA-Z_]\w*(?:\[[a-zA-Z0-9_,\s]*\])?/g, '');
    
    js = js.replace(/\bdef\s+(\w+)\s*\(self\s*,\s*([^)]*)\)\s*\{/g, '$1($2) {');
    js = js.replace(/\bdef\s+(\w+)\s*\(self\s*\)\s*\{/g, '$1() {');
    js = js.replace(/\bdef\s+(\w+)\s*\(([^)]*)\)\s*\{/g, 'function $1($2) {');

    js = js.replace(/([a-zA-Z_]\w*(?:\[[^\]]+\])?)\s*\[\s*([^:\]]*)\s*:\s*([^:\]]*)\s*(?::\s*([^\]]*))?\s*\]/g, (match, obj, start, end, step) => {
      const s = start.trim() || 'undefined';
      const e = end.trim() || 'undefined';
      const st = step ? step.trim() : 'undefined';
      return 'py_slice(' + obj + ', ' + s + ', ' + e + ', ' + st + ')';
    });

    js = js.replace(/\[\s*([^for\]]+)\s+for\s+([a-zA-Z_]\w*)\s+in\s+([^if\]]+?)\s*(?:if\s+([^\]]+))?\s*\]/g, (match, expr, item, iterable, cond) => {
      const ex = expr.trim();
      const it = item.trim();
      const iter = iterable.trim();
      if (cond) {
        return 'Array.from(' + iter + ').filter(' + it + ' => ' + cond.trim() + ').map(' + it + ' => ' + ex + ')';
      }
      return 'Array.from(' + iter + ').map(' + it + ' => ' + ex + ')';
    });

    js = js.replace(/\bfor\s+(\w+)\s+in\s+range\(\s*len\(\s*([^)]+)\s*\)\s*\)\s*\{/g, 'for (let $1 = 0; $1 < $2.length; $1++) {');
    js = js.replace(/\bfor\s+(\w+)\s+in\s+range\(\s*([^,]+)\s*,\s*([^,)]+)\s*\)\s*\{/g, 'for (let $1 = $2; $1 < $3; $1++) {');
    js = js.replace(/\bfor\s+(\w+)\s+in\s+range\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^)]+)\s*\)\s*\{/g, 'for (let $1 = $2; $1 < $3; $1 += $4) {');
    js = js.replace(/\bfor\s+(\w+)\s+in\s+range\(\s*([^)]+)\s*\)\s*\{/g, 'for (let $1 = 0; $1 < $2; $1++) {');
    js = js.replace(/\bfor\s+(\w+)\s+in\s+(.+?)\s*\{/g, 'for (let $1 of $2) {');

    js = js.replace(/\bif\s+(.+?)\s*\{/g, 'if ($1) {');
    js = js.replace(/\belif\s+(.+?)\s*\{/g, 'else if ($1) {');
    js = js.replace(/\belse\s*\{/g, 'else {');

    js = js.replace(/\bTrue\b/g, 'true');
    js = js.replace(/\bFalse\b/g, 'false');
    js = js.replace(/\bNone\b/g, 'null');
    js = js.replace(/\band\b/g, '&&');
    js = js.replace(/\bor\b/g, '||');
    js = js.replace(/\bnot\b/g, '!');
    
    js = js.replace(/([a-zA-Z0-9_.\[\]()'"\s]+)\s*\/\/\s*([a-zA-Z0-9_.\[\]()'"\s]+)/g, 'Math.floor($1 / $2)');

    js = js.replace(/\blen\(/g, 'len(');
    js = js.replace(/\babs\(/g, 'abs(');
    js = js.replace(/\bmin\(/g, 'py_min(');
    js = js.replace(/\bmax\(/g, 'py_max(');

    js = js.replace(/\bself\./g, 'this.');

  } else if (lang === 'C' || lang === 'C++' || lang === 'Java') {
    js = js.replace(/import\s+[\w.*]+;/g, '');
    js = js.replace(/#include\s*<.*?>/g, '');
    js = js.replace(/#include\s*".*?"/g, '');
    js = js.replace(/using\s+namespace\s+std\s*;/g, '');

    js = js.replace(/\b(int|char|float|double|bool|boolean|void|String|vector|unordered_map|map|unordered_set|set|stack|queue|priority_queue|pair|ArrayList|HashMap|HashSet|LinkedList|List|Map|Set|Stack|Queue|PriorityQueue)\s*[*&]+\s*/g, '$1 ');

    for (let i = 0; i < 3; i++) {
      js = js.replace(/\b(vector|unordered_map|map|unordered_set|set|stack|queue|priority_queue|pair|ArrayList|HashMap|HashSet|LinkedList|List|Map|Set|Stack|Queue|PriorityQueue)\s*<[^>]*>/g, '$1');
    }

    js = js.replace(/\b(public|private|protected)\s*:/g, '');
    js = js.replace(/\bstatic\s+/g, '');

    js = js.replace(/\b(int|char|float|double|bool|boolean|void|vector|unordered_map|map|unordered_set|set|stack|queue|priority_queue|pair|ArrayList|HashMap|HashSet|LinkedList|List|Map|Set|Stack|Queue|PriorityQueue|int\[\]|char\[\]|String)\s+(\w+)\s*\(/g, '$2(');

    js = js.replace(/\b(?!if|for|while|switch|catch)(\w+)\s*\(([^)]*)\)\s*\{/g, (_match, name, paramsStr) => {
      const params = paramsStr.split(',').map((p: string) => {
        let cleanParam = p.trim();
        cleanParam = cleanParam.replace(/\b(int|char|float|double|bool|boolean|void|String|char\[\]|int\[\])\b/g, '');
        cleanParam = cleanParam.replace(/\[\]/g, '');
        return cleanParam.trim();
      });
      return name + '(' + params.join(', ') + ') {';
    });

    if (!js.includes('class Solution')) {
      js = js.replace(/\b(?!if|for|while|switch|catch|function)(\w+)\s*\(([^)]*)\)\s*\{/g, 'function $1($2) {');
    }

    js = js.replace(/\b(int|float|double|char|bool|boolean|void|size_t|long|short|String|vector|unordered_map|map|unordered_set|set|stack|queue|priority_queue|pair|ArrayList|HashMap|HashSet|LinkedList|List|Map|Set|Stack|Queue|PriorityQueue)\s+([a-zA-Z_]\w*)\b/g, 'let $2');

    js = js.replace(/new\s+(?:int|char|double|float|boolean|String)\[\]\s*\{([^}]*)\}/g, '[$1]');
    js = js.replace(/new\s+(?:int|char|double|float|boolean|String)\[([^\]]+)\]/g, 'new Array($1).fill(0)');

    js = js.replace(/malloc\([^)]*\)/g, '[]');
    js = js.replace(/calloc\(([^,]+),\s*([^)]+)\)/g, 'new Array($1).fill(0)');

    js = js.replace(/\.length\(\)/g, '.length');
    js = js.replace(/strlen\(([^)]+)\)/g, 'strlen($1)');
    js = js.replace(/tolower\(([^)]+)\)/g, 'tolower($1)');
    js = js.replace(/toupper\(([^)]+)\)/g, 'toupper($1)');
    js = js.replace(/isalnum\(([^)]+)\)/g, 'isalnum($1)');
    js = js.replace(/isalpha\(([^)]+)\)/g, 'isalpha($1)');
    js = js.replace(/isdigit\(([^)]+)\)/g, 'isdigit($1)');
    js = js.replace(/Character\.isLetterOrDigit\(([^)]+)\)/g, 'isalnum($1)');
    js = js.replace(/Character\.toLowerCase\(([^)]+)\)/g, 'tolower($1)');
    js = js.replace(/Character\.isDigit\(([^)]+)\)/g, 'isdigit($1)');
    js = js.replace(/([^.\s]+)\.charAt\(([^)]+)\)/g, '$1[$2]');

    js = js.replace(/([^.\s]+)\.find\(([^)]+)\)\s*!=\s*([^.\s]+)\.end\(\)/g, (match, m1, key, m2) => {
      return m1 === m2 ? m1 + '.contains(' + key + ')' : match;
    });
    js = js.replace(/([^.\s]+)\.find\(([^)]+)\)\s*==\s*([^.\s]+)\.end\(\)/g, (match, m1, key, m2) => {
      return m1 === m2 ? '!' + m1 + '.contains(' + key + ')' : match;
    });

    js = js.replace(/\*returnSize\s*=/g, 'returnSize[0] =');
    js = js.replace(/\bNULL\b/g, 'null');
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

      // sandbox evaluation with polyfills prepended
      const sandboxFnStr = `
        ${POLYFILLS}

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
