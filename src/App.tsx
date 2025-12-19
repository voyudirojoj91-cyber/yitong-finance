import React, { useState, useMemo, useEffect } from 'react';
import { 
  PieChart, Wallet, TrendingUp, TrendingDown, Plus, Search, Download, Filter, 
  ArrowUpRight, ArrowDownRight, CreditCard, Gamepad2, MoreHorizontal, Edit3, 
  Trash2, Save, RefreshCw, Calendar, X, FileSpreadsheet, Copy, Users, Headphones, 
  Share2, Cloud, Loader2, CheckCircle2, LogOut, Lock, Mail, User as UserIcon
} from 'lucide-react';

import { initializeApp } from 'firebase/app';
import { 
  getAuth, signInAnonymously, signInWithEmailAndPassword, signOut, 
  onAuthStateChanged 
} from 'firebase/auth';
// 关键修改：单独加一行 type 引用，专门用来修这个 bug
import type { User } from 'firebase/auth';
import { 
  getFirestore, collection, doc, addDoc, updateDoc, deleteDoc, 
  onSnapshot, setDoc
} from 'firebase/firestore';

// ⚠️⚠️⚠️ 替换这里！用您之前保存的 Firebase 真实配置覆盖下面这个对象 ⚠️⚠️⚠️
const firebaseConfig = {
  apiKey: "AIzaSyBs_fIZB85SUApaeCtrgqZ9MtCmilcnrZk",
  authDomain: "ytclub-de1d7.firebaseapp.com",
  projectId: "ytclub-de1d7",
  storageBucket: "ytclub-de1d7.firebasestorage.app",
  messagingSenderId: "587418435278",
  appId: "1:587418435278:web:91bf5f9b5b4ac8d2cd9a9f",
  measurementId: "G-V5FB8RM3CF"
};

// 初始化逻辑
let app, auth, db;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {
  console.error("Firebase 初始化失败", e);
}

const appId = 'yitong-prod'; 

// --- 以下是业务代码，无需修改 ---
const INCOME_CATEGORIES = ['王者荣耀', '和平精英', '英雄联盟', '无畏契约', '永劫无间', '三角洲', '语音情感', '礼物打赏', '冠名服务', '其他收入'];
const EXPENSE_CATEGORIES = ['陪陪分润', '推广佣金', '客服薪资', '平台手续费', '活动补贴', '退款赔付', '软件服务', '办公杂支'];
const PAYMENT_METHODS = ['微信支付', '支付宝', '银行卡', '平台钱包', '虚拟币'];

const CATEGORY_COLORS = {
  '王者荣耀': '#Eab308', '和平精英': '#10B981', '英雄联盟': '#0EA5E9', 
  '无畏契约': '#F43F5E', '永劫无间': '#A855F7', '三角洲': '#0891b2',   
  '语音情感': '#EC4899', '礼物打赏': '#F59E0B', '冠名服务': '#6366F1', 
  '陪陪分润': '#EF4444', '推广佣金': '#F97316', '客服薪资': '#3B82F6', 
  '退款赔付': '#64748B', '活动补贴': '#14B8A6', 
};

// 登录组件
const LoginPage = ({ onGuestLogin, onEmailLogin, loading }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState('email');

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="bg-white/10 backdrop-blur-xl border border-white/10 p-8 rounded-3xl shadow-2xl w-full max-w-md z-10">
        <div className="text-center mb-8">
          <div className="bg-gradient-to-br from-pink-500 to-indigo-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Headphones className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">易桐电竞</h1>
          <p className="text-slate-400 text-sm mt-2">财务管理系统</p>
        </div>
        {mode === 'email' ? (
          <form onSubmit={(e) => { e.preventDefault(); onEmailLogin(email, password); }} className="space-y-4">
            <input type="email" required className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 px-4 text-white placeholder:text-slate-500" placeholder="管理员邮箱" value={email} onChange={e => setEmail(e.target.value)} />
            <input type="password" required className="w-full bg-slate-800/50 border border-slate-700 rounded-xl py-3 px-4 text-white placeholder:text-slate-500" placeholder="密码" value={password} onChange={e => setPassword(e.target.value)} />
            <button type="submit" disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-xl mt-6 disabled:opacity-50">
              {loading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : '登录系统'}
            </button>
          </form>
        ) : (
          <div className="text-center py-4">
            <p className="text-slate-300 text-sm mb-6">访客模式数据仅存储在当前演示空间。</p>
            <button onClick={onGuestLogin} disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3.5 rounded-xl">
              {loading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : '进入演示模式'}
            </button>
          </div>
        )}
        <div className="mt-6 pt-6 border-t border-white/10 flex justify-center gap-4 text-sm">
          <button onClick={() => setMode('email')} className={`px-3 py-1 rounded ${mode === 'email' ? 'bg-white/10 text-white' : 'text-slate-500'}`}>账号登录</button>
          <button onClick={() => setMode('guest')} className={`px-3 py-1 rounded ${mode === 'guest' ? 'bg-white/10 text-white' : 'text-slate-500'}`}>访客试用</button>
        </div>
      </div>
    </div>
  );
};

// 主程序
export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [filterMode, setFilterMode] = useState('month'); 
  const [typeFilter, setTypeFilter] = useState('all'); 
  const [searchTerm, setSearchTerm] = useState('');
  
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState('offline');
  const [transactions, setTransactions] = useState([]);
  const [editingId, setEditingId] = useState(null);
  
  const [form, setForm] = useState({
    type: 'income', date: new Date().toISOString().split('T')[0], amount: '',
    category: INCOME_CATEGORIES[0], method: '微信支付', description: '', status: 'completed'
  });

  useEffect(() => {
    if (!auth) { setAuthLoading(false); return; }
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u); setAuthLoading(false);
      if (!u) setTransactions([]);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !db) return;
    setSyncStatus('syncing');
    const q = collection(db, 'artifacts', appId, 'users', user.uid, 'transactions');
    const unsub = onSnapshot(q, (snap) => {
      const data = [];
      snap.forEach(d => data.push({ id: d.id, ...d.data() }));
      data.sort((a, b) => (b.date > a.date ? 1 : -1));
      setTransactions(data);
      setSyncStatus('synced');
    }, (err) => { console.error(err); setSyncStatus('offline'); });
    return () => unsub();
  }, [user]);

  const handleGuestLogin = async () => {
    setLoginLoading(true);
    try { await signInAnonymously(auth); } catch (e) { alert("登录失败"); } finally { setLoginLoading(false); }
  };
  const handleEmailLogin = async (e, p) => {
    setLoginLoading(true);
    try { await signInWithEmailAndPassword(auth, e, p); } catch (e) { alert("登录失败: " + e.message); } finally { setLoginLoading(false); }
  };
  const handleLogout = () => signOut(auth);

  const handleSave = async () => {
    if (!form.amount || !form.description) return alert('请填写完整');
    setSyncStatus('syncing');
    const payload = { ...form, amount: Number(form.amount), createdAt: Date.now() };
    try {
      const colRef = collection(db, 'artifacts', appId, 'users', user.uid, 'transactions');
      if (editingId) await updateDoc(doc(colRef, editingId), payload);
      else await addDoc(colRef, payload);
      setIsModalOpen(false); setEditingId(null); setForm({ ...form, amount: '', description: '' });
    } catch (e) { alert("保存失败"); setSyncStatus('offline'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('确认删除？')) return;
    setSyncStatus('syncing');
    try { await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transactions', id)); } catch (e) { alert("删除失败"); }
  };

  const handleDuplicate = (t) => {
    const { id, ...rest } = t;
    setForm({ ...rest, date: new Date().toISOString().split('T')[0], description: rest.description + ' (复制)' });
    setEditingId(null); setIsModalOpen(true);
  };

  const filteredData = useMemo(() => transactions.filter(t => t.date.startsWith(currentMonth) && (typeFilter === 'all' || t.type === typeFilter) && (t.description.includes(searchTerm) || t.category.includes(searchTerm))), [transactions, currentMonth, typeFilter, searchTerm]);
  const stats = useMemo(() => {
    const mData = transactions.filter(t => t.date.startsWith(currentMonth));
    const inc = mData.filter(t => t.type === 'income').reduce((a,c) => a + Number(c.amount), 0);
    const exp = mData.filter(t => t.type === 'expense').reduce((a,c) => a + Number(c.amount), 0);
    return { income: inc, expense: exp, balance: inc - exp, profitRate: inc > 0 ? ((inc-exp)/inc*100).toFixed(1) : '0', count: mData.filter(t => t.type === 'income').length };
  }, [transactions, currentMonth]);
  const incomeChart = useMemo(() => {
    const map = new Map();
    filteredData.filter(t => t.type === 'income').forEach(t => map.set(t.category, (map.get(t.category)||0) + Number(t.amount)));
    return Array.from(map.entries()).map(([name, value]) => ({name, value})).sort((a,b) => b.value - a.value);
  }, [filteredData]);
  const formatMoney = (n) => new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }).format(n);

  if (authLoading) return <div className="h-screen flex items-center justify-center bg-slate-900 text-white">加载中...</div>;
  if (!user) return <LoginPage onGuestLogin={handleGuestLogin} onEmailLogin={handleEmailLogin} loading={loginLoading} />;

  return (
    <div className="flex h-screen bg-[#F1F5F9] text-slate-800 font-sans selection:bg-indigo-100">
      <aside className="w-64 bg-slate-900 text-white flex-shrink-0 flex flex-col hidden md:flex shadow-2xl z-20">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800/50">
          <div className="bg-gradient-to-br from-pink-500 to-indigo-600 p-2.5 rounded-xl"><Headphones className="text-white w-6 h-6" /></div>
          <div><span className="font-bold text-lg block">易桐电竞</span><span className="text-xs text-slate-400">管理后台</span></div>
        </div>
        <nav className="flex-1 px-4 space-y-2 mt-6">
          <button onClick={() => setActiveTab('dashboard')} className={`flex items-center gap-3 w-full px-4 py-3.5 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><PieChart className="w-5 h-5"/> 营收概览</button>
          <button onClick={() => setActiveTab('transactions')} className={`flex items-center gap-3 w-full px-4 py-3.5 rounded-xl transition-all ${activeTab === 'transactions' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}><CreditCard className="w-5 h-5"/> 账目明细</button>
        </nav>
        <div className="p-4 border-t border-slate-700">
           <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
             <span className="truncate max-w-[120px]">{user.isAnonymous ? '访客' : user.email}</span>
             <button onClick={handleLogout}><LogOut className="w-4 h-4 hover:text-white"/></button>
           </div>
           <div className="flex items-center gap-2 text-xs text-emerald-400"><CheckCircle2 className="w-3 h-3"/> {syncStatus === 'synced' ? '已同步' : '同步中...'}</div>
        </div>
      </aside>
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6">
           <h2 className="text-xl font-bold hidden md:block">{activeTab === 'dashboard' ? '营收看板' : '流水明细'}</h2>
           <div className="flex items-center gap-3 md:gap-4 w-full md:w-auto justify-end">
             <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="text" placeholder="搜索..." className="pl-9 pr-4 py-2 bg-slate-50 border rounded-lg text-sm w-32 md:w-48" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
             </div>
             <input type="month" value={currentMonth} onChange={e => setCurrentMonth(e.target.value)} className="border rounded px-2 py-2 text-sm bg-slate-50" />
             <button onClick={() => { setIsModalOpen(true); setEditingId(null); setForm({...form, amount: '', description: ''}); }} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 hover:bg-indigo-700"><Plus className="w-4 h-4"/> <span className="hidden md:inline">记一单</span></button>
           </div>
        </header>
        <div className="flex-1 overflow-auto p-6">
           {activeTab === 'dashboard' && (
             <div className="space-y-6">
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200"><p className="text-slate-500 text-sm">本月营收</p><p className="text-2xl font-bold text-slate-800">{formatMoney(stats.income)}</p></div>
                  <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200"><p className="text-slate-500 text-sm">本月支出</p><p className="text-2xl font-bold text-slate-800">{formatMoney(stats.expense)}</p></div>
                  <div className="bg-indigo-600 p-6 rounded-xl shadow-lg text-white"><p className="text-indigo-200 text-sm">净利润</p><p className="text-2xl font-bold">{formatMoney(stats.balance)}</p></div>
               </div>
               <div className="bg-white p-6 rounded-xl border border-slate-200">
                 <h3 className="font-bold mb-4 text-slate-700">业务构成 (Top Games)</h3>
                 <div className="space-y-3">
                   {incomeChart.slice(0,5).map((item, idx) => (
                     <div key={idx} className="flex items-center justify-between text-sm">
                       <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{backgroundColor: CATEGORY_COLORS[item.name]||'gray'}}></div><span>{item.name}</span></div>
                       <span className="font-bold">{formatMoney(item.value)}</span>
                     </div>
                   ))}
                   {incomeChart.length===0 && <p className="text-slate-400 text-center py-4">暂无数据</p>}
                 </div>
               </div>
             </div>
           )}
           {activeTab === 'transactions' && (
             <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex gap-2 overflow-x-auto">
                  <button onClick={()=>setTypeFilter('all')} className={`px-3 py-1 rounded text-sm ${typeFilter==='all'?'bg-indigo-100 text-indigo-700':'text-slate-500 hover:bg-slate-50'}`}>全部</button>
                  <button onClick={()=>setTypeFilter('income')} className={`px-3 py-1 rounded text-sm ${typeFilter==='income'?'bg-emerald-100 text-emerald-700':'text-slate-500 hover:bg-slate-50'}`}>只看收入</button>
                  <button onClick={()=>setTypeFilter('expense')} className={`px-3 py-1 rounded text-sm ${typeFilter==='expense'?'bg-rose-100 text-rose-700':'text-slate-500 hover:bg-slate-50'}`}>只看支出</button>
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr><th className="p-4">日期</th><th className="p-4">项目</th><th className="p-4">摘要</th><th className="p-4 text-right">金额</th><th className="p-4 text-center">操作</th></tr>
                  </thead>
                  <tbody>
                    {filteredData.map(t => (
                      <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-4 whitespace-nowrap text-slate-600">{t.date}</td>
                        <td className="p-4"><span className="bg-slate-100 px-2 py-1 rounded text-xs text-slate-600 font-medium whitespace-nowrap">{t.category}</span></td>
                        <td className="p-4 text-slate-700 max-w-xs truncate">{t.description}</td>
                        <td className={`p-4 text-right font-bold ${t.type==='income'?'text-emerald-600':'text-slate-800'}`}>{t.type==='income'?'+':'-'}{t.amount}</td>
                        <td className="p-4 text-center flex justify-center gap-2">
                          <button onClick={() => handleDuplicate(t)} className="p-1 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded" title="复制"><Copy className="w-4 h-4"/></button>
                          <button onClick={() => { setForm(t); setEditingId(t.id); setIsModalOpen(true); }} className="p-1 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded"><Edit3 className="w-4 h-4"/></button>
                          <button onClick={() => handleDelete(t.id)} className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded"><Trash2 className="w-4 h-4"/></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredData.length === 0 && <div className="p-8 text-center text-slate-400">暂无记录</div>}
             </div>
           )}
        </div>
        {isModalOpen && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in duration-200">
               <div className="flex justify-between items-center"><h3 className="font-bold text-lg text-slate-800">{editingId ? '修改账目' : '记一单'}</h3><button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-slate-400"/></button></div>
               <div className="flex bg-slate-100 p-1 rounded-xl">
                 {['income', 'expense'].map(t => (
                   <button key={t} onClick={() => setForm({...form, type: t, category: (t==='income'?INCOME_CATEGORIES:EXPENSE_CATEGORIES)[0]})} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${form.type === t ? 'bg-white shadow text-indigo-600' : 'text-slate-500'}`}>{t==='income'?'收入':'支出'}</button>
                 ))}
               </div>
               <div><label className="text-xs font-bold text-slate-500 mb-1 block">金额</label><input type="number" placeholder="0.00" className="w-full border border-slate-200 rounded-xl p-3 text-2xl font-bold outline-none focus:ring-2 focus:ring-indigo-500" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} autoFocus /></div>
               <div className="grid grid-cols-2 gap-4">
                 <div><label className="text-xs font-bold text-slate-500 mb-1 block">分类</label><select className="w-full border border-slate-200 rounded-xl p-2.5 text-sm bg-white outline-none" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>{(form.type==='income'?INCOME_CATEGORIES:EXPENSE_CATEGORIES).map(c=><option key={c}>{c}</option>)}</select></div>
                 <div><label className="text-xs font-bold text-slate-500 mb-1 block">日期</label><input type="date" className="w-full border border-slate-200 rounded-xl p-2.5 text-sm bg-white outline-none" value={form.date} onChange={e => setForm({...form, date: e.target.value})} /></div>
               </div>
               <div><label className="text-xs font-bold text-slate-500 mb-1 block">摘要</label><input type="text" placeholder="例如：老板点单..." className="w-full border border-slate-200 rounded-xl p-3 text-sm outline-none focus:border-indigo-500" value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></div>
               <button onClick={handleSave} className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 transition-transform active:scale-[0.98]">保存记录</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}