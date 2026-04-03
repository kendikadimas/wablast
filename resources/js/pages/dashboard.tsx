import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState, useMemo, useEffect } from 'react';
import { Play, Pause, SquareSquare, ListChecks, CheckSquare, Upload, Plus, AlertCircle } from 'lucide-react';
import { dashboard } from '@/routes';

interface Lead {
    id: number;
    business_name: string;
    phone: string;
    formatted_phone: string;
    category: string;
    status: 'pending' | 'sent' | 'replied';
    notes: string | null;
}

interface Template {
    id: number;
    title: string;
    body: string;
}

export default function Dashboard({ leads = [], categories = [], templates = [] }: { leads: Lead[], categories: string[], templates: Template[] }) {
    const { flash } = usePage().props as any;
    
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [selectedStatus, setSelectedStatus] = useState<string>('all');
    const [selectedLeadIds, setSelectedLeadIds] = useState<number[]>([]);
    
    const [templateBody, setTemplateBody] = useState<string>(templates[0]?.body || 'Hello {{name}}!');
    const [isBroadcasting, setIsBroadcasting] = useState(false);
    const [logs, setLogs] = useState<{time: string, msg: string}[]>([]);

    // Forms
    const manualForm = useForm({
        business_name: '',
        phone: '',
        category: ''
    });

    const csvForm = useForm({
        file: null as File | null,
        category: ''
    });

    const submitManual = (e: React.FormEvent) => {
        e.preventDefault();
        manualForm.post(route('leads.store'), {
            onSuccess: () => manualForm.reset()
        });
    };

    const submitCsv = (e: React.FormEvent) => {
        e.preventDefault();
        csvForm.post(route('leads.import'), {
            onSuccess: () => csvForm.reset()
        });
    };

    const addLog = (msg: string) => {
        setLogs(prev => [{ time: new Date().toLocaleTimeString(), msg }, ...prev].slice(0, 8));
    };

    const filteredLeads = useMemo(() => {
        return leads.filter(l => {
            const matchCat = selectedCategory === 'all' || l.category === selectedCategory;
            const matchStat = selectedStatus === 'all' || l.status === selectedStatus;
            return matchCat && matchStat;
        });
    }, [leads, selectedCategory, selectedStatus]);

    const toggleSelectAll = () => {
        if (selectedLeadIds.length === filteredLeads.length) {
            setSelectedLeadIds([]);
        } else {
            setSelectedLeadIds(filteredLeads.map(l => l.id));
        }
    };

    const toggleLead = (id: number) => {
        setSelectedLeadIds(prev => 
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    };

    const startBroadcast = async () => {
        if (selectedLeadIds.length === 0) {
            alert("No leads selected across the databank!");
            return;
        }

        setIsBroadcasting(true);
        addLog("▶️ INITIATING NEO-BROADCAST SEQUENCE...");

        for (let i = 0; i < selectedLeadIds.length; i++) {
            const leadId = selectedLeadIds[i];
            const lead = leads.find(l => l.id === leadId);
            
            if (!lead) continue;

            const message = templateBody.replace('{{name}}', lead.business_name);
            const url = `https://web.whatsapp.com/send?phone=${lead.formatted_phone}&text=${encodeURIComponent(message)}`;
            
            addLog(`🚀 OPENING PORTAL FOR: ${lead.business_name}`);
            window.open(url, "_blank");

            router.patch(route('leads.status.update', lead.id), { status: 'sent' }, { preserveScroll: true, preserveState: true });

            addLog(`⏳ AWAITING 12 SECONDS TO PREVENT RATE LIMITING...`);
            await new Promise(resolve => setTimeout(resolve, 12000));
        }

        addLog("✅ SEQUENCE TERMINATED.");
        setIsBroadcasting(false);
    };

    return (
        <div className="min-h-screen bg-white text-black font-sans selection:bg-primary uppercase font-bold tracking-tight pb-20">
            <Head title="Lead Dashboard | KalanaLabs" />
            
            <main className="mx-auto max-w-7xl px-4 py-8">
                {/* FLASH MESSAGE */}
                {flash?.message && (
                    <div className="mb-6 border-4 border-black bg-primary p-4 shadow-[4px_4px_0px_0px_#050505] flex items-center gap-3 animate-fade-in text-lg font-black">
                        <AlertCircle /> {flash.message}
                    </div>
                )}

                <header className="mb-8 border-4 border-black bg-primary p-6 shadow-[8px_8px_0px_0px_#050505] flex flex-col md:flex-row justify-between items-center gap-4">
                    <div>
                        <h1 className="text-4xl font-black">NEXUS CONTROL</h1>
                        <p className="text-sm font-bold bg-black text-white px-2 py-1 inline-block mt-2">KALANALABS LEAD MANAGER</p>
                    </div>

                    <div className="flex gap-4 items-center">
                        <div className="bg-white border-4 border-black p-3 shadow-[4px_4px_0px_0px_#050505] text-center">
                            <div className="text-xs">TOTAL</div>
                            <div className="text-2xl">{leads.length}</div>
                        </div>
                        <div className="bg-primary border-4 border-black p-3 shadow-[4px_4px_0px_0px_#050505] text-center">
                            <div className="text-xs">PENDING</div>
                            <div className="text-2xl">{leads.filter(l => l.status === 'pending').length}</div>
                        </div>
                        <div className="bg-black text-white border-4 border-black p-3 shadow-[4px_4px_0px_0px_#00FF41] text-center">
                            <div className="text-xs">SENT</div>
                            <div className="text-2xl">{leads.filter(l => l.status === 'sent').length}</div>
                        </div>
                    </div>
                </header>

                {/* LEAD INGESTION SECTION */}
                <div className="grid gap-8 grid-cols-1 md:grid-cols-2 mb-8">
                    {/* CSV UPLOAD */}
                    <div className="border-4 border-black bg-white shadow-[8px_8px_0px_0px_#050505] p-6">
                        <h2 className="text-xl font-black mb-4 flex items-center gap-2 border-b-4 border-black pb-2">
                            <Upload className="w-6 h-6" /> BATCH IMPORT (CSV)
                        </h2>
                        <form onSubmit={submitCsv} className="flex flex-col gap-4">
                            <div className="relative border-4 border-dashed border-black bg-zinc-100 hover:bg-primary/20 transition-colors p-8 text-center cursor-pointer">
                                <input 
                                    type="file" 
                                    accept=".csv,.txt"
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                    onChange={e => csvForm.setData('file', e.target.files?.[0] || null)}
                                />
                                <div className="text-lg font-black pointer-events-none">
                                    {csvForm.data.file ? csvForm.data.file.name : "DRAG & DROP CSV HERE"}
                                </div>
                            </div>
                            <div className="flex gap-4">
                                <input 
                                    type="text" 
                                    placeholder="DEFAULT CATEGORY" 
                                    className="flex-1 border-4 border-black p-3 outline-none focus:bg-primary"
                                    value={csvForm.data.category}
                                    onChange={e => csvForm.setData('category', e.target.value)}
                                    required
                                />
                                <button 
                                    type="submit" 
                                    disabled={csvForm.processing}
                                    className="bg-black text-white px-8 font-black border-4 border-black hover:bg-primary hover:text-black transition-colors shadow-[4px_4px_0px_0px_#00FF41]"
                                >
                                    {csvForm.processing ? 'UPLOADING...' : 'IMPORT'}
                                </button>
                            </div>
                            {csvForm.errors.file && <div className="text-red-500 text-sm mt-1">{csvForm.errors.file}</div>}
                        </form>
                    </div>

                    {/* MANUAL ENTRY */}
                    <div className="border-4 border-black bg-white shadow-[8px_8px_0px_0px_#050505] p-6">
                        <h2 className="text-xl font-black mb-4 flex items-center gap-2 border-b-4 border-black pb-2">
                            <Plus className="w-6 h-6" /> MANUAL ENTRY
                        </h2>
                        <form onSubmit={submitManual} className="flex flex-col gap-4">
                            <input 
                                type="text" 
                                placeholder="BUSINESS NAME" 
                                className="w-full border-4 border-black p-3 outline-none focus:bg-primary"
                                value={manualForm.data.business_name}
                                onChange={e => manualForm.setData('business_name', e.target.value)}
                                required
                            />
                            {manualForm.errors.business_name && <div className="text-red-500 text-sm">{manualForm.errors.business_name}</div>}

                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <input 
                                        type="text" 
                                        placeholder="PHONE (+62...)" 
                                        className="w-full border-4 border-black p-3 outline-none focus:bg-primary"
                                        value={manualForm.data.phone}
                                        onChange={e => manualForm.setData('phone', e.target.value)}
                                        required
                                    />
                                    {manualForm.errors.phone && <div className="text-red-500 text-sm">{manualForm.errors.phone}</div>}
                                </div>
                                <div className="flex-1">
                                    <input 
                                        type="text" 
                                        placeholder="CATEGORY" 
                                        className="w-full border-4 border-black p-3 outline-none focus:bg-primary"
                                        value={manualForm.data.category}
                                        onChange={e => manualForm.setData('category', e.target.value)}
                                        required
                                    />
                                </div>
                            </div>
                            
                            <button 
                                type="submit" 
                                disabled={manualForm.processing}
                                className="w-full bg-black text-white text-xl py-4 font-black border-4 border-black hover:bg-primary hover:text-black transition-colors shadow-[4px_4px_0px_0px_#00FF41]"
                            >
                                {manualForm.processing ? 'SAVING...' : 'SAVE TARGET'}
                            </button>
                        </form>
                    </div>
                </div>

                <div className="grid gap-8 grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-4 flex flex-col gap-8">
                        <div className="border-4 border-black bg-white shadow-[8px_8px_0px_0px_#050505] p-6">
                            <h2 className="text-xl font-black mb-4 flex items-center gap-2 border-b-4 border-black pb-2">
                                <SquareSquare className="w-6 h-6" /> TEMPLATE MATRIX
                            </h2>
                            <div className="mb-4">
                                <label className="block text-sm mb-2">SELECT PRESET:</label>
                                <select 
                                    className="w-full border-4 border-black p-2 bg-primary outline-none focus:bg-white transition-colors"
                                    onChange={(e) => {
                                        const tmpl = templates.find(t => t.id === Number(e.target.value));
                                        if (tmpl) setTemplateBody(tmpl.body);
                                    }}
                                >
                                    <option value="">-- CUSTOM DRAFT --</option>
                                    {templates.map(t => (
                                        <option key={t.id} value={t.id}>{t.title}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm mb-2">RAW PAYLOAD (USE {`{{name}}`}):</label>
                                <textarea 
                                    className="w-full border-4 border-black p-3 bg-zinc-100 outline-none focus:bg-primary font-mono text-sm h-48 resize-none transition-colors"
                                    value={templateBody}
                                    onChange={e => setTemplateBody(e.target.value)}
                                ></textarea>
                            </div>
                        </div>

                        <div className="border-4 border-black bg-black text-white shadow-[8px_8px_0px_0px_#00FF41] p-6">
                            <h2 className="text-xl font-black mb-4 border-b-4 border-primary pb-2 text-primary">
                                LAUNCH ENGINE
                            </h2>
                            <button
                                disabled={isBroadcasting}
                                onClick={startBroadcast}
                                className="w-full border-4 border-primary bg-primary text-black text-xl py-4 hover:bg-white hover:border-white transition-colors flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed mb-6 shadow-[4px_4px_0px_0px_#ffffff]"
                            >
                                {isBroadcasting ? <Pause className="fill-current w-6 h-6" /> : <Play className="fill-current w-6 h-6" />}
                                {isBroadcasting ? 'FIRING SEQUENCE...' : 'IGNITE SEQUENCE'}
                            </button>

                            <div className="font-mono text-xs border-2 border-zinc-800 p-3 h-40 overflow-hidden text-primary bg-zinc-950 flex flex-col gap-1">
                                {logs.map((l, i) => <div key={i}>[{l.time}] {l.msg}</div>)}
                                {logs.length === 0 && <div>&gt; SYSTEM IDLE. AWAITING TARGETS.</div>}
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-8">
                        <div className="border-4 border-black bg-white shadow-[8px_8px_0px_0px_#050505] p-0 flex flex-col h-full max-h-[800px]">
                            <div className="p-4 border-b-4 border-black bg-primary flex justify-between items-center gap-4 flex-wrap">
                                <h2 className="text-xl font-black flex items-center gap-2"><ListChecks className="w-6 h-6" /> TARGET DATABANK</h2>
                                
                                <div className="flex gap-2">
                                    <select 
                                        value={selectedCategory} 
                                        onChange={e => setSelectedCategory(e.target.value)}
                                        className="border-2 border-black p-1 text-sm bg-white outline-none focus:ring-2 focus:ring-black"
                                    >
                                        <option value="all">ALL CATS</option>
                                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                    <select 
                                        value={selectedStatus} 
                                        onChange={e => setSelectedStatus(e.target.value)}
                                        className="border-2 border-black p-1 text-sm bg-white outline-none focus:ring-2 focus:ring-black"
                                    >
                                        <option value="all">ALL STS</option>
                                        <option value="pending">PENDING</option>
                                        <option value="sent">SENT</option>
                                        <option value="replied">REPLIED</option>
                                    </select>
                                </div>
                            </div>

                            <div className="overflow-y-auto flex-1 bg-zinc-50 p-4 custom-scroll">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b-4 border-black text-sm">
                                            <th className="p-2 cursor-pointer w-10 text-center" onClick={toggleSelectAll}>
                                                <CheckSquare className="mx-auto w-5 h-5" />
                                            </th>
                                            <th className="p-2">ENTITY INFO</th>
                                            <th className="p-2">CATEGORY</th>
                                            <th className="p-2 text-right">STATUS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filteredLeads.map(lead => (
                                            <tr key={lead.id} className="border-b-2 border-black/20 hover:bg-primary/20 transition-colors">
                                                <td className="p-2 text-center">
                                                    <input 
                                                        type="checkbox" 
                                                        className="w-5 h-5 accent-black border-2 border-black cursor-pointer align-middle"
                                                        checked={selectedLeadIds.includes(lead.id)}
                                                        onChange={() => toggleLead(lead.id)}
                                                    />
                                                </td>
                                                <td className="p-3">
                                                    <div className="font-black text-lg">{lead.business_name}</div>
                                                    <div className="text-xs font-mono opacity-60">{lead.formatted_phone}</div>
                                                </td>
                                                <td className="p-3">
                                                    <span className="bg-black text-white px-2 py-1 text-xs whitespace-nowrap">{lead.category}</span>
                                                </td>
                                                <td className="p-3 text-right">
                                                    <span className={`px-2 py-1 text-xs border-2 border-black whitespace-nowrap ${
                                                        lead.status === 'pending' ? 'bg-yellow-400' :
                                                        lead.status === 'sent' ? 'bg-primary' : 'bg-blue-400 text-white'
                                                    }`}>
                                                        {lead.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {filteredLeads.length === 0 && (
                                    <div className="text-center p-10 opacity-50 font-black text-2xl">NO TARGETS FOUND</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            <style>{`
                .custom-scroll::-webkit-scrollbar { width: 8px; }
                .custom-scroll::-webkit-scrollbar-track { background: #fff; border-left: 4px solid #000; }
                .custom-scroll::-webkit-scrollbar-thumb { background: #000; }
                .custom-scroll::-webkit-scrollbar-thumb:hover { background: #00FF41; }
                
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(-10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
            `}</style>
        </div>
    );
}

Dashboard.layout = { breadcrumbs: [{ title: 'Nexus Dashboard', href: dashboard() }] };
