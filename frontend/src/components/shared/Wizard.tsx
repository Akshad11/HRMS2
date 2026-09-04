'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';

interface Step {
  title: string;
  content: React.ReactNode;
  isValid?: boolean;
}

interface WizardProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  steps: Step[];
  onComplete: () => void;
  completeText?: string;
}

export function Wizard({
  isOpen,
  onClose,
  title,
  steps,
  onComplete,
  completeText = 'Create Workspace',
}: WizardProps) {
  const [currentStep, setCurrentStep] = useState(0);

  React.useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const activeStep = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;
  const isFirstStep = currentStep === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-2xl bg-card border border-border shadow-2xl rounded-xl overflow-hidden z-10 flex flex-col h-[600px] animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="p-6 border-b border-border bg-slate-50 dark:bg-slate-900/40">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-foreground">{title}</h3>
            <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">
              Step {currentStep + 1} of {steps.length}
            </span>
          </div>

          {/* Progress Indicators */}
          <div className="flex items-center gap-2">
            {steps.map((step, idx) => (
              <React.Fragment key={idx}>
                <div className="flex items-center gap-2">
                  <div
                    className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                      idx === currentStep
                        ? 'bg-primary text-primary-foreground'
                        : idx < currentStep
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-muted-foreground border border-border'
                    }`}
                  >
                    {idx < currentStep ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                  </div>
                  <span
                    className={`text-xs font-medium hidden sm:inline ${
                      idx === currentStep ? 'text-foreground font-bold' : 'text-muted-foreground'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 min-w-[20px] transition-colors ${
                      idx < currentStep ? 'bg-emerald-500' : 'bg-border'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeStep.content}
        </div>

        {/* Action Controls */}
        <div className="p-6 border-t border-border bg-slate-50 dark:bg-slate-900/40 flex items-center justify-between shrink-0">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleBack}
              disabled={isFirstStep}
              className="flex items-center gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </Button>

            {isLastStep ? (
              <Button
                size="sm"
                onClick={onComplete}
                disabled={activeStep.isValid === false}
                className="flex items-center gap-1.5"
              >
                <Check className="h-4 w-4" />
                {completeText}
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={handleNext}
                disabled={activeStep.isValid === false}
                className="flex items-center gap-1"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
