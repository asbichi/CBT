import React, { useState, useEffect, useCallback, useRef } from 'react';
import { X, Delete, Calculator, GripHorizontal } from 'lucide-react';

interface ScientificCalculatorProps {
  onClose?: () => void;
  title?: string;
  compact?: boolean;
  enableKeyboard?: boolean;
}

const SAFE_EXPRESSION_REGEX = /^[0-9+\-*/().,^\sA-Za-zπ√×÷]*$/;

function evaluateExpression(rawExpr: string, isDegrees: boolean): string {
  const expr = rawExpr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\^/g, '**')
    .replace(/π/g, '(Math.PI)');

  if (!expr.trim() || !SAFE_EXPRESSION_REGEX.test(rawExpr)) {
    throw new Error('Invalid expression');
  }

  // Safely evaluate using scoped math helpers (avoid corrupting scientific notation like 1e-5)
  const sinFn = (x: number) => Math.sin(isDegrees ? (x * Math.PI) / 180 : x);
  const cosFn = (x: number) => Math.cos(isDegrees ? (x * Math.PI) / 180 : x);
  const tanFn = (x: number) => Math.tan(isDegrees ? (x * Math.PI) / 180 : x);
  const logFn = (x: number) => Math.log10(x);
  const lnFn = (x: number) => Math.log(x);
  const sqrtFn = (x: number) => Math.sqrt(x);

  // eslint-disable-next-line no-new-func
  const fn = new Function(
    'sin',
    'cos',
    'tan',
    'log',
    'ln',
    'sqrt',
    'Math',
    `"use strict"; return (${expr});`,
  );
  const rawResult = fn(sinFn, cosFn, tanFn, logFn, lnFn, sqrtFn, Math);

  if (typeof rawResult !== 'number' || !Number.isFinite(rawResult)) {
    return 'Error';
  }

  // Avoid floating-point noise like 0.30000000000000004 or sin(180) = 1.22e-16
  if (Math.abs(rawResult) < 1e-12) return '0';
  const rounded = Number(rawResult.toPrecision(10));
  return rounded.toString();
}

export const ScientificCalculator: React.FC<ScientificCalculatorProps> = ({
  onClose,
  title = 'UTME Scientific Calculator',
  compact = false,
  enableKeyboard = false,
}) => {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const [newNumber, setNewNumber] = useState(true);
  const [isDegrees, setIsDegrees] = useState(true);
  const [justEvaluated, setJustEvaluated] = useState(false);

  const handleNumber = useCallback((num: string) => {
    if (display === 'Error' || justEvaluated) {
      setDisplay(num);
      if (justEvaluated) setEquation('');
      setJustEvaluated(false);
      setNewNumber(false);
      return;
    }
    if (newNumber) {
      setDisplay(num);
      setNewNumber(false);
    } else {
      setDisplay(display === '0' ? num : display + num);
    }
  }, [display, justEvaluated, newNumber]);

  const handleConstant = useCallback((value: string) => {
    if (justEvaluated) setEquation('');
    setDisplay(value);
    setJustEvaluated(false);
    setNewNumber(true);
  }, [justEvaluated]);

  const handleDecimal = useCallback(() => {
    if (display === 'Error' || justEvaluated) {
      setDisplay('0.');
      if (justEvaluated) setEquation('');
      setJustEvaluated(false);
      setNewNumber(false);
      return;
    }
    if (newNumber) {
      setDisplay('0.');
      setNewNumber(false);
    } else if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  }, [display, justEvaluated, newNumber]);

  const handleOperator = useCallback((op: string) => {
    if (display === 'Error') return;
    if (justEvaluated) {
      setEquation(`${display} ${op} `);
      setJustEvaluated(false);
      setNewNumber(true);
      return;
    }
    if (newNumber && equation.trim().length > 0 && /[+\-×÷^]\s*$/.test(equation)) {
      // Allow replacing the trailing operator cleanly
      setEquation(equation.replace(/[+\-×÷^]\s*$/, `${op} `));
      return;
    }
    setEquation(`${equation}${display} ${op} `);
    setNewNumber(true);
  }, [display, equation, justEvaluated, newNumber]);

  const handleParen = useCallback((paren: '(' | ')') => {
    if (display === 'Error') return;
    if (paren === '(') {
      if (justEvaluated) {
        setEquation('(');
        setJustEvaluated(false);
      } else {
        setEquation(`${equation}(`);
      }
      setNewNumber(true);
    } else {
      setEquation(`${equation}${newNumber ? '' : display}) `);
      setNewNumber(true);
    }
  }, [display, equation, justEvaluated, newNumber]);

  const handleClear = useCallback(() => {
    setDisplay('0');
    setEquation('');
    setNewNumber(true);
    setJustEvaluated(false);
  }, []);

  const handleBackspace = useCallback(() => {
    if (display === 'Error' || justEvaluated) {
      setDisplay('0');
      setNewNumber(true);
      setJustEvaluated(false);
      return;
    }
    if (display.length > 1) {
      setDisplay(display.slice(0, -1));
    } else {
      setDisplay('0');
      setNewNumber(true);
    }
  }, [display, justEvaluated]);

  const handleCalculate = useCallback(() => {
    if (display === 'Error') return;
    try {
      const exprToRun =
        equation && newNumber && /[+\-×÷^]\s*$/.test(equation)
          ? equation + display
          : equation && newNumber && /\)\s*$/.test(equation)
            ? equation
            : equation + display;

      const openCount = (exprToRun.match(/\(/g) || []).length;
      const closeCount = (exprToRun.match(/\)/g) || []).length;
      const balancedExpr = exprToRun + ')'.repeat(Math.max(0, openCount - closeCount));

      const formatted = evaluateExpression(balancedExpr, isDegrees);
      setDisplay(formatted);
      setEquation('');
      setNewNumber(true);
      setJustEvaluated(true);
    } catch {
      setDisplay('Error');
      setEquation('');
      setNewNumber(true);
      setJustEvaluated(true);
    }
  }, [display, equation, isDegrees, newNumber]);

  const handleScientific = useCallback((func: string) => {
    if (display === 'Error') return;
    try {
      const val = parseFloat(display);
      if (Number.isNaN(val)) return;
      let res = 0;
      switch (func) {
        case 'sin':
          res = Math.sin(isDegrees ? (val * Math.PI) / 180 : val);
          break;
        case 'cos':
          res = Math.cos(isDegrees ? (val * Math.PI) / 180 : val);
          break;
        case 'tan':
          res = Math.tan(isDegrees ? (val * Math.PI) / 180 : val);
          break;
        case 'sqrt':
          res = Math.sqrt(val);
          break;
        case 'square':
          res = val * val;
          break;
        case 'inv':
          res = 1 / val;
          break;
        case 'log':
          res = Math.log10(val);
          break;
        case 'ln':
          res = Math.log(val);
          break;
        case 'percent':
          res = val / 100;
          break;
        case 'neg':
          res = -val;
          break;
        default:
          res = val;
      }
      if (!Number.isFinite(res)) {
        setDisplay('Error');
      } else if (Math.abs(res) < 1e-12) {
        setDisplay('0');
      } else {
        setDisplay(Number(res.toPrecision(10)).toString());
      }
      setNewNumber(true);
    } catch {
      setDisplay('Error');
      setNewNumber(true);
    }
  }, [display, isDegrees]);

  useEffect(() => {
    if (!enableKeyboard) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (compact && !title.includes('CBT') && document.getElementById('floating-cbt-calculator')) {
        return;
      }

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleNumber(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleDecimal();
      } else if (e.key === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleOperator('-');
      } else if (e.key === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (e.key === '^') {
        e.preventDefault();
        handleOperator('^');
      } else if (e.key === '(' || e.key === ')') {
        e.preventDefault();
        handleParen(e.key);
      } else if (e.key === '%') {
        e.preventDefault();
        handleScientific('percent');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleCalculate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        if (onClose && title.includes('CBT')) {
          e.preventDefault();
          onClose();
        } else {
          handleClear();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    enableKeyboard,
    compact,
    title,
    handleNumber,
    handleDecimal,
    handleOperator,
    handleParen,
    handleScientific,
    handleCalculate,
    handleBackspace,
    handleClear,
    onClose,
  ]);

  const btnBase = compact ? 'py-2 rounded-lg text-xs' : 'py-2.5 rounded-lg text-xs';
  const numBtnBase = compact ? 'py-2.5 rounded-lg text-sm' : 'py-3 rounded-lg text-sm';

  return (
    <div className="bg-slate-900 text-white rounded-2xl shadow-xl border border-slate-700/80 overflow-hidden select-none">
      {/* Header */}
      <div className="bg-slate-800 px-3.5 py-2.5 flex justify-between items-center border-b border-slate-700/80">
        <div className="flex items-center gap-2 min-w-0">
          <Calculator className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-mono text-[11px] font-bold text-emerald-300 uppercase tracking-wider truncate">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsDegrees((d) => !d)}
            className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-700 hover:bg-slate-600 text-blue-300 border border-slate-600 transition-colors cursor-pointer"
            title="Toggle Degrees / Radians"
          >
            {isDegrees ? 'DEG' : 'RAD'}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
              title="Close Calculator"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Display */}
      <div className={`${compact ? 'px-3.5 py-3' : 'p-4'} bg-slate-950 border-b border-slate-800 text-right font-mono`}>
        <div className="text-[11px] text-slate-400 h-4 truncate">{equation}</div>
        <div className={`${compact ? 'text-2xl' : 'text-3xl'} font-bold tracking-wider text-emerald-400 truncate mt-0.5`}>
          {display}
        </div>
      </div>

      {/* Keypad */}
      <div className={`${compact ? 'p-2.5 gap-1.5' : 'p-3 gap-1.5'} grid grid-cols-5 bg-slate-900`}>
        {/* Scientific Row 1 */}
        <button type="button" onClick={() => handleScientific('sin')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>sin</button>
        <button type="button" onClick={() => handleScientific('cos')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>cos</button>
        <button type="button" onClick={() => handleScientific('tan')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>tan</button>
        <button type="button" onClick={() => handleScientific('sqrt')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>√</button>
        <button type="button" onClick={() => handleScientific('square')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>x²</button>

        {/* Scientific Row 2 */}
        <button type="button" onClick={() => handleScientific('log')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>log</button>
        <button type="button" onClick={() => handleScientific('ln')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>ln</button>
        <button type="button" onClick={() => handleOperator('^')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>xʸ</button>
        <button type="button" onClick={() => handleParen('(')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>(</button>
        <button type="button" onClick={() => handleParen(')')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>)</button>

        {/* Scientific Row 3 */}
        <button type="button" onClick={() => handleConstant(Math.PI.toPrecision(8))} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>π</button>
        <button type="button" onClick={() => handleScientific('inv')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>1/x</button>
        <button type="button" onClick={() => handleScientific('percent')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${btnBase} font-mono transition-colors cursor-pointer`}>%</button>
        <button type="button" onClick={handleClear} className={`col-span-2 bg-red-900/40 hover:bg-red-900/60 text-red-300 ${btnBase} font-bold transition-colors cursor-pointer border border-red-800/50`}>AC</button>

        {/* Standard Row 4 */}
        <button type="button" onClick={() => handleNumber('7')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>7</button>
        <button type="button" onClick={() => handleNumber('8')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>8</button>
        <button type="button" onClick={() => handleNumber('9')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>9</button>
        <button type="button" onClick={handleBackspace} className={`bg-slate-800 hover:bg-slate-700 text-amber-400 ${numBtnBase} font-semibold transition-colors cursor-pointer flex items-center justify-center`} title="Backspace"><Delete className="w-4 h-4" /></button>
        <button type="button" onClick={() => handleOperator('÷')} className={`bg-blue-600 hover:bg-blue-500 text-white ${numBtnBase} font-bold transition-colors cursor-pointer`}>÷</button>

        {/* Standard Row 5 */}
        <button type="button" onClick={() => handleNumber('4')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>4</button>
        <button type="button" onClick={() => handleNumber('5')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>5</button>
        <button type="button" onClick={() => handleNumber('6')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>6</button>
        <button type="button" onClick={() => handleOperator('×')} className={`bg-blue-600 hover:bg-blue-500 text-white ${numBtnBase} font-bold transition-colors cursor-pointer`}>×</button>
        <button type="button" onClick={() => handleOperator('-')} className={`bg-blue-600 hover:bg-blue-500 text-white ${numBtnBase} font-bold transition-colors cursor-pointer`}>−</button>

        {/* Standard Row 6 */}
        <button type="button" onClick={() => handleNumber('1')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>1</button>
        <button type="button" onClick={() => handleNumber('2')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>2</button>
        <button type="button" onClick={() => handleNumber('3')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>3</button>
        <button type="button" onClick={() => handleOperator('+')} className={`bg-blue-600 hover:bg-blue-500 text-white ${numBtnBase} font-bold transition-colors cursor-pointer row-span-2`}>+</button>
        <button type="button" onClick={handleCalculate} className={`bg-emerald-600 hover:bg-emerald-500 text-white ${numBtnBase} font-bold transition-colors cursor-pointer row-span-2`}>=</button>

        {/* Standard Row 7 */}
        <button type="button" onClick={() => handleScientific('neg')} className={`bg-slate-800 hover:bg-slate-700 text-slate-200 ${numBtnBase} font-mono transition-colors cursor-pointer`}>±</button>
        <button type="button" onClick={() => handleNumber('0')} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>0</button>
        <button type="button" onClick={handleDecimal} className={`bg-slate-800 hover:bg-slate-700 text-white ${numBtnBase} font-mono font-semibold transition-colors cursor-pointer`}>.</button>
      </div>
    </div>
  );
};

interface CalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({ isOpen, onClose }) => {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const dragStateRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleMove = (e: PointerEvent) => {
      if (!dragStateRef.current) return;
      const dx = e.clientX - dragStateRef.current.startX;
      const dy = e.clientY - dragStateRef.current.startY;
      const maxX = Math.max(0, window.innerWidth - 320);
      const maxY = Math.max(0, window.innerHeight - 120);
      setPosition({
        x: Math.min(maxX, Math.max(8, dragStateRef.current.origX + dx)),
        y: Math.min(maxY, Math.max(8, dragStateRef.current.origY + dy)),
      });
    };
    const handleUp = () => {
      dragStateRef.current = null;
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
    };
  };

  return (
    <div
      id="floating-cbt-calculator"
      ref={panelRef}
      style={
        position
          ? { left: position.x, top: position.y }
          : undefined
      }
      className={`fixed z-50 w-[312px] max-w-[calc(100vw-1rem)] shadow-2xl rounded-2xl ${
        position ? '' : 'bottom-20 right-4'
      }`}
    >
      <div
        onPointerDown={startDrag}
        className="flex items-center justify-center gap-1 py-1 bg-slate-800 border border-b-0 border-slate-700/80 rounded-t-2xl cursor-move text-slate-400 hover:text-slate-200 transition-colors"
        title="Drag to move calculator"
      >
        <GripHorizontal className="w-4 h-4" />
        <span className="text-[10px] font-medium uppercase tracking-wider">Drag</span>
      </div>
      <div className="-mt-px [&>div]:rounded-t-none">
        <ScientificCalculator
          onClose={onClose}
          title="UTME CBT Calculator"
          compact
          enableKeyboard
        />
      </div>
    </div>
  );
};
