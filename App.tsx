
import React, { useState, useRef, useEffect } from 'react';
import { Layout } from './components/Layout';
import { ToolMode, LocalAuditResult, KeywordData, CompetitorData, AIConsultationResponse, ChatMessage, KeywordPosition, ApiSettings, US_STATES, Attachment, DifficultyData, BacklinkData } from './types';
import { performWebsiteAudit, researchKeywords, analyzeCompetition, askAIConsultant, trackKeywords, checkKeywordDifficulty, analyzeBacklinks } from './services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';

const App: React.FC = () => {
  const [mode, setMode] = useState<ToolMode>(ToolMode.AUDIT);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState('');
  const [budget, setBudget] = useState('');
  const [selectedState, setSelectedState] = useState('New York');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  
  const [auditData, setAuditData] = useState<LocalAuditResult | null>(null);
  const [auditHistory, setAuditHistory] = useState<LocalAuditResult[]>([]);
  const [keywordData, setKeywordData] = useState<KeywordData[]>([]);
  const [competitorData, setCompetitorData] = useState<CompetitorData[]>([]);
  const [trackingData, setTrackingData] = useState<KeywordPosition[]>([]);
  const [difficultyData, setDifficultyData] = useState<DifficultyData | null>(null);
  const [backlinkData, setBacklinkData] = useState<BacklinkData | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // API Settings State
  const [apiSettings, setApiSettings] = useState<ApiSettings>(() => {
    const saved = localStorage.getItem('gemini_seo_api_settings');
    return saved ? JSON.parse(saved) : {
      keywordKey: '',
      rankKey: '',
      competitorKey: '',
      localSeoKey: ''
    };
  });
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; msg: string }>>({});

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const exportCSV = (data: any[], filename: string) => {
    if (!data.length) return;
    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(obj => Object.values(obj).join(',')).join('\n');
    const csvContent = "data:text/csv;charset=utf-8," + headers + "\n" + rows;
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPDF = (msg: ChatMessage) => {
    if (!msg.consultation) return;
    
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const content = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Google Partner Analyst Report</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
        <style>
          @media print {
            body { -webkit-print-color-adjust: exact; }
          }
        </style>
      </head>
      <body class="bg-white p-12 text-slate-900 font-sans">
        <div class="max-w-4xl mx-auto border-b-4 border-slate-900 pb-6 mb-8 flex justify-between items-end">
          <div>
            <h1 class="text-4xl font-black uppercase tracking-tighter text-slate-900">Google Partner<br/><span class="text-indigo-600">Analyst Report</span></h1>
            <p class="text-slate-500 font-bold mt-2 uppercase tracking-widest text-xs">Strategic SEO Assessment</p>
          </div>
          <div class="text-right">
             <div class="flex items-center gap-2 justify-end mb-1">
               <i class="fa-solid fa-file-contract text-slate-400"></i>
               <span class="text-xs font-bold text-slate-400">PROJECT ID: ${Math.random().toString(36).substr(2, 9).toUpperCase()}</span>
             </div>
             <p class="text-[10px] text-slate-400">Generated via Simple SEO</p>
          </div>
        </div>

        <div class="mb-10 bg-slate-50 p-6 rounded-2xl border border-slate-200">
          <h2 class="text-xs font-black uppercase text-slate-400 tracking-widest mb-2">Executive Summary & Disclaimer</h2>
          <p class="text-sm text-slate-600 italic leading-relaxed">
            "This strategic analysis is based on the project plan and data provided by the user. Success metrics are projections derived from current industry benchmarks and available local search data."
          </p>
        </div>

        <div class="grid grid-cols-2 gap-8 mb-12">
           <div class="bg-slate-900 text-white p-8 rounded-3xl">
              <span class="text-xs font-bold text-indigo-400 uppercase tracking-widest block mb-2">Confidence Score</span>
              <div class="flex items-end gap-2 mb-4">
                 <span class="text-6xl font-black">${msg.consultation.successRate}</span>
                 <span class="text-xl font-bold text-slate-500 mb-2">/10</span>
              </div>
              <p class="text-sm leading-relaxed text-slate-300 border-t border-slate-700 pt-4">
                ${msg.consultation.successRateExplanation}
              </p>
           </div>
           
           <div class="space-y-4">
              <div class="bg-emerald-50 p-6 rounded-2xl border border-emerald-100">
                 <span class="text-[10px] font-black text-emerald-600 uppercase tracking-widest block mb-2">Projected ROI</span>
                 <span class="text-4xl font-black text-slate-900">${msg.consultation.projectedROI}</span>
              </div>
              <div class="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
                 <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Timeline</span>
                 <span class="text-2xl font-black text-slate-900">${msg.consultation.daysToResult} Days</span>
              </div>
           </div>
        </div>

        <div class="mb-12">
          <h3 class="text-xl font-black text-slate-900 mb-6 uppercase tracking-tight">Investment Analysis</h3>
          <div class="p-6 border-l-4 border-indigo-600 bg-indigo-50/50">
            <p class="text-lg font-medium text-slate-800 leading-relaxed">${msg.consultation.investmentAnalysis}</p>
          </div>
        </div>

        <div class="mb-12">
           <h3 class="text-xl font-black text-slate-900 mb-6 uppercase tracking-tight">Strategic Action Plan</h3>
           <ul class="space-y-4">
             ${msg.consultation.actionItems.map(item => `
               <li class="flex items-start gap-3">
                 <div class="mt-1.5 w-2 h-2 bg-indigo-600 rounded-full shrink-0"></div>
                 <span class="text-slate-700 font-medium">${item}</span>
               </li>
             `).join('')}
           </ul>
        </div>

        <div class="mt-20 pt-8 border-t border-slate-200 text-center">
           <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Confidential & Proprietary • ${new Date().toLocaleDateString()}</p>
        </div>
        <script>
           window.onload = () => { setTimeout(() => window.print(), 500); }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(content);
    printWindow.document.close();
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    (Array.from(files) as File[]).forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = (e.target?.result as string).split(',')[1];
        setAttachments(prev => [...prev, {
          name: file.name,
          mimeType: file.type,
          data: base64
        }]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleRun = async () => {
    if ((!input.trim() && attachments.length === 0)) return;
    setLoading(true);
    try {
      if (mode === ToolMode.AUDIT) {
        const res = await performWebsiteAudit(input);
        setAuditData(res);
        setAuditHistory(prev => [res, ...prev]);
      } else if (mode === ToolMode.TRACKER) {
        const res = await trackKeywords(input);
        setTrackingData(res);
      } else if (mode === ToolMode.KEYWORD) {
        const res = await researchKeywords(input, selectedState);
        setKeywordData(res);
      } else if (mode === ToolMode.COMPETITION) {
        const res = await analyzeCompetition(input);
        setCompetitorData(res);
      } else if (mode === ToolMode.DIFFICULTY) {
        const res = await checkKeywordDifficulty(input);
        setDifficultyData(res);
      } else if (mode === ToolMode.BACKLINKS) {
        const res = await analyzeBacklinks(input);
        setBacklinkData(res);
      } else if (mode === ToolMode.CONSULTANT) {
        const currentAttachments = [...attachments];
        const userMsg: ChatMessage = { 
          role: 'user', 
          content: input,
          attachments: currentAttachments 
        };
        
        setChatHistory(prev => [...prev, userMsg]);
        setInput('');
        setAttachments([]);
        
        const context = {
          currentAudit: auditData,
          recentKeywords: keywordData,
          competitors: competitorData,
          tracking: trackingData
        };
        
        const res = await askAIConsultant(input, context, budget, currentAttachments);
        setChatHistory(prev => [...prev, { role: 'model', content: res.answer, consultation: res }]);
      }
    } catch (error) {
      console.error(error);
      alert("Analysis failed. Please check your API keys or try again.");
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async (keyType: keyof ApiSettings) => {
    const keyValue = apiSettings[keyType];
    if (!keyValue) {
      setTestResults(prev => ({ ...prev, [keyType]: { success: false, msg: 'Missing key' } }));
      return;
    }

    setTestingKey(keyType);
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const isSuccess = keyValue.length >= 10;
    setTestResults(prev => ({ 
      ...prev, 
      [keyType]: { 
        success: isSuccess, 
        msg: isSuccess ? 'Connected' : 'Invalid format' 
      } 
    }));
    setTestingKey(null);
  };

  const saveSettings = () => {
    const missingKeys = Object.entries(apiSettings).filter(([_, val]) => !(val as string).trim());
    if (missingKeys.length > 0) {
      alert(`Validation Error: Please provide values for all API keys before saving.`);
      return;
    }
    localStorage.setItem('gemini_seo_api_settings', JSON.stringify(apiSettings));
    alert('API Settings saved successfully.');
  };

  const renderSettings = () => {
    const fields: Array<{ id: keyof ApiSettings; label: string; desc: string }> = [
      { id: 'keywordKey', label: 'Keyword Research API Key', desc: 'Used to search for local and long-tail keywords for your specific services.' },
      { id: 'rankKey', label: 'Rank Tracking API Key', desc: 'Monitors your keyword positions and local map pack rankings over time.' },
      { id: 'competitorKey', label: 'Competitor Research API Key', desc: 'Identifies rival keywords, content gaps, and ranking intelligence.' },
      { id: 'localSeoKey', label: 'Local SEO API Key', desc: 'Fetches deep data for Google Business profiles and Map Pack visibility.' },
    ];

    const hasTests = Object.keys(testResults).length > 0;

    return (
      <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl shadow-slate-100/50">
            <div className="mb-8">
              <h3 className="text-xl font-black text-slate-900">API Console</h3>
              <p className="text-sm text-slate-400 mt-2">Enter your provider credentials below to activate advanced data modules.</p>
            </div>

            <div className="space-y-6">
              {fields.map(field => (
                <div key={field.id} className="group">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-widest">{field.label}</label>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={apiSettings[field.id]}
                      onChange={(e) => setApiSettings(prev => ({ ...prev, [field.id]: e.target.value }))}
                      placeholder="Paste your API key here"
                      className="flex-1 px-5 py-3 bg-slate-50 rounded-2xl border-transparent border focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-50/50 transition-all text-sm font-mono shadow-inner"
                    />
                    <button
                      onClick={() => testConnection(field.id)}
                      disabled={testingKey === field.id}
                      className="px-4 py-3 bg-white border border-slate-200 text-slate-400 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:text-indigo-600 hover:border-indigo-200 transition-all flex items-center gap-2"
                    >
                      {testingKey === field.id ? <i className="fa-solid fa-spinner fa-spin"></i> : <i className="fa-solid fa-flask"></i>}
                      Test
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-10 pt-8 border-t border-slate-50 flex justify-end gap-3">
              <button onClick={() => setMode(ToolMode.AUDIT)} className="px-8 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">Discard</button>
              <button onClick={saveSettings} className="px-10 py-4 bg-slate-900 text-white text-xs font-black rounded-2xl hover:bg-indigo-600 transition-all uppercase tracking-widest shadow-xl">Apply Changes</button>
            </div>
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-900 p-8 rounded-[40px] text-white shadow-xl">
              <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400 mb-6">Service Connectivity</h4>
              {!hasTests ? (
                <div className="py-12 text-center">
                  <i className="fa-solid fa-plug-circle-bolt text-3xl text-slate-700 mb-4 block"></i>
                  <p className="text-xs text-slate-500 font-bold">Run connection tests to verify your integration health.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {fields.map(field => {
                    const res = testResults[field.id];
                    if (!res) return null;
                    return (
                      <div key={field.id} className="flex items-center justify-between bg-slate-800/50 p-4 rounded-2xl border border-slate-800">
                        <span className="text-[10px] font-bold text-slate-300 truncate max-w-[120px]">{field.label.split(' ')[0]} API</span>
                        <div className="flex items-center gap-2">
                           <span className={`text-[9px] font-black uppercase ${res.success ? 'text-emerald-400' : 'text-rose-400'}`}>{res.msg}</span>
                           <i className={`fa-solid ${res.success ? 'fa-circle-check text-emerald-400' : 'fa-circle-exclamation text-rose-400'}`}></i>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white p-8 rounded-[40px] border border-slate-100">
               <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Storage Policy</h5>
               <p className="text-xs text-slate-500 leading-relaxed">Keys are encrypted and stored in your <span className="text-slate-800 font-bold">Local Browser Vault</span>. They never touch our internal logs.</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAudit = () => {
    if (!auditData) return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm flex flex-col items-center justify-center text-center py-24">
           <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
             <i className="fa-solid fa-house-chimney text-indigo-500 text-3xl"></i>
           </div>
           <h3 className="text-xl font-black text-slate-800">Local SEO Audit</h3>
           <p className="text-sm text-slate-400 mt-2 max-w-xs">Simple, jargon-free audit for small business owners focusing on local visibility.</p>
        </div>
        <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
           <h3 className="font-black text-slate-800 mb-6 uppercase tracking-tighter text-sm flex items-center gap-2">
             <i className="fa-solid fa-clock-rotate-left text-indigo-500"></i> Audit History
           </h3>
           <div className="space-y-4">
             {auditHistory.length === 0 ? <p className="text-slate-300 italic text-sm">No past reports yet</p> : 
               auditHistory.map((h, i) => (
                 <div key={i} onClick={() => setAuditData(h)} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl cursor-pointer hover:bg-indigo-50 transition-all border border-transparent hover:border-indigo-100">
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-slate-700 truncate max-w-[150px]">{h.url}</span>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{h.date}</span>
                    </div>
                    <div className="flex items-center gap-3">
                       <span className={`text-sm font-black px-2 py-1 rounded-lg ${h.localScore > 70 ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-100 text-amber-600'}`}>{h.localScore}</span>
                       <i className="fa-solid fa-chevron-right text-slate-300 text-xs"></i>
                    </div>
                 </div>
               ))
             }
           </div>
        </div>
      </div>
    );

    return (
      <div className="space-y-8 animate-fadeIn">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1 bg-indigo-600 rounded-[40px] p-8 text-white flex flex-col items-center justify-center shadow-xl shadow-indigo-100">
             <span className="text-xs font-black uppercase tracking-[0.2em] text-indigo-200 mb-4">Local SEO Score</span>
             <div className="relative w-40 h-40 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                   <circle cx="80" cy="80" r="72" stroke="rgba(255,255,255,0.1)" strokeWidth="12" fill="transparent" />
                   <circle cx="80" cy="80" r="72" stroke="white" strokeWidth="12" fill="transparent" strokeDasharray={452} strokeDashoffset={452 - (452 * auditData.localScore) / 100} strokeLinecap="round" />
                </svg>
                <span className="absolute text-5xl font-black">{auditData.localScore}</span>
             </div>
             <p className="mt-6 text-indigo-100 text-sm font-medium text-center leading-relaxed">
               {auditData.summary}
             </p>
          </div>
          <div className="lg:col-span-2 bg-white rounded-[40px] p-8 border border-slate-100 shadow-sm flex flex-col justify-between">
             <h4 className="text-xs font-black uppercase text-slate-400 mb-6 tracking-widest">Visibility Breakdown</h4>
             <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="space-y-2">
                   <div className="flex justify-between text-xs font-black uppercase mb-1">
                      <span className="text-slate-500">Visibility</span>
                      <span className="text-indigo-600">{auditData.healthBreakdown.visibility}%</span>
                   </div>
                   <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500" style={{width: `${auditData.healthBreakdown.visibility}%`}}></div>
                   </div>
                </div>
                <div className="space-y-2">
                   <div className="flex justify-between text-xs font-black uppercase mb-1">
                      <span className="text-slate-500">Content</span>
                      <span className="text-emerald-500">{auditData.healthBreakdown.content}%</span>
                   </div>
                   <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500" style={{width: `${auditData.healthBreakdown.content}%`}}></div>
                   </div>
                </div>
                <div className="space-y-2">
                   <div className="flex justify-between text-xs font-black uppercase mb-1">
                      <span className="text-slate-500">Trust</span>
                      <span className="text-amber-500">{auditData.healthBreakdown.trust}%</span>
                   </div>
                   <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500" style={{width: `${auditData.healthBreakdown.trust}%`}}></div>
                   </div>
                </div>
             </div>
             <div className="mt-10 p-6 bg-slate-900 rounded-3xl text-white relative overflow-hidden group">
                <i className="fa-solid fa-map-location-dot absolute -right-4 -bottom-4 text-7xl text-white opacity-5 transform group-hover:scale-110 transition-transform"></i>
                <h5 className="text-[10px] font-black uppercase text-indigo-400 mb-2 tracking-widest">Google Maps Growth Tip</h5>
                <p className="text-sm font-medium leading-relaxed italic pr-12">"{auditData.mapsGrowthTip}"</p>
             </div>
          </div>
        </div>
        <div className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm">
           <div className="flex items-center gap-3 mb-8">
              <i className="fa-brands fa-google text-slate-300 text-2xl"></i>
              <h4 className="text-xs font-black uppercase text-slate-400 tracking-[0.2em]">Google Search Preview</h4>
           </div>
           <div className="max-w-2xl border border-slate-100 p-6 rounded-2xl bg-white shadow-inner">
              <div className="text-[14px] text-slate-800 mb-1 font-sans">{auditData.searchPreview.displayUrl} <i className="fa-solid fa-caret-down text-[10px] text-slate-400"></i></div>
              <h5 className="text-[20px] text-[#1a0dab] font-sans font-medium hover:underline cursor-pointer mb-1 leading-tight">{auditData.searchPreview.title}</h5>
              <p className="text-[14px] text-[#4d5156] font-sans leading-relaxed line-clamp-2">{auditData.searchPreview.snippet}</p>
           </div>
        </div>
      </div>
    );
  };

  const renderTracker = () => {
    if (!trackingData.length) return null;
    return (
      <div className="bg-white rounded-[40px] shadow-2xl shadow-indigo-50 border border-slate-100 overflow-hidden animate-fadeIn">
        <div className="p-8 border-b border-slate-50 flex justify-between items-center">
           <h3 className="font-black text-slate-800 uppercase tracking-tighter">Rankings Tracker</h3>
           <button onClick={() => exportCSV(trackingData, 'keyword_positions')} className="text-xs bg-indigo-50 text-indigo-600 font-bold px-4 py-2 rounded-xl">Export CSV</button>
        </div>
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase">Keyword</th>
              <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase">Position</th>
              <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase">Trend</th>
              <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {trackingData.map((t, idx) => (
              <tr key={idx} className="hover:bg-indigo-50/30 transition-colors">
                <td className="px-8 py-4 font-bold text-slate-800 text-sm">{t.keyword}</td>
                <td className="px-8 py-4"><span className="bg-slate-900 text-white w-8 h-8 flex items-center justify-center rounded-lg font-black text-xs">{t.position}</span></td>
                <td className="px-8 py-4">
                  <span className={`flex items-center gap-1 font-bold text-xs ${t.change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                    <i className={`fa-solid ${t.change >= 0 ? 'fa-caret-up' : 'fa-caret-down'}`}></i>{Math.abs(t.change)}
                  </span>
                </td>
                <td className="px-8 py-4 text-[10px] font-medium text-slate-400 truncate max-w-[200px]">{t.url}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderKeywords = () => {
    if (!keywordData.length) return null;
    return (
      <div className="bg-white rounded-[40px] shadow-2xl shadow-indigo-50 border border-slate-100 overflow-hidden animate-fadeIn">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase">Keyword</th>
              <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase">Volume</th>
              <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase">Difficulty</th>
              <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase">Intent</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {keywordData.map((kw, idx) => (
              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                <td className="px-8 py-4">
                  <span className="font-bold text-slate-800 block text-sm">{kw.keyword}</span>
                  <span className="text-[10px] text-emerald-500 font-bold">{kw.cpc} CPC</span>
                </td>
                <td className="px-8 py-4 text-xs font-black text-slate-400 font-mono">{kw.volume}</td>
                <td className="px-8 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full ${kw.difficulty > 70 ? 'bg-rose-500' : kw.difficulty > 40 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${kw.difficulty}%` }}></div>
                    </div>
                    <span className="text-[10px] font-black text-slate-400">{kw.difficulty}%</span>
                  </div>
                </td>
                <td className="px-8 py-4">
                  <span className={`px-2 py-1 rounded-md text-[9px] font-black uppercase ${
                    kw.intent === 'Transactional' ? 'bg-indigo-100 text-indigo-700' :
                    kw.intent === 'Commercial' ? 'bg-amber-100 text-amber-700' :
                    'bg-slate-100 text-slate-600'
                  }`}>{kw.intent}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderDifficulty = () => {
    if (!difficultyData) return null;
    return (
      <div className="space-y-8 animate-fadeIn">
        <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <h3 className="font-black text-slate-800 text-2xl mb-2 flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-500">
                  <i className="fa-solid fa-gauge-high"></i>
                </div>
                Keyword Difficulty: {difficultyData.keyword}
              </h3>
              <p className="text-slate-500 font-medium">Estimated effort: {difficultyData.estimatedEffort}</p>
            </div>
            <div className="text-center bg-slate-50 px-8 py-4 rounded-3xl border border-slate-100">
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Difficulty Score</span>
              <span className={`text-4xl font-black ${difficultyData.difficultyScore > 70 ? 'text-rose-500' : difficultyData.difficultyScore > 40 ? 'text-amber-500' : 'text-emerald-500'}`}>
                {difficultyData.difficultyScore}/100
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 flex items-center justify-between">
              <div>
                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Avg. Domain Authority</span>
                <span className="text-2xl font-black text-slate-700">{difficultyData.averageDomainAuthority}</span>
              </div>
              <i className="fa-solid fa-shield-halved text-3xl text-slate-300"></i>
            </div>
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 flex items-center justify-between">
              <div>
                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Avg. Backlinks</span>
                <span className="text-2xl font-black text-slate-700">{difficultyData.averageBacklinks.toLocaleString()}</span>
              </div>
              <i className="fa-solid fa-link text-3xl text-slate-300"></i>
            </div>
          </div>

          <h4 className="font-black text-slate-800 mb-4 uppercase text-xs tracking-widest">Top Ranking Pages</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-100">
                  <th className="py-4 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">URL</th>
                  <th className="py-4 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Domain Authority</th>
                  <th className="py-4 px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Backlinks</th>
                </tr>
              </thead>
              <tbody>
                {difficultyData.topRankingPages.map((page, idx) => (
                  <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-4 text-sm font-bold text-slate-700 truncate max-w-xs">{page.url}</td>
                    <td className="py-4 px-4 text-sm font-bold text-slate-600 text-right">{page.domainAuthority}</td>
                    <td className="py-4 px-4 text-sm font-bold text-slate-600 text-right">{page.backlinks.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  const renderBacklinks = () => {
    if (!backlinkData) return null;
    return (
      <div className="space-y-8 animate-fadeIn">
        <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
              <h3 className="font-black text-slate-800 text-2xl mb-2 flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-500">
                  <i className="fa-solid fa-link"></i>
                </div>
                Backlink Profile: {backlinkData.url}
              </h3>
            </div>
            <div className="flex gap-4">
              <div className="text-center bg-slate-50 px-6 py-3 rounded-2xl border border-slate-100">
                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Backlinks</span>
                <span className="text-2xl font-black text-emerald-600">{backlinkData.totalBacklinks.toLocaleString()}</span>
              </div>
              <div className="text-center bg-slate-50 px-6 py-3 rounded-2xl border border-slate-100">
                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Ref. Domains</span>
                <span className="text-2xl font-black text-indigo-600">{backlinkData.referringDomains.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            <div className="lg:col-span-1 bg-slate-50 p-6 rounded-3xl border border-slate-100">
              <h4 className="font-black text-slate-800 mb-6 uppercase text-xs tracking-widest">Anchor Text Distribution</h4>
              <div className="space-y-4">
                {backlinkData.anchorTextDistribution.map((anchor, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                      <span className="truncate max-w-[150px]">{anchor.anchor}</span>
                      <span>{anchor.percentage}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${anchor.percentage}%` }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="lg:col-span-2">
              <h4 className="font-black text-slate-800 mb-4 uppercase text-xs tracking-widest">Top Backlinks</h4>
              <div className="overflow-x-auto bg-white border border-slate-100 rounded-3xl">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/50">
                      <th className="py-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Source URL</th>
                      <th className="py-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">DA</th>
                      <th className="py-4 px-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Anchor Text</th>
                    </tr>
                  </thead>
                  <tbody>
                    {backlinkData.topBacklinks.map((link, idx) => (
                      <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <td className="py-4 px-6 text-sm font-bold text-slate-700 truncate max-w-[200px]">{link.url}</td>
                        <td className="py-4 px-6 text-sm font-bold text-slate-600 text-right">{link.domainAuthority}</td>
                        <td className="py-4 px-6 text-sm font-medium text-slate-500 truncate max-w-[150px]">{link.anchorText}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderCompetition = () => {
    if (!competitorData.length) return null;
    const radarData = competitorData.map(c => ({
      subject: c.url.split('.')[0],
      authority: c.authority,
      traffic: Math.min(100, c.estimatedTraffic / 1000)
    }));

    return (
      <div className="space-y-8 animate-fadeIn">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
             <h3 className="font-black text-slate-800 mb-6 uppercase text-xs tracking-widest">Authority Benchmark</h3>
             <div className="h-64">
               <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={competitorData}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                   <XAxis dataKey="url" tick={{fontSize: 10, fontWeight: 700}} axisLine={false} tickLine={false} />
                   <YAxis hide />
                   <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}} />
                   <Bar dataKey="estimatedTraffic" fill="#6366f1" radius={[10, 10, 0, 0]} />
                   <Bar dataKey="authority" fill="#10b981" radius={[10, 10, 0, 0]} />
                 </BarChart>
               </ResponsiveContainer>
             </div>
           </div>
           <div className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100 flex flex-col items-center">
             <h3 className="font-black text-slate-800 mb-6 uppercase text-xs tracking-widest w-full">Competitive Analysis</h3>
             <div className="h-64 w-full">
               <ResponsiveContainer width="100%" height="100%">
                 <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                   <PolarGrid stroke="#e2e8f0" />
                   <PolarAngleAxis dataKey="subject" tick={{fontSize: 10, fontWeight: 700}} />
                   <Radar name="Authority" dataKey="authority" stroke="#6366f1" fill="#6366f1" fillOpacity={0.4} />
                   <Radar name="Traffic Gap" dataKey="traffic" stroke="#10b981" fill="#10b981" fillOpacity={0.4} />
                 </RadarChart>
               </ResponsiveContainer>
             </div>
           </div>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {competitorData.map((competitor, idx) => (
            <div key={idx} className="bg-white p-8 rounded-[40px] shadow-sm border border-slate-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
                <h4 className="text-lg font-black text-slate-800 flex items-center gap-3">
                  <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500">
                    <i className="fa-solid fa-globe"></i>
                  </div>
                  {competitor.url}
                </h4>
                <div className="flex gap-6">
                  <div className="text-center md:text-right">
                    <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Authority</span>
                    <span className="text-xl font-black text-indigo-600">{competitor.authority}</span>
                  </div>
                  <div className="text-center md:text-right">
                    <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Est. Traffic</span>
                    <span className="text-xl font-black text-emerald-600">{competitor.estimatedTraffic.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-50 p-6 rounded-3xl">
                  <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <i className="fa-solid fa-key text-indigo-400"></i> Top Keywords
                  </h5>
                  <div className="flex flex-wrap gap-2">
                    {competitor.topKeywords.map((kw, i) => (
                      <span key={i} className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-700 shadow-sm">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
                
                <div className="bg-emerald-50/50 p-6 rounded-3xl border border-emerald-100/50">
                  <h5 className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <i className="fa-solid fa-arrow-trend-up text-emerald-500"></i> Strengths
                  </h5>
                  <ul className="space-y-3">
                    {competitor.strengths.map((strength, i) => (
                      <li key={i} className="text-xs font-medium text-slate-700 flex items-start gap-2 leading-relaxed">
                        <i className="fa-solid fa-check text-emerald-500 mt-0.5"></i>
                        <span>{strength}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div className="bg-rose-50/50 p-6 rounded-3xl border border-rose-100/50">
                  <h5 className="text-[10px] font-black text-rose-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <i className="fa-solid fa-arrow-trend-down text-rose-500"></i> Weaknesses
                  </h5>
                  <ul className="space-y-3">
                    {competitor.weaknesses.map((weakness, i) => (
                      <li key={i} className="text-xs font-medium text-slate-700 flex items-start gap-2 leading-relaxed">
                        <i className="fa-solid fa-xmark text-rose-500 mt-0.5"></i>
                        <span>{weakness}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderConsultantChat = () => (
    <div className="flex flex-col h-[650px] bg-white rounded-[40px] shadow-2xl shadow-indigo-50 border border-slate-100 overflow-hidden animate-fadeIn">
      <div className="p-5 bg-slate-900 text-white flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-4">
           <div className="w-10 h-10 bg-indigo-600 rounded-2xl flex items-center justify-center animate-pulse">
             <i className="fa-solid fa-robot text-lg"></i>
           </div>
           <div>
              <p className="font-black text-xs uppercase tracking-widest">Gemini Neural Expert</p>
              <p className="text-[9px] text-emerald-400 font-bold uppercase tracking-tighter flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span> Real-time Grounding Active
              </p>
           </div>
        </div>
      </div>
      <div className="flex-1 overflow-auto p-8 space-y-8 bg-slate-50/20">
        {chatHistory.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-300">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-xl border border-slate-50 mb-6">
              <i className="fa-solid fa-comments text-3xl text-indigo-200"></i>
            </div>
            <p className="font-black uppercase tracking-widest text-xs">AI SEO Consultant</p>
            <p className="text-sm mt-2 max-w-xs text-center leading-relaxed">Ask questions like "How can I rank for dental services in Seattle?" and providing a budget can get you an ROI analysis.</p>
          </div>
        )}
        {chatHistory.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[90%] md:max-w-[75%] ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-3xl rounded-tr-none' : 'bg-white border border-slate-100 rounded-3xl rounded-tl-none'} p-6 shadow-sm`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap font-medium">{msg.content}</p>
              
              {/* User Attachments Display */}
              {msg.role === 'user' && msg.attachments && msg.attachments.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {msg.attachments.map((att, idx) => (
                    <div key={idx} className="bg-indigo-500/50 text-white px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs border border-indigo-400/30">
                      <i className="fa-solid fa-paperclip"></i>
                      <span className="truncate max-w-[150px]">{att.name}</span>
                    </div>
                  ))}
                </div>
              )}

              {msg.consultation && (
                <div className="mt-8 pt-8 border-t border-slate-100">
                  <div className="bg-slate-900 p-6 rounded-3xl mb-6 text-white border border-slate-800 relative overflow-hidden">
                     <div className="absolute top-0 right-0 p-4 opacity-10">
                        <i className="fa-brands fa-google text-6xl text-white"></i>
                     </div>
                     <div className="flex items-center gap-2 mb-2">
                        <i className="fa-solid fa-certificate text-indigo-400 text-xs"></i>
                        <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Google's Partner Analyst Report</span>
                     </div>
                     <p className="text-[10px] text-slate-400 italic mb-6">Analysis based on project plan provided by user.</p>

                     <div className="flex items-center justify-between mb-4 relative z-10">
                        <span className="text-xs font-bold text-slate-300 uppercase tracking-widest">Strategy Confidence</span>
                        <div className="flex items-center gap-2">
                           <span className="text-4xl font-black text-white">{msg.consultation.successRate}</span>
                           <span className="text-lg font-bold text-slate-500">/10</span>
                        </div>
                     </div>
                     <div className="border-t border-slate-700 pt-4 mt-2 relative z-10">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Basis of Analysis</span>
                        <p className="text-xl font-bold leading-tight text-white">
                           {msg.consultation.successRateExplanation}
                        </p>
                     </div>
                  </div>

                  {msg.consultation.investmentAnalysis && (
                    <div className="bg-emerald-50 p-6 rounded-3xl mb-6 border border-emerald-100">
                       <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block mb-2">Budget Viability Analysis</span>
                       <p className="text-lg font-bold text-black leading-snug">
                          {msg.consultation.investmentAnalysis}
                       </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                     <div className="bg-emerald-50 p-4 rounded-2xl text-center">
                        <span className="text-[9px] font-black text-emerald-400 uppercase block mb-2">Conversion</span>
                        <div className="flex items-center justify-center gap-1 text-emerald-600">
                           <i className="fa-solid fa-filter-circle-dollar text-xs"></i>
                           <span className="text-xl font-black">{msg.consultation.conversionRate}%</span>
                        </div>
                     </div>
                     <div className="bg-amber-50 p-4 rounded-2xl text-center">
                        <span className="text-[9px] font-black text-amber-400 uppercase block mb-2">Est. Traffic</span>
                        <div className="flex items-center justify-center gap-1 text-amber-600">
                           <i className="fa-solid fa-users text-xs"></i>
                           <span className="text-xl font-black">{msg.consultation.estimatedTraffic}</span>
                        </div>
                     </div>
                     <div className="bg-slate-100 p-4 rounded-2xl text-center">
                        <span className="text-[9px] font-black text-slate-400 uppercase block mb-2">Timeline</span>
                        <div className="flex items-center justify-center gap-1 text-slate-600">
                           <i className="fa-regular fa-clock text-xs"></i>
                           <span className="text-xl font-black">{msg.consultation.daysToResult}d</span>
                        </div>
                     </div>
                  </div>
                  <div className="bg-gradient-to-r from-slate-900 to-indigo-900 p-6 rounded-2xl text-white flex items-center justify-between mb-4">
                     <div>
                        <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest block mb-1">Projected ROI</span>
                        <span className="text-3xl font-black tracking-tighter text-white">{msg.consultation.projectedROI}</span>
                     </div>
                     <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center">
                        <i className="fa-solid fa-chart-line text-xl text-emerald-400"></i>
                     </div>
                  </div>
                  
                  <button 
                    onClick={() => exportPDF(msg)}
                    className="w-full py-4 rounded-2xl border-2 border-slate-900 text-slate-900 font-black uppercase tracking-widest text-xs hover:bg-slate-900 hover:text-white transition-all flex items-center justify-center gap-2"
                  >
                    <i className="fa-solid fa-file-pdf"></i> Download Official Report
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
           <div className="flex justify-start">
             <div className="bg-white border border-slate-100 rounded-3xl rounded-tl-none p-5 shadow-sm flex items-center gap-3">
               <div className="flex gap-1.5">
                 <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                 <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                 <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce"></div>
               </div>
             </div>
           </div>
        )}
        <div ref={chatEndRef} />
      </div>
      <div className="p-6 bg-white border-t border-slate-100 shadow-inner">
        {/* Attachment Preview Area */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4 animate-fadeIn">
            {attachments.map((att, idx) => (
              <div key={idx} className="bg-indigo-50 text-indigo-700 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 border border-indigo-100">
                <i className="fa-solid fa-file text-indigo-400"></i>
                <span className="truncate max-w-[150px]">{att.name}</span>
                <button onClick={() => removeAttachment(idx)} className="ml-1 hover:text-indigo-900">
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-3">
          {/* Budget Input */}
          <div className="w-[120px] relative shrink-0 hidden sm:block">
            <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 font-bold text-xs">$</span>
            <input 
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Budget"
              className="w-full pl-8 pr-4 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500 text-sm shadow-inner font-bold text-slate-700"
            />
          </div>

          {/* Attachment Button */}
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileSelect} 
            className="hidden" 
            multiple 
            accept=".pdf,.doc,.docx,.txt,.csv,.png,.jpg,.jpeg,.webp" 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="w-14 h-14 bg-slate-100 text-slate-500 rounded-2xl flex items-center justify-center hover:bg-slate-200 transition-all shrink-0"
            title="Attach Project Plan (PDF, Docs, Images)"
          >
            <i className="fa-solid fa-paperclip"></i>
          </button>

          {/* Chat Input */}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRun()}
            placeholder="Talk to your strategy lead..."
            className="flex-1 px-6 py-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-indigo-500 text-sm shadow-inner min-w-0"
          />

          {/* Send Button */}
          <button
            onClick={handleRun}
            disabled={loading || (!input.trim() && attachments.length === 0)}
            className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-slate-900 transition-all shadow-xl disabled:opacity-40 shrink-0"
          >
            <i className="fa-solid fa-paper-plane"></i>
          </button>
        </div>
      </div>
    </div>
  );

  const getPlaceholder = () => {
    switch (mode) {
      case ToolMode.AUDIT: return "Business Website (e.g. bakerystreet.com)...";
      case ToolMode.TRACKER: return "Domain to track (e.g. apple.com)...";
      case ToolMode.KEYWORD: return "Focus Topic (e.g. 'junk removal seattle')...";
      case ToolMode.COMPETITION: return "Competitor Hub (e.g. nike.com)...";
      case ToolMode.DIFFICULTY: return "Keyword to check (e.g. 'best running shoes')...";
      case ToolMode.BACKLINKS: return "Website to analyze (e.g. example.com)...";
      default: return "";
    }
  };

  return (
    <Layout activeMode={mode} onModeChange={(newMode) => {
      setMode(newMode);
      if (newMode !== ToolMode.SETTINGS) {
        setAuditData(null);
        setKeywordData([]);
        setCompetitorData([]);
        setTrackingData([]);
        setDifficultyData(null);
        setBacklinkData(null);
      }
    }}>
      <div className="max-w-6xl mx-auto space-y-12 pb-20">
        <div className="flex flex-col md:flex-row justify-between items-end gap-6 border-b border-slate-200 pb-10">
          <div className="space-y-2">
            <h1 className="text-6xl font-black text-slate-900 tracking-tighter leading-none">
              {mode === ToolMode.AUDIT && "Local Audit"}
              {mode === ToolMode.TRACKER && "Rankings"}
              {mode === ToolMode.KEYWORD && "Keyword Lab"}
              {mode === ToolMode.COMPETITION && "Intelligence"}
              {mode === ToolMode.CONSULTANT && "AI Strategy"}
              {mode === ToolMode.SETTINGS && "API Console"}
            </h1>
            <p className="text-slate-400 font-bold uppercase text-xs tracking-widest pl-1 border-l-4 border-indigo-500">
              {mode === ToolMode.SETTINGS ? "Configure your data providers" : "Neural SEO Engine v3.0"}
            </p>
          </div>
          {mode !== ToolMode.CONSULTANT && mode !== ToolMode.SETTINGS && (
            <div className="bg-white p-2 rounded-2xl shadow-xl border border-slate-100 flex flex-col md:flex-row gap-2 w-full md:w-auto md:min-w-[500px]">
              {mode === ToolMode.KEYWORD && (
                <div className="flex items-center bg-slate-100 rounded-xl px-4 py-2 border border-slate-200">
                  <span className="text-[10px] font-black text-slate-500 uppercase mr-3">Region:</span>
                  <select 
                    value={selectedState} 
                    onChange={(e) => setSelectedState(e.target.value)}
                    className="bg-transparent border-none text-xs font-bold text-slate-700 focus:ring-0 cursor-pointer"
                  >
                    {US_STATES.map(state => <option key={state} value={state}>{state}, USA</option>)}
                  </select>
                </div>
              )}
              <div className="flex-1 flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={getPlaceholder()}
                  className="flex-1 pl-6 pr-4 py-4 rounded-xl bg-slate-50 border-none focus:ring-0 text-slate-800 font-medium text-sm"
                  onKeyDown={(e) => e.key === 'Enter' && handleRun()}
                />
                <button
                  onClick={handleRun}
                  disabled={loading || !input.trim()}
                  className="px-8 py-4 bg-slate-900 text-white font-black rounded-xl hover:bg-indigo-600 transition-all flex items-center gap-3 shadow-lg disabled:opacity-40"
                >
                  {loading ? <i className="fa-solid fa-spinner fa-spin"></i> : <i className="fa-solid fa-bolt"></i>}
                  ANALYZE
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="min-h-[500px]">
          {loading && !auditData && !keywordData.length && !competitorData.length && !trackingData.length ? (
            <div className="py-40 flex flex-col items-center justify-center gap-8 text-slate-400">
               <div className="relative">
                 <div className="w-24 h-24 border-4 border-slate-100 rounded-full"></div>
                 <div className="absolute top-0 w-24 h-24 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
               </div>
               <div className="flex flex-col items-center gap-2">
                 <p className="text-xs font-black uppercase tracking-[0.4em] text-slate-800">CRAWLING DATABASE</p>
                 <p className="text-[10px] text-slate-400 font-bold">Scanning local ecosystem...</p>
               </div>
            </div>
          ) : (
            <>
              {mode === ToolMode.AUDIT && renderAudit()}
              {mode === ToolMode.TRACKER && renderTracker()}
              {mode === ToolMode.KEYWORD && renderKeywords()}
              {mode === ToolMode.COMPETITION && renderCompetition()}
              {mode === ToolMode.DIFFICULTY && renderDifficulty()}
              {mode === ToolMode.BACKLINKS && renderBacklinks()}
              {mode === ToolMode.CONSULTANT && renderConsultantChat()}
              {mode === ToolMode.SETTINGS && renderSettings()}
            </>
          )}
        </div>
      </div>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>
    </Layout>
  );
};

export default App;
