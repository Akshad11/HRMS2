'use client';

import React, { useState } from 'react';
import { Mail, Copy, Check } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';

interface CopyableEmailProps {
  email?: string | null;
  showIcon?: boolean;
  className?: string;
  textClassName?: string;
  iconClassName?: string;
  buttonClassName?: string;
  showToast?: boolean;
  size?: 'xs' | 'sm' | 'md';
}

export function CopyableEmail({
  email,
  showIcon = true,
  className = '',
  textClassName = '',
  iconClassName = '',
  buttonClassName = '',
  showToast = true,
  size = 'xs',
}: CopyableEmailProps) {
  const [copied, setCopied] = useState(false);
  const addToast = useNotificationStore((state) => state.addToast);

  if (!email) {
    return <span className="text-muted-foreground italic text-xs">No email</span>;
  }

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(email);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = email;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }

      setCopied(true);
      if (showToast) {
        addToast({
          type: 'success',
          title: 'Email Copied',
          message: `${email} copied to clipboard`,
          duration: 2500,
        });
      }

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy email:', err);
      try {
        const textarea = document.createElement('textarea');
        textarea.value = email;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore fallback failure
      }
    }
  };

  const sizeClasses = {
    xs: {
      text: 'text-xs',
      icon: 'h-3.5 w-3.5',
      btn: 'h-5 w-5',
      btnIcon: 'h-3 w-3',
    },
    sm: {
      text: 'text-sm',
      icon: 'h-4 w-4',
      btn: 'h-6 w-6',
      btnIcon: 'h-3.5 w-3.5',
    },
    md: {
      text: 'text-base',
      icon: 'h-4.5 w-4.5',
      btn: 'h-7 w-7',
      btnIcon: 'h-4 w-4',
    },
  }[size];

  return (
    <div
      className={`inline-flex items-center gap-1.5 max-w-full group/copyable select-text ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {showIcon && (
        <Mail
          className={`shrink-0 text-muted-foreground ${sizeClasses.icon} ${iconClassName}`}
          aria-hidden="true"
        />
      )}
      <span
        className={`font-mono select-text cursor-text truncate text-muted-foreground hover:text-foreground transition-colors selection:bg-indigo-500 selection:text-white ${sizeClasses.text} ${textClassName}`}
        title="Click copy button or highlight to copy"
        onDoubleClick={handleCopy}
      >
        {email}
      </span>
      <button
        type="button"
        onClick={handleCopy}
        title={copied ? 'Copied!' : 'Copy email to clipboard'}
        aria-label={`Copy ${email} to clipboard`}
        className={`inline-flex items-center justify-center rounded p-0.5 transition-all shrink-0 ${
          copied
            ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
            : 'text-muted-foreground hover:text-foreground hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-transparent'
        } ${sizeClasses.btn} ${buttonClassName}`}
      >
        {copied ? (
          <Check className={`${sizeClasses.btnIcon} text-emerald-500 animate-in zoom-in-50 duration-200`} />
        ) : (
          <Copy className={`${sizeClasses.btnIcon} opacity-70 group-hover/copyable:opacity-100 transition-opacity`} />
        )}
      </button>
    </div>
  );
}
