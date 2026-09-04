'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, TenantBranding, PayrollConfig, SmtpConfig } from '@/services/CompanyApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  Building,
  Palette,
  Save,
  DollarSign,
  ShieldCheck,
  Coins,
  IdCard,
  Sparkles,
  Layers,
  CheckCircle2,
  RefreshCw,
  Hash,
  Info,
  Calendar,
  Building2,
  ListOrdered,
  Copy,
  Check,
  Mail,
  Send,
  Server,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';

const PRESET_CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'USD ($) - US Dollar' },
  { code: 'EUR', symbol: '€', name: 'EUR (€) - Euro' },
  { code: 'GBP', symbol: '£', name: 'GBP (£) - British Pound' },
  { code: 'INR', symbol: '₹', name: 'INR (₹) - Indian Rupee' },
  { code: 'CAD', symbol: 'CA$', name: 'CAD (CA$) - Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'AUD (A$) - Australian Dollar' },
  { code: 'JPY', symbol: '¥', name: 'JPY (¥) - Japanese Yen' },
  { code: 'AED', symbol: 'AED', name: 'AED (AED) - UAE Dirham' },
  { code: 'SAR', symbol: 'SAR', name: 'SAR (SAR) - Saudi Riyal' },
  { code: 'SGD', symbol: 'S$', name: 'SGD (S$) - Singapore Dollar' },
];

const PRESET_FORMATS = [
  {
    id: 'yy-dept-nnnn',
    name: 'Year + Dept + 4 Digits (YYDDNNNN)',
    pattern: '{YY}{DEPT}{NNNN}',
    example: '26ENG0001',
    description: 'Current year 2 digits, department code, and 4-digit sequential counter.',
    recommended: true,
  },
  {
    id: 'yy-hyphen-dept-nnnn',
    name: 'Year - Dept - 4 Digits',
    pattern: '{YY}-{DEPT}-{NNNN}',
    example: '26-ENG-0001',
    description: 'Clean hyphenated format with 2-digit year and department prefix.',
  },
  {
    id: 'yyyy-slash-dept-nnnn',
    name: 'Full Year / Dept / 4 Digits',
    pattern: '{YYYY}/{DEPT}/{NNNN}',
    example: '2026/ENG/0001',
    description: 'Formal corporate structure featuring full 4-digit year and slashes.',
  },
  {
    id: 'emp-yy-nnnn',
    name: 'Standard Prefix (EMP-YY-NNNN)',
    pattern: 'EMP-{YY}-{NNNN}',
    example: 'EMP-26-0001',
    description: 'Fixed EMP prefix followed by year and sequential number.',
  },
  {
    id: 'dept-yy-nnnn',
    name: 'Dept Prefix + Year + Counter',
    pattern: '{DEPT}-{YY}{NNNN}',
    example: 'ENG-260001',
    description: 'Department identifier first, followed by year and sequence.',
  },
];

const AVAILABLE_TOKENS = [
  { token: '{YY}', label: 'Year (2 Digits)', desc: 'Last 2 digits of current year (e.g. 26)' },
  { token: '{YYYY}', label: 'Year (4 Digits)', desc: 'Full 4-digit year (e.g. 2026)' },
  { token: '{DEPT}', label: 'Department Code', desc: 'Code of assigned department (e.g. ENG, HR)' },
  { token: '{DESIG}', label: 'Designation Code', desc: 'Code of assigned designation (e.g. SDE)' },
  { token: '{NNNN}', label: '4-Digit Sequence', desc: 'Auto-increment counter (0001, 0002...)' },
  { token: '{NNN}', label: '3-Digit Sequence', desc: 'Auto-increment counter (001, 002...)' },
  { token: '{NNNNN}', label: '5-Digit Sequence', desc: 'Auto-increment counter (00001, 00002...)' },
];

const SAMPLE_DEPARTMENTS = [
  { name: 'Engineering', code: 'ENG', color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800' },
  { name: 'Human Resources', code: 'HR', color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' },
  { name: 'Finance & Accounting', code: 'FIN', color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800' },
  { name: 'Sales & Marketing', code: 'SAL', color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800' },
  { name: 'Operations', code: 'OPS', color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800' },
];

export default function CompanySettingsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [activeTab, setActiveTab] = useState<'id-builder' | 'general' | 'payroll' | 'smtp'>('id-builder');
  const [isSaving, setIsSaving] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const [branding, setBranding] = useState<TenantBranding>({
    companyName: 'Acme Corporation',
    primaryColor: '#4f46e5',
    secondaryColor: '#06b6d4',
    workDays: 'Mon,Tue,Wed,Thu,Fri',
    currencySymbol: '$',
    currencyCode: 'USD',
    employeeIdFormat: '{YY}{DEPT}{NNNN}',
    employeeIdCounter: 1,
  });

  const [payrollConfig, setPayrollConfig] = useState<PayrollConfig>({
    basicPercentage: 50,
    hraPercentage: 30,
    pfEnabled: true,
    esiEnabled: true,
    taxSlabType: 'New Regime',
  });

  const [smtpConfig, setSmtpConfig] = useState<SmtpConfig>({
    host: 'smtp.gmail.com',
    port: 587,
    username: '',
    password: '',
    encryption: 'TLS',
    fromEmail: 'no-reply@company.com',
    fromName: 'Acme HR System',
    isVerified: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [testEmailRecipient, setTestEmailRecipient] = useState('');
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);

  useEffect(() => {
    CompanyApiService.getTenantBranding().then((data) => {
      if (data) {
        setBranding((prev) => ({
          ...prev,
          ...data,
          employeeIdFormat: data.employeeIdFormat || '{YY}{DEPT}{NNNN}',
          employeeIdCounter: data.employeeIdCounter || 1,
        }));
      }
    }).catch(console.error);

    CompanyApiService.getPayrollConfig().then(setPayrollConfig).catch(console.error);
    CompanyApiService.getSmtpConfig().then((data) => {
      if (data) setSmtpConfig(data);
    }).catch(console.error);
  }, []);

  const handleCurrencySelect = (code: string) => {
    const selected = PRESET_CURRENCIES.find((c) => c.code === code);
    if (selected) {
      setBranding((prev) => ({
        ...prev,
        currencyCode: selected.code,
        currencySymbol: selected.symbol,
      }));
    }
  };

  const handleInsertToken = (token: string) => {
    setBranding((prev) => ({
      ...prev,
      employeeIdFormat: (prev.employeeIdFormat || '') + token,
    }));
  };

  const renderFormattedPreview = (pattern: string, deptCode: string, counterVal: number) => {
    if (!pattern) return 'EMP-0001';
    const now = new Date();
    const yy = now.getFullYear().toString().slice(-2);
    const yyyy = now.getFullYear().toString();

    let res = pattern;
    res = res.replace(/\{YY\}/g, yy);
    res = res.replace(/\{YYYY\}/g, yyyy);
    res = res.replace(/\{DEPT\}/g, deptCode.toUpperCase());
    res = res.replace(/\{DESIG\}/g, 'SDE');

    res = res.replace(/\{N+\}/g, (match) => {
      const numDigits = match.length - 2;
      return String(counterVal).padStart(numDigits, '0');
    });

    return res;
  };

  const handleCopySample = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleTestSmtp = async () => {
    if (!testEmailRecipient) {
      addToast({
        type: 'error',
        title: 'Recipient Email Required',
        message: 'Please enter a target recipient email address to send the SMTP test email.',
      });
      return;
    }
    setIsTestingSmtp(true);
    try {
      const res = await CompanyApiService.testSmtpConnection({
        testEmail: testEmailRecipient,
        host: smtpConfig.host,
        port: Number(smtpConfig.port),
        username: smtpConfig.username,
        password: smtpConfig.password,
        encryption: smtpConfig.encryption,
        fromEmail: smtpConfig.fromEmail,
        fromName: smtpConfig.fromName,
      });
      setSmtpConfig((prev) => ({ ...prev, isVerified: true }));
      addToast({
        type: 'success',
        title: 'SMTP Connection Verified!',
        message: res.message || `Test email successfully sent to ${testEmailRecipient}`,
      });
    } catch (err: any) {
      setSmtpConfig((prev) => ({ ...prev, isVerified: false }));
      addToast({
        type: 'error',
        title: 'SMTP Connection Failed',
        message: err.response?.data?.message || err.message || 'Could not establish connection with SMTP server.',
      });
    } finally {
      setIsTestingSmtp(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await Promise.all([
        CompanyApiService.updateTenantBranding(branding),
        CompanyApiService.updatePayrollConfig(payrollConfig),
        CompanyApiService.updateSmtpConfig(smtpConfig),
      ]);
      addToast({
        type: 'success',
        title: 'Settings Saved Successfully',
        message: 'Employee ID pattern, corporate branding, SMTP mail server credentials, and payroll configs updated.',
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Action Failed',
        message: err.response?.data?.message || err.message || 'Failed to save company settings.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Admin Settings & Portal Configuration"
        description="Configure corporate Employee ID generation rules, company identity, portal theme, and payroll parameters."
      />

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-border pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('id-builder')}
          className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'id-builder'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          }`}
        >
          <IdCard className="h-4 w-4" />
          <span>Employee ID Builder</span>
          <Badge className="bg-indigo-500/20 text-indigo-200 border-none text-[10px] px-1.5 py-0 font-mono">
            Pattern Engine
          </Badge>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'general'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          }`}
        >
          <Building className="h-4 w-4" />
          <span>Company Identity & Theme</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payroll')}
          className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'payroll'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          }`}
        >
          <DollarSign className="h-4 w-4" />
          <span>Payroll & Tax Policies</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('smtp')}
          className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'smtp'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          }`}
        >
          <Mail className="h-4 w-4" />
          <span>SMTP Credentials</span>
          {smtpConfig.isVerified ? (
            <Badge className="bg-emerald-500/20 text-emerald-300 border-none text-[10px] px-1.5 py-0">
              Verified
            </Badge>
          ) : (
            <Badge className="bg-amber-500/20 text-amber-300 border-none text-[10px] px-1.5 py-0">
              Untested
            </Badge>
          )}
        </button>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* TAB 1: EMPLOYEE ID BUILDER */}
        {activeTab === 'id-builder' && (
          <div className="space-y-6">
            {/* Top Overview Banner */}
            <div className="bg-gradient-to-r from-indigo-900/90 via-indigo-950 to-slate-950 border border-indigo-800/60 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 transform translate-x-8 -translate-y-8 opacity-10 pointer-events-none">
                <IdCard className="h-64 w-64" />
              </div>
              <div className="relative z-10 space-y-3 max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Custom Corporate Code Generator
                </div>
                <h2 className="text-xl font-black tracking-tight text-white">
                  Employee ID Builder & Format Configurator
                </h2>
                <p className="text-xs text-indigo-200/90 leading-relaxed">
                  Design standardized Employee Code formats for your organization using dynamic tokens (Year, Department Code, Designation, and Auto-Increment Sequences). Format rules apply automatically whenever new employees are onboarded.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Pattern Presets & Builder Input (2 Cols) */}
              <div className="lg:col-span-2 space-y-6">
                {/* 1. Quick Presets */}
                <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <Layers className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                      <h3 className="text-sm font-bold text-foreground">Standard Format Presets</h3>
                    </div>
                    <span className="text-[11px] text-muted-foreground">Click any template to load pattern</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PRESET_FORMATS.map((preset) => {
                      const isSelected = branding.employeeIdFormat === preset.pattern;
                      return (
                        <div
                          key={preset.id}
                          onClick={() => setBranding({ ...branding, employeeIdFormat: preset.pattern })}
                          className={`p-4 rounded-xl border cursor-pointer transition-all relative space-y-2 ${
                            isSelected
                              ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 shadow-xs ring-2 ring-indigo-500/20'
                              : 'bg-card hover:bg-accent/50 border-border'
                          }`}
                        >
                          {preset.recommended && (
                            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                              User Example Format
                            </span>
                          )}
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-foreground">{preset.name}</span>
                          </div>
                          <div className="font-mono text-xs font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-100/50 dark:bg-indigo-900/40 px-2.5 py-1 rounded-md inline-block">
                            {preset.pattern}
                          </div>
                          <p className="text-[11px] text-muted-foreground">{preset.description}</p>
                          <div className="text-[10px] font-mono text-muted-foreground flex items-center gap-1.5 pt-1">
                            <span>Sample Output:</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">{preset.example}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Custom Pattern Builder & Interactive Token Chips */}
                <div className="bg-card border border-border rounded-2xl p-6 space-y-5 shadow-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <Hash className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                      <h3 className="text-sm font-bold text-foreground">Custom Pattern Editor</h3>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setBranding({ ...branding, employeeIdFormat: '{YY}{DEPT}{NNNN}' })}
                      className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Reset to Default
                    </Button>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                      Employee ID Format Expression *
                    </label>
                    <div className="relative">
                      <Input
                        value={branding.employeeIdFormat || ''}
                        onChange={(e) => setBranding({ ...branding, employeeIdFormat: e.target.value })}
                        placeholder="e.g. {YY}{DEPT}{NNNN}"
                        className="h-11 font-mono text-sm font-bold text-foreground pr-24 bg-card border-indigo-300 dark:border-indigo-800 focus:ring-2 focus:ring-indigo-500"
                        required
                      />
                      <div className="absolute right-2 top-2 px-2.5 py-1 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[11px] font-mono font-bold rounded-md">
                        ACTIVE FORMAT
                      </div>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      Combine static text with dynamic token placeholders below. Slashes, hyphens, and custom prefixes are supported.
                    </p>
                  </div>

                  {/* Token Insert Bar */}
                  <div className="space-y-2.5 pt-2">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                      Click tokens to append to formula:
                    </span>

                    <div className="flex flex-wrap gap-2">
                      {AVAILABLE_TOKENS.map((item) => (
                        <button
                          key={item.token}
                          type="button"
                          onClick={() => handleInsertToken(item.token)}
                          className="group relative px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-600 hover:text-white transition-all text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5"
                          title={item.desc}
                        >
                          <span>{item.token}</span>
                          <span className="text-[10px] text-indigo-500 dark:text-indigo-400 group-hover:text-indigo-100 font-sans font-normal">
                            ({item.label.split(' ')[0]})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sequential Counter Settings */}
                  <div className="pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                        <ListOrdered className="h-3.5 w-3.5 text-indigo-500" />
                        Next Auto-Increment Sequence Number
                      </label>
                      <Input
                        type="number"
                        min="1"
                        value={branding.employeeIdCounter || 1}
                        onChange={(e) =>
                          setBranding({
                            ...branding,
                            employeeIdCounter: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className="h-10 text-xs font-mono font-bold"
                      />
                      <p className="text-[10px] text-muted-foreground">
                        The starting counter value for the sequence token (e.g. 1 will yield 0001).
                      </p>
                    </div>

                    <div className="p-3.5 bg-amber-500/10 border border-amber-200 dark:border-amber-900/60 rounded-xl text-amber-800 dark:text-amber-300 text-xs space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <Info className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                        Sequence Rule
                      </div>
                      <p className="text-[11px] leading-relaxed">
                        Each time a new employee is onboarded, the system evaluates uniqueness and automatically increments this counter in the background.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Output & Department Preview Panel */}
              <div className="space-y-6">
                <div className="bg-card border border-border rounded-2xl p-6 space-y-5 shadow-xs sticky top-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-border">
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    <div>
                      <h3 className="text-sm font-bold text-foreground">Live Department Previews</h3>
                      <p className="text-[11px] text-muted-foreground">Real-time simulation of generated IDs</p>
                    </div>
                  </div>

                  {/* Rendered Examples List */}
                  <div className="space-y-3">
                    {SAMPLE_DEPARTMENTS.map((dept, index) => {
                      const counterVal = (branding.employeeIdCounter || 1) + index;
                      const formattedId = renderFormattedPreview(
                        branding.employeeIdFormat || '{YY}{DEPT}{NNNN}',
                        dept.code,
                        counterVal
                      );

                      return (
                        <div
                          key={dept.code}
                          className="p-3.5 rounded-xl bg-accent/40 border border-border/70 flex items-center justify-between gap-3 group hover:border-indigo-500/40 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${dept.color}`}>
                                {dept.code}
                              </span>
                              <span className="text-xs font-semibold text-foreground truncate">{dept.name}</span>
                            </div>
                            <div className="font-mono text-sm font-black text-indigo-600 dark:text-indigo-400 mt-1">
                              {formattedId}
                            </div>
                          </div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCopySample(formattedId, index)}
                            className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 opacity-80 group-hover:opacity-100"
                            title="Copy sample ID"
                          >
                            {copiedIndex === index ? (
                              <Check className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Explanation Card */}
                  <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/80 space-y-2 text-xs">
                    <span className="font-bold text-indigo-900 dark:text-indigo-200 block flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                      Dynamic Variable Replacement
                    </span>
                    <ul className="space-y-1 text-[11px] text-indigo-700 dark:text-indigo-300 list-disc list-inside">
                      <li><code className="font-bold">{'{YY}'}</code> resolves to <strong>{new Date().getFullYear().toString().slice(-2)}</strong></li>
                      <li><code className="font-bold">{'{DEPT}'}</code> substitutes assigned Department Code</li>
                      <li><code className="font-bold">{'{NNNN}'}</code> formats counter padded to 4 digits</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: GENERAL & BRANDING */}
        {activeTab === 'general' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tenant Company Profile & Currency */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 pb-2 border-b border-border">
                <Building className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-foreground">Company Identity & Currency</h3>
              </div>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Company Legal Name *</label>
                  <Input
                    value={branding.companyName}
                    onChange={(e) => setBranding({ ...branding, companyName: e.target.value })}
                    required
                    placeholder="e.g. Acme Corporation"
                    className="h-9 text-xs"
                  />
                </div>

                {/* Currency Configuration */}
                <div className="p-3.5 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-800 space-y-3">
                  <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-bold">
                    <Coins className="h-4 w-4 text-indigo-500 shrink-0" />
                    <span>Organization Currency Setting</span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground uppercase tracking-wider">Standard Currency</label>
                    <select
                      value={branding.currencyCode || 'USD'}
                      onChange={(e) => handleCurrencySelect(e.target.value)}
                      className="w-full h-9 rounded-lg border border-border bg-card px-3 text-xs text-foreground font-medium"
                    >
                      {PRESET_CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="font-bold text-muted-foreground uppercase tracking-wider">Symbol</label>
                      <Input
                        value={branding.currencySymbol || '$'}
                        onChange={(e) => setBranding({ ...branding, currencySymbol: e.target.value })}
                        required
                        placeholder="$"
                        className="h-8 text-xs font-mono font-bold text-center"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-muted-foreground uppercase tracking-wider">Code</label>
                      <Input
                        value={branding.currencyCode || 'USD'}
                        onChange={(e) => setBranding({ ...branding, currencyCode: e.target.value })}
                        required
                        placeholder="USD"
                        className="h-8 text-xs font-mono font-bold text-center"
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Applied to all employee salaries, payroll calculations, and financial reports.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Standard Working Days</label>
                  <Input
                    value={branding.workDays}
                    onChange={(e) => setBranding({ ...branding, workDays: e.target.value })}
                    placeholder="Mon,Tue,Wed,Thu,Fri"
                    className="h-9 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">Comma-separated working days list</p>
                </div>
              </div>
            </div>

            {/* Tenant Branding & Colors */}
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 pb-2 border-b border-border">
                <Palette className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-foreground">Custom Portal Theme</h3>
              </div>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Primary Accent Color</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={branding.primaryColor || '#4f46e5'}
                      onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                      className="h-9 w-12 rounded-lg border border-border cursor-pointer shrink-0"
                    />
                    <Input
                      value={branding.primaryColor || '#4f46e5'}
                      onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Secondary Accent Color</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={branding.secondaryColor || '#06b6d4'}
                      onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                      className="h-9 w-12 rounded-lg border border-border cursor-pointer shrink-0"
                    />
                    <Input
                      value={branding.secondaryColor || '#06b6d4'}
                      onChange={(e) => setBranding({ ...branding, secondaryColor: e.target.value })}
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/20 text-[11px] text-indigo-700 dark:text-indigo-300">
                  Custom theme colors are isolated to your tenant domain and employees.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PAYROLL CONFIG */}
        {activeTab === 'payroll' && (
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs max-w-2xl">
            <div className="flex items-center gap-2 pb-2 border-b border-border">
              <DollarSign className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-foreground">Company Payroll & Tax Policies</h3>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Basic Pay %</label>
                  <Input
                    type="number"
                    value={payrollConfig.basicPercentage}
                    onChange={(e) => setPayrollConfig({ ...payrollConfig, basicPercentage: parseFloat(e.target.value) || 0 })}
                    className="h-9 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">HRA Allowance %</label>
                  <Input
                    type="number"
                    value={payrollConfig.hraPercentage}
                    onChange={(e) => setPayrollConfig({ ...payrollConfig, hraPercentage: parseFloat(e.target.value) || 0 })}
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wider">Tax Regime Slab</label>
                <select
                  value={payrollConfig.taxSlabType}
                  onChange={(e) => setPayrollConfig({ ...payrollConfig, taxSlabType: e.target.value })}
                  className="w-full h-9 rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="New Regime">New Tax Regime 2026</option>
                  <option value="Old Regime">Old Tax Regime (With Exemptions)</option>
                </select>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-muted-foreground">Provident Fund (PF) Deductions</span>
                <input
                  type="checkbox"
                  checked={payrollConfig.pfEnabled}
                  onChange={(e) => setPayrollConfig({ ...payrollConfig, pfEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-border text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="font-bold text-muted-foreground">ESI Health Insurance Benefit</span>
                <input
                  type="checkbox"
                  checked={payrollConfig.esiEnabled}
                  onChange={(e) => setPayrollConfig({ ...payrollConfig, esiEnabled: e.target.checked })}
                  className="h-4 w-4 rounded border-border text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SMTP CREDENTIALS & MAIL SERVER */}
        {activeTab === 'smtp' && (
          <div className="space-y-6 max-w-4xl">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-6 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                    <Server className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                      <span>Corporate SMTP Server Credentials</span>
                      {smtpConfig.isVerified ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="h-3 w-3" /> Verified Connection
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                          <AlertCircle className="h-3 w-3" /> Untested / Unverified
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Configure your company mail server (Google Workspace, Office 365, Amazon SES, SendGrid, or Custom SMTP) to deliver automated email notifications and HR updates.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* Host */}
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                    SMTP Host / Server Domain *
                  </label>
                  <Input
                    value={smtpConfig.host || ''}
                    onChange={(e) => setSmtpConfig({ ...smtpConfig, host: e.target.value })}
                    placeholder="e.g. smtp.gmail.com or mail.company.com"
                    required
                    className="h-10 text-xs font-mono"
                  />
                </div>

                {/* Port */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                      Port Number *
                    </label>
                    <button
                      type="button"
                      onClick={() => setSmtpConfig({ ...smtpConfig, port: 465, encryption: 'SSL' })}
                      className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
                    >
                      Use SSL (Port 465)
                    </button>
                  </div>
                  <Input
                    type="number"
                    value={smtpConfig.port || 587}
                    onChange={(e) => {
                      const p = Number(e.target.value) || 587;
                      let enc = smtpConfig.encryption;
                      if (p === 465) enc = 'SSL';
                      else if (p === 587) enc = 'TLS';
                      else if (p === 25) enc = 'NONE';
                      setSmtpConfig({ ...smtpConfig, port: p, encryption: enc });
                    }}
                    placeholder="587 or 465"
                    required
                    className="h-10 text-xs font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Common ports: <strong>587</strong> (TLS) or <strong>465</strong> (SSL). Use <strong>465</strong> if 587 times out.
                  </p>
                </div>

                {/* Encryption */}
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                    Security Encryption Protocol
                  </label>
                  <select
                    value={smtpConfig.encryption || 'TLS'}
                    onChange={(e) => {
                      const enc = e.target.value as 'TLS' | 'SSL' | 'NONE';
                      let p = smtpConfig.port;
                      if (enc === 'SSL' && (p === 587 || p === 25)) p = 465;
                      else if (enc === 'TLS' && (p === 465 || p === 25)) p = 587;
                      else if (enc === 'NONE' && (p === 465 || p === 587)) p = 25;
                      setSmtpConfig({ ...smtpConfig, encryption: enc, port: p });
                    }}
                    className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-medium focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="TLS">TLS / STARTTLS (Port 587)</option>
                    <option value="SSL">SSL Direct (Port 465 - Recommended if 587 blocked)</option>
                    <option value="NONE">None / Plain Text (Internal Relay - Port 25)</option>
                  </select>
                  <p className="text-[10px] text-muted-foreground">
                    Switching encryption will automatically update the recommended port.
                  </p>
                </div>

                {/* Username */}
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                    SMTP Account Username / Email
                  </label>
                  <Input
                    value={smtpConfig.username || ''}
                    onChange={(e) => setSmtpConfig({ ...smtpConfig, username: e.target.value })}
                    placeholder="e.g. notifications@company.com"
                    className="h-10 text-xs font-mono"
                  />
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                    SMTP Account Password / App Secret Token
                  </label>
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={smtpConfig.password || ''}
                      onChange={(e) => setSmtpConfig({ ...smtpConfig, password: e.target.value })}
                      placeholder="••••••••••••••••"
                      className="h-10 text-xs font-mono pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* From Sender Email */}
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                    Sender From Email Address *
                  </label>
                  <Input
                    type="email"
                    value={smtpConfig.fromEmail || ''}
                    onChange={(e) => setSmtpConfig({ ...smtpConfig, fromEmail: e.target.value })}
                    placeholder="e.g. no-reply@company.com"
                    required
                    className="h-10 text-xs font-mono"
                  />
                </div>

                {/* From Sender Name */}
                <div className="space-y-1.5 md:col-span-2">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                    Sender Display Name *
                  </label>
                  <Input
                    value={smtpConfig.fromName || ''}
                    onChange={(e) => setSmtpConfig({ ...smtpConfig, fromName: e.target.value })}
                    placeholder="e.g. Acme Corporate HR System"
                    required
                    className="h-10 text-xs font-medium"
                  />
                </div>
              </div>

              {/* Test Connection Box */}
              <div className="pt-6 border-t border-border space-y-4">
                <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 space-y-3">
                  <div className="flex items-center gap-2">
                    <Send className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="text-xs font-bold text-foreground">Test Live SMTP Server Connection</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Send a test email to verify credentials, socket connection, and TLS handshake with your mail server.
                  </p>

                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <Input
                      type="email"
                      value={testEmailRecipient}
                      onChange={(e) => setTestEmailRecipient(e.target.value)}
                      placeholder="Enter recipient email (e.g. admin@company.com)"
                      className="h-10 text-xs bg-card"
                    />
                    <Button
                      type="button"
                      onClick={handleTestSmtp}
                      disabled={isTestingSmtp}
                      className="w-full sm:w-auto h-10 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 shrink-0 shadow-sm"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {isTestingSmtp ? 'Testing Mail Server...' : 'Send Test Email'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Global Save Action Bar */}
        <div className="flex items-center justify-between p-4 bg-card border border-border rounded-2xl shadow-xs">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>Isolated Tenant Scope · Employee ID patterns apply across all future onboardings</span>
          </div>

          <Button
            type="submit"
            disabled={isSaving}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2 min-h-[40px] px-6 shadow-md shadow-indigo-500/20"
          >
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving Changes...' : 'Save Configuration'}
          </Button>
        </div>
      </form>
    </div>
  );
}
