import React, { useState } from 'react';
import { X, Delete } from 'lucide-react';

interface CalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({ isOpen, onClose }) => {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const [newNumber, setNewNumber] = useState(true);

  if (!isOpen) return null;

  const handleNumber = (num: string) => {
    if (newNumber) {
      setDisplay(num);
      setNewNumber(false);
    } else {
      setDisplay(display === '0' ? num : display + num);
    }
  };

  const handleDecimal = () => {
    if (newNumber) {
      setDisplay('0.');
      setNewNumber(false);
    } else if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handleOperator = (op: string) => {
    setEquation(display + ' ' + op + ' ');
    setNewNumber(true);
  };

  const handleClear = () => {
    setDisplay('0');
    setEquation('');
    setNewNumber(true);
  };

  const handleBackspace = () => {
    if (display.length > 1) {
      setDisplay(display.slice(0, -1));
    } else {
      setDisplay('0');
      setNewNumber(true);
    }
  };

  const handleCalculate = () => {
    try {
      const fullExpr = equation + display;
      // Replace safe math symbols
      const sanitized = fullExpr
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/sin/g, 'Math.sin')
        .replace(/cos/g, 'Math.cos')
        .replace(/tan/g, 'Math.tan')
        .replace(/sqrt/g, 'Math.sqrt')
        .replace(/log/g, 'Math.log10')
        .replace(/ln/g, 'Math.log')
        .replace(/π/g, 'Math.PI')
        .replace(/e/g, 'Math.E');

      // Simple evaluation (or Function for basic arithmetic safely)
      // eslint-disable-next-line no-new-func
      const result = Function(`'use strict'; return (${sanitized})`)();
      const formatted = Number(Number(result).toFixed(8)).toString();
      setDisplay(formatted);
      setEquation('');
      setNewNumber(true);
    } catch {
      setDisplay('Error');
      setNewNumber(true);
    }
  };

  const handleScientific = (func: string) => {
    try {
      const val = parseFloat(display);
      let res = 0;
      switch (func) {
        case 'sin':
          res = Math.sin((val * Math.PI) / 180);
          break;
        case 'cos':
          res = Math.cos((val * Math.PI) / 180);
          break;
        case 'tan':
          res = Math.tan((val * Math.PI) / 180);
          break;
        case 'sqrt':
          res = Math.sqrt(val);
          break;
        case 'square':
          res = val * val;
          break;
        case 'log':
          res = Math.log10(val);
          break;
        case 'ln':
          res = Math.log(val);
          break;
        case 'neg':
          res = -val;
          break;
        default:
          res = val;
      }
      setDisplay(Number(Number(res).toFixed(8)).toString());
      setNewNumber(true);
    } catch {
      setDisplay('Error');
      setNewNumber(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="bg-slate-900 text-white rounded-2xl shadow-2xl border border-slate-700 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Calculator Header */}
        <div className="bg-slate-800 px-4 py-3 flex justify-between items-center border-b border-slate-700">
          <span className="font-mono text-xs font-bold text-blue-400 uppercase tracking-widest flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            UTME CBT Scientific Calculator
          </span>
          <button 
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Display */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 text-right font-mono">
          <div className="text-xs text-slate-400 h-5 truncate">{equation}</div>
          <div className="text-3xl font-bold tracking-wider text-emerald-400 truncate mt-1">{display}</div>
        </div>

        {/* Keypad */}
        <div className="p-3 grid grid-cols-5 gap-1.5 bg-slate-900">
          {/* Scientific Row 1 */}
          <button onClick={() => handleScientific('sin')} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded font-mono transition-colors cursor-pointer">sin</button>
          <button onClick={() => handleScientific('cos')} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded font-mono transition-colors cursor-pointer">cos</button>
          <button onClick={() => handleScientific('tan')} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded font-mono transition-colors cursor-pointer">tan</button>
          <button onClick={() => handleScientific('sqrt')} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded font-mono transition-colors cursor-pointer">√</button>
          <button onClick={() => handleScientific('square')} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded font-mono transition-colors cursor-pointer">x²</button>

          {/* Scientific Row 2 */}
          <button onClick={() => handleScientific('log')} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded font-mono transition-colors cursor-pointer">log</button>
          <button onClick={() => handleScientific('ln')} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded font-mono transition-colors cursor-pointer">ln</button>
          <button onClick={() => handleNumber(Math.PI.toString().slice(0, 6))} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-2.5 rounded font-mono transition-colors cursor-pointer">π</button>
          <button onClick={handleClear} className="col-span-2 bg-red-900/40 hover:bg-red-900/60 text-red-300 text-xs py-2.5 rounded font-bold transition-colors cursor-pointer border border-red-800/50">AC</button>

          {/* Standard Row 3 */}
          <button onClick={() => handleNumber('7')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">7</button>
          <button onClick={() => handleNumber('8')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">8</button>
          <button onClick={() => handleNumber('9')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">9</button>
          <button onClick={handleBackspace} className="bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs py-3 rounded font-semibold transition-colors cursor-pointer flex items-center justify-center"><Delete className="w-4 h-4" /></button>
          <button onClick={() => handleOperator('÷')} className="bg-blue-600 hover:bg-blue-500 text-white text-sm py-3 rounded font-bold transition-colors cursor-pointer">÷</button>

          {/* Standard Row 4 */}
          <button onClick={() => handleNumber('4')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">4</button>
          <button onClick={() => handleNumber('5')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">5</button>
          <button onClick={() => handleNumber('6')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">6</button>
          <button onClick={() => handleOperator('×')} className="bg-blue-600 hover:bg-blue-500 text-white text-sm py-3 rounded font-bold transition-colors cursor-pointer">×</button>
          <button onClick={() => handleOperator('-')} className="bg-blue-600 hover:bg-blue-500 text-white text-sm py-3 rounded font-bold transition-colors cursor-pointer">-</button>

          {/* Standard Row 5 */}
          <button onClick={() => handleNumber('1')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">1</button>
          <button onClick={() => handleNumber('2')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">2</button>
          <button onClick={() => handleNumber('3')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">3</button>
          <button onClick={() => handleOperator('+')} className="bg-blue-600 hover:bg-blue-500 text-white text-sm py-3 rounded font-bold transition-colors cursor-pointer row-span-2">+</button>
          <button onClick={handleCalculate} className="bg-emerald-600 hover:bg-emerald-500 text-white text-sm py-3 rounded font-bold transition-colors cursor-pointer row-span-2">=</button>

          {/* Standard Row 6 */}
          <button onClick={() => handleScientific('neg')} className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs py-3 rounded font-mono transition-colors cursor-pointer">±</button>
          <button onClick={() => handleNumber('0')} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">0</button>
          <button onClick={handleDecimal} className="bg-slate-800 hover:bg-slate-700 text-white text-sm py-3 rounded font-mono font-semibold transition-colors cursor-pointer">.</button>
        </div>

      </div>
    </div>
  );
};
