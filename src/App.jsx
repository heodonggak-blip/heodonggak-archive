import React, { useState, useEffect } from 'react';
import { BookOpen, User, Mail, ChevronRight, Globe, ArrowLeft, PenTool, Trash2, Plus, Save, ExternalLink } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';

// ----------------------------------------------------------------------
// 1. Firebase 설정 (동각 님의 열쇠를 여기에 붙여넣으세요)
// ----------------------------------------------------------------------
const firebaseConfig = {
  apiKey: "AIzaSyCgNnexOxYcxmkhPPU9JVWxcvRpZa649KY",
  authDomain: "heodonggak-archive.firebaseapp.com",
  projectId: "heodonggak-archive",
  storageBucket: "heodonggak-archive.firebasestorage.app",
  messagingSenderId: "569338553044",
  appId: "1:569338553044:web:78092bac028110e7cb9141"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = 'heo-archive-public';

export default function App() {
  const [user, setUser] = useState(null);
  const [articles, setArticles] = useState([]);
  const [currentView, setCurrentView] = useState('home'); 
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [editMode, setEditMode] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const categories = ['All', 'Security', 'Economy', 'Foreign Policy'];

  useEffect(() => {
    signInAnonymously(auth).catch(err => console.error(err));
    onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!user) return;
    const articlesRef = collection(db, 'artifacts', appId, 'public', 'data', 'articles');
    const unsubscribe = onSnapshot(articlesRef, (snapshot) => {
      const loaded = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      loaded.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      setArticles(loaded);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  const handleReadMore = (article) => {
    setSelectedArticle(article);
    setCurrentView('article-detail');
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if(window.confirm("정말로 이 글을 삭제하시겠습니까?")) {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'articles', id));
    }
  };

  // --- Components ---
  const Navigation = () => (
    <nav className="border-b border-slate-200 bg-white sticky top-0 z-10 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center cursor-pointer" onClick={() => setCurrentView('home')}>
            <Globe className="h-6 w-6 text-slate-800 mr-2" />
            <span className="font-serif text-xl font-bold text-slate-900">Donggak Heo Archive</span>
          </div>
          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex space-x-6 mr-4">
              <button onClick={() => setCurrentView('home')} className="text-sm font-medium text-slate-600">홈</button>
              <button onClick={() => setCurrentView('articles')} className="text-sm font-medium text-slate-600">아티클</button>
              <button onClick={() => setCurrentView('about')} className="text-sm font-medium text-slate-600">소개</button>
            </div>
            <button
              onClick={() => setEditMode(!editMode)}
              className={`text-xs px-3 py-1.5 rounded-full font-medium border ${editMode ? 'bg-slate-900 text-white' : 'bg-white text-slate-600'}`}
            >
              {editMode ? '편집 모드 ON' : '편집 모드 OFF'}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );

  const HomeView = () => (
    <div className="animate-in fade-in duration-500">
      <div className="bg-slate-50 py-20 px-4 text-center border-b border-slate-200">
        <h1 className="text-4xl font-serif font-bold text-slate-900 mb-6">Insights on East Asian Security</h1>
        <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8">동아시아 지정학, 외교, 안보에 대한 심층 분석 아카이브입니다.</p>
        <div className="flex justify-center space-x-4">
          <button onClick={() => setCurrentView('articles')} className="px-6 py-2 bg-slate-900 text-white rounded-md">아티클 보기</button>
          <button onClick={() => setCurrentView('about')} className="px-6 py-2 bg-white border border-slate-300 rounded-md">연구자 소개</button>
        </div>
      </div>
    </div>
  );

  const ArticlesView = () => (
    <div className="max-w-5xl mx-auto py-12 px-4">
      <div className="flex justify-between items-end mb-8">
        <h1 className="text-3xl font-serif font-bold">아티클 아카이브</h1>
        {editMode && (
          <button onClick={() => { setEditingArticle(null); setCurrentView('editor'); }} className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm flex items-center">
            <Plus className="w-4 h-4 mr-1" /> 새 글 작성
          </button>
        )}
      </div>
      <div className="space-y-8">
        {articles.map(article => (
          <div key={article.id} className="border-b border-slate-100 pb-8 cursor-pointer group" onClick={() => handleReadMore(article)}>
            <div className="flex justify-between items-start">
              <div>
                <span className="text-sm text-blue-600 font-bold uppercase tracking-wider">{article.category}</span>
                <h2 className="text-2xl font-serif font-bold mt-2 group-hover:text-blue-700">{article.title}</h2>
                <p className="text-slate-600 mt-2">{article.summary}</p>
              </div>
              {editMode && (
                <div className="flex space-x-2">
                  <button onClick={(e) => { e.stopPropagation(); setEditingArticle(article); setCurrentView('editor'); }} className="p-2 bg-slate-100 rounded hover:bg-slate-200"><PenTool className="w-4 h-4" /></button>
                  <button onClick={(e) => handleDelete(article.id, e)} className="p-2 bg-red-50 text-red-600 rounded hover:bg-red-100"><Trash2 className="w-4 h-4" /></button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const ArticleDetailView = () => (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <button onClick={() => setCurrentView('articles')} className="flex items-center text-slate-500 mb-8"><ArrowLeft className="w-4 h-4 mr-2" /> 목록으로</button>
      <h1 className="text-4xl font-serif font-bold mb-4">{selectedArticle.title}</h1>
      <div className="text-slate-500 mb-8 pb-8 border-b border-slate-200">{selectedArticle.date} | {selectedArticle.category}</div>
      <div className="prose prose-lg font-serif whitespace-pre-line leading-relaxed text-slate-800">{selectedArticle.content}</div>
    </div>
  );

  const AboutView = () => (
    <div className="max-w-3xl mx-auto py-16 px-4">
      <h1 className="text-3xl font-serif font-bold mb-8">연구자 소개</h1>
      <p className="text-lg leading-relaxed text-slate-700 font-serif">
        Donggak Heo holds a Master in International Relations from Durham University and a Bachelor's degree in Philosophy from Korea University. 
        His research primarily focuses on the evolving South Korea-US alliance, Indo-Pacific security dynamics, and defence industrial strategies.
      </p>
    </div>
  );

  const EditorView = () => {
    const [formData, setFormData] = useState(editingArticle || { title: '', date: new Date().toISOString().split('T')[0], category: 'Security', summary: '', content: '' });
    const handleSave = async (e) => {
      e.preventDefault();
      const ref = collection(db, 'artifacts', appId, 'public', 'data', 'articles');
      if (formData.id) {
        const {id, ...data} = formData;
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'articles', id), data);
      } else {
        await addDoc(ref, formData);
      }
      setCurrentView('articles');
    };
    return (
      <div className="max-w-4xl mx-auto py-12 px-4">
        <h1 className="text-2xl font-bold mb-8">글 작성/수정</h1>
        <form onSubmit={handleSave} className="space-y-4">
          <input className="w-full p-2 border rounded" placeholder="제목" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
          <input className="w-full p-2 border rounded" placeholder="날짜 (YYYY.MM.DD)" value={formData.date} onChange={e => setFormData({...formData, date: e.target.value})} />
          <select className="w-full p-2 border rounded" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}>
            {categories.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <textarea className="w-full p-2 border rounded" placeholder="요약" value={formData.summary} onChange={e => setFormData({...formData, summary: e.target.value})} />
          <textarea className="w-full p-2 border rounded h-64" placeholder="본문 내용" value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} />
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded font-bold">발행하기</button>
        </form>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navigation />
      <main className="flex-grow">
        {currentView === 'home' && <HomeView />}
        {currentView === 'articles' && <ArticlesView />}
        {currentView === 'article-detail' && <ArticleDetailView />}
        {currentView === 'about' && <AboutView />}
        {currentView === 'editor' && <EditorView />}
      </main>
      <footer className="py-8 text-center text-slate-400 text-sm border-t border-slate-100">© 2026 Donggak Heo Archive</footer>
    </div>
  );
}