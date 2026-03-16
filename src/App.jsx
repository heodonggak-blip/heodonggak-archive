import React, { useState, useEffect } from 'react';
import { BookOpen, User, Mail, ChevronRight, Globe, ArrowLeft, PenTool, Trash2, Plus, Save } from 'lucide-react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithCustomToken, signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';

// ----------------------------------------------------------------------
// 1. Firebase Initial Setup (여기에 복사하신 코드를 붙여넣으세요!)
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

// ----------------------------------------------------------------------
// 2. Initial Sample Data (초기 세팅용 샘플 데이터)
// ----------------------------------------------------------------------
const INITIAL_MOCK_ARTICLES = [
  {
    title: "The Shifting Sands of the US-South Korea Alliance in a Multipolar World",
    koreanTitle: "다극화 세계 속 한미동맹의 지형 변화",
    date: "2023. 11. 15",
    category: "Security",
    summary: "As the geopolitical landscape of East Asia undergoes rapid transformation, the traditional contours of the US-South Korea alliance are being tested...",
    content: "한반도를 둘러싼 지정학적 환경이 급변함에 따라, 전통적인 한미동맹의 형태가 새로운 시험대에 오르고 있습니다. 특히 미중 패권 경쟁이 심화되는 가운데 한국의 전략적 모호성과 명확성 사이의 딜레마를 분석합니다.\n\n동맹의 억지력 유지와 경제 안보라는 두 가지 목표를 어떻게 조화시킬 것인가에 대한 깊은 논의가 필요합니다."
  },
  {
    title: "Economic Statecraft and Supply Chain Resilience in East Asia",
    koreanTitle: "동아시아의 경제적 국가교란술과 공급망 복원력",
    date: "2023. 08. 22",
    category: "Economy",
    summary: "Analyzing how economic interdependence is increasingly being weaponized in the Asia-Pacific region, and what it means for middle powers...",
    content: "아시아 태평양 지역에서 경제적 상호의존성이 점차 무기화되는 양상과, 이것이 한국과 같은 중견국에게 가지는 함의를 분석합니다.\n\n글로벌 공급망의 재편 과정에서 반도체, 배터리 등 핵심 산업의 보호와 다변화 전략이 중견국의 새로운 안보 의제로 부상하고 있습니다."
  },
  {
    title: "Japan's Defense Normalization: A New Era for Regional Balance?",
    koreanTitle: "일본의 방위 정상화: 지역 균형의 새로운 시대인가?",
    date: "2023. 04. 10",
    category: "Foreign Policy",
    summary: "Examining the implications of Japan's recent defense white papers and budget increases on the security architecture of Northeast Asia...",
    content: "최근 일본의 방위백서와 방위비 증액이 동북아시아 안보 지형에 미치는 영향을 다각도로 검토합니다.\n\n한미일 3국 협력의 관점에서 일본의 방위력 증강이 가지는 기회와 위협 요인을 동시에 조명하며, 이에 대한 한국의 전략적 대응 방안을 제언합니다."
  }
];

export default function App() {
  const [user, setUser] = useState(null);
  const [articles, setArticles] = useState([]);
  const [currentView, setCurrentView] = useState('home'); // 'home', 'articles', 'about', 'article-detail', 'editor'
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  
  // 기능 확장을 위한 편집 모드 상태
  const [editMode, setEditMode] = useState(false);
  const [editingArticle, setEditingArticle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const categories = ['All', 'Security', 'Economy', 'Foreign Policy'];

  // ----------------------------------------------------------------------
  // 3. Database Sync & Auth (데이터베이스 연동)
  // ----------------------------------------------------------------------
  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    setIsLoading(true);
    const articlesRef = collection(db, 'artifacts', appId, 'public', 'data', 'articles');
    
    const unsubscribe = onSnapshot(articlesRef, (snapshot) => {
      const loadedArticles = snapshot.docs.map(doc => ({
        id: doc.id, ...doc.data()
      }));
      
      // 날짜순 내림차순 정렬
      loadedArticles.sort((a, b) => {
        const dateA = a.date || "";
        const dateB = b.date || "";
        return dateB.localeCompare(dateA);
      });
      
      setArticles(loadedArticles);
      setIsLoading(false);
    }, (error) => {
      console.error("Firestore error:", error);
      setIsLoading(false);
    });
    
    return () => unsubscribe();
  }, [user]);

  // ----------------------------------------------------------------------
  // 4. Handlers (기능 제어 함수)
  // ----------------------------------------------------------------------
  const handleReadMore = (article) => {
    setSelectedArticle(article);
    setCurrentView('article-detail');
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation(); // 카드 클릭 이벤트 방지
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'articles', id));
      if (selectedArticle?.id === id) {
        setCurrentView('articles');
        setSelectedArticle(null);
      }
    } catch(err) {
      console.error("Delete error:", err);
    }
  };

  const handleSeedData = async () => {
    const articlesRef = collection(db, 'artifacts', appId, 'public', 'data', 'articles');
    for (const a of INITIAL_MOCK_ARTICLES) {
      await addDoc(articlesRef, a);
    }
  };

  const filteredArticles = activeCategory === 'All' 
    ? articles 
    : articles.filter(a => a.category === activeCategory);

  // ----------------------------------------------------------------------
  // 5. Components (화면 구성)
  // ----------------------------------------------------------------------
  const Navigation = () => (
    <nav className="border-b border-slate-200 bg-white sticky top-0 z-10 shadow-sm">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div 
            className="flex items-center cursor-pointer"
            onClick={() => setCurrentView('home')}
          >
            <Globe className="h-6 w-6 text-slate-800 mr-2" />
            <span className="font-serif text-xl font-bold text-slate-900 tracking-tight">Donggak Heo Archive</span>
          </div>
          <div className="flex items-center">
            <div className="hidden sm:flex space-x-8 mr-6">
              <button onClick={() => setCurrentView('home')} className={`text-sm font-medium ${currentView === 'home' ? 'text-blue-600' : 'text-slate-600 hover:text-slate-900'}`}>홈</button>
              <button onClick={() => setCurrentView('articles')} className={`text-sm font-medium ${currentView === 'articles' || currentView === 'article-detail' ? 'text-blue-600' : 'text-slate-600 hover:text-slate-900'}`}>아티클</button>
              <button onClick={() => setCurrentView('about')} className={`text-sm font-medium ${currentView === 'about' ? 'text-blue-600' : 'text-slate-600 hover:text-slate-900'}`}>소개</button>
            </div>
            {/* 편집 모드 토글 버튼 */}
            {user && (
              <button
                onClick={() => setEditMode(!editMode)}
                className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors border ${
                  editMode ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {editMode ? '편집 모드 ON' : '편집 모드 OFF'}
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );

  const HomeView = () => (
    <div className="animate-in fade-in duration-500">
      <div className="bg-slate-50 py-24 px-4 sm:px-6 lg:px-8 border-b border-slate-200">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-serif font-bold text-slate-900 leading-tight mb-6">
            Insights on East Asian <br />Security & Diplomacy
          </h1>
          <p className="text-lg text-slate-600 mb-10 leading-relaxed">
            동아시아 정치, 외교, 안보에 대한 심층적인 분석을 제공합니다. <br className="hidden sm:block"/>
            깊이 있는 지정학적 통찰과 연구 노트를 공유하는 개인 아카이브입니다.
          </p>
          <div className="flex justify-center space-x-4">
            <button 
              onClick={() => setCurrentView('articles')}
              className="px-6 py-3 bg-slate-900 text-white font-medium rounded-md hover:bg-slate-800 transition-colors flex items-center shadow-sm"
            >
              <BookOpen className="w-4 h-4 mr-2" />
              아티클 읽기
            </button>
            <button 
              onClick={() => setCurrentView('about')}
              className="px-6 py-3 bg-white text-slate-900 font-medium rounded-md border border-slate-300 hover:bg-slate-50 transition-colors flex items-center shadow-sm"
            >
              <User className="w-4 h-4 mr-2" />
              연구자 소개
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto py-16 px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-serif font-bold text-slate-900 mb-8 flex items-center">
          최근 아티클 <ChevronRight className="w-5 h-5 ml-1 text-slate-400" />
        </h2>
        
        {isLoading ? (
          <div className="text-center py-10 text-slate-500">데이터를 불러오는 중입니다...</div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {articles.slice(0, 3).map(article => (
              <div key={article.id} className="group cursor-pointer flex flex-col h-full bg-white rounded-lg border border-slate-200 overflow-hidden hover:shadow-xl transition-all" onClick={() => handleReadMore(article)}>
                <div className="p-6 flex-grow">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-1 rounded">
                      {article.category}
                    </span>
                    <span className="text-xs text-slate-500">{article.date}</span>
                  </div>
                  <h3 className="text-xl font-bold font-serif text-slate-900 mb-2 group-hover:text-blue-700 transition-colors">
                    {article.title}
                  </h3>
                  <h4 className="text-sm font-medium text-slate-600 mb-4 line-clamp-1">
                    {article.koreanTitle}
                  </h4>
                  <p className="text-slate-600 text-sm leading-relaxed line-clamp-3">
                    {article.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const ArticlesView = () => (
    <div className="max-w-5xl mx-auto py-12 px-4 sm:px-6 lg:px-8 animate-in fade-in duration-300">
      <div className="mb-10 flex flex-col sm:flex-row justify-between items-start sm:items-end">
        <div>
          <h1 className="text-4xl font-serif font-bold text-slate-900 mb-4">아티클 아카이브</h1>
          <p className="text-lg text-slate-600">외교 안보 및 국제 관계에 대한 심층 분석 글 모음입니다.</p>
        </div>
        {editMode && (
          <button 
            onClick={() => { setEditingArticle(null); setCurrentView('editor'); }} 
            className="mt-4 sm:mt-0 flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 mr-1" /> 새 아티클 작성
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2 mb-10 pb-6 border-b border-slate-200">
        {categories.map(category => (
          <button
            key={category}
            onClick={() => setActiveCategory(category)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              activeCategory === category 
                ? 'bg-slate-900 text-white' 
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {articles.length === 0 && !isLoading && (
        <div className="text-center py-16 bg-slate-50 border border-dashed border-slate-300 rounded-lg">
          <p className="text-slate-600 mb-4">아직 작성된 아티클이 없습니다.</p>
          {editMode && (
             <button onClick={handleSeedData} className="px-4 py-2 bg-slate-900 text-white rounded text-sm font-medium">샘플 데이터 불러오기</button>
          )}
        </div>
      )}

      <div className="space-y-10">
        {filteredArticles.map(article => (
          <div key={article.id} className="flex flex-col md:flex-row gap-6 items-start group relative p-4 -ml-4 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => handleReadMore(article)}>
            <div className="md:w-1/4 pt-1">
              <span className="text-sm text-slate-500 block mb-1">{article.date}</span>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 bg-blue-50 inline-block px-2 py-1 rounded">
                {article.category}
              </span>
            </div>
            <div className="md:w-3/4">
              <h2 className="text-2xl font-serif font-bold text-slate-900 mb-2 group-hover:text-blue-700 transition-colors">
                {article.title}
              </h2>
              <h3 className="text-base font-medium text-slate-700 mb-3">
                {article.koreanTitle}
              </h3>
              <p className="text-slate-600 leading-relaxed mb-4">
                {article.summary}
              </p>
              
              <div className="flex justify-between items-center">
                <span className="text-blue-600 font-medium text-sm inline-flex items-center group-hover:underline">
                  원문 읽기 <ChevronRight className="w-4 h-4 ml-1" />
                </span>
                
                {editMode && (
                  <div className="flex space-x-3">
                    <button onClick={(e) => { e.stopPropagation(); setEditingArticle(article); setCurrentView('editor'); }} className="text-slate-500 hover:text-blue-600 flex items-center text-sm px-2 py-1 rounded bg-white border border-slate-200 shadow-sm">
                      <PenTool className="w-3 h-3 mr-1"/> 수정
                    </button>
                    <button onClick={(e) => handleDelete(article.id, e)} className="text-slate-500 hover:text-red-600 flex items-center text-sm px-2 py-1 rounded bg-white border border-slate-200 shadow-sm">
                      <Trash2 className="w-3 h-3 mr-1"/> 삭제
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const ArticleDetailView = () => (
    <div className="max-w-3xl mx-auto py-12 px-4 sm:px-6 lg:px-8 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center mb-8">
        <button 
          onClick={() => setCurrentView('articles')}
          className="flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> 목록으로 돌아가기
        </button>
        
        {editMode && (
          <div className="flex space-x-2">
            <button onClick={() => { setEditingArticle(selectedArticle); setCurrentView('editor'); }} className="text-sm font-medium text-slate-600 hover:text-blue-600 flex items-center bg-slate-100 px-3 py-1.5 rounded">
              <PenTool className="w-4 h-4 mr-1"/> 이 글 수정하기
            </button>
          </div>
        )}
      </div>

      <article>
        <header className="mb-12 pb-10 border-b border-slate-200 text-center">
          <div className="flex justify-center items-center space-x-3 mb-6">
            <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-widest rounded-full">
              {selectedArticle.category}
            </span>
            <span className="text-slate-500 text-sm">{selectedArticle.date}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900 mb-6 leading-tight">
            {selectedArticle.title}
          </h1>
          <h2 className="text-xl text-slate-600 font-medium bg-slate-50 inline-block px-4 py-2 rounded-lg">
            {selectedArticle.koreanTitle}
          </h2>
        </header>

        <div className="prose prose-lg prose-slate max-w-none font-serif leading-loose text-slate-800 whitespace-pre-line">
          {selectedArticle.content}
        </div>
        
        <div className="mt-16 pt-8 border-t border-slate-200 flex justify-between items-center">
          <p className="text-slate-500 text-sm">작성자: Donggak Heo (허동각)</p>
          <button className="text-blue-600 hover:underline text-sm font-medium flex items-center">
             이 글 공유하기
          </button>
        </div>
      </article>
    </div>
  );

  const AboutView = () => (
    <div className="max-w-3xl mx-auto py-16 px-4 sm:px-6 animate-in fade-in duration-500">
      <h1 className="text-4xl font-serif font-bold text-slate-900 mb-8">연구자 소개</h1>
      
      <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm mb-10">
        <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6 text-center sm:text-left">
          <div className="w-28 h-28 bg-slate-100 rounded-full flex items-center justify-center flex-shrink-0 border border-slate-200 shadow-inner">
            <User className="w-12 h-12 text-slate-400" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Donggak Heo <span className="text-xl font-normal text-slate-500 ml-1">(허동각)</span></h2>
            <p className="text-blue-600 font-medium mb-4">Independent Researcher / Analyst</p>
            <p className="text-slate-700 leading-relaxed text-lg font-serif">
              Donggak Heo holds a Master in International Relations from Durham University and a Bachelor's degree in Philosophy from Korea University. His research primarily focuses on the evolving South Korea-US alliance, Indo-Pacific security dynamics, and defence industrial strategies.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-8 text-slate-800">
        <section>
          <h3 className="text-xl font-bold font-serif mb-4 flex items-center">
            <BookOpen className="w-5 h-5 mr-2 text-slate-500"/> Research Interests
          </h3>
          <ul className="list-disc list-inside space-y-3 text-slate-600 ml-1 text-lg">
            <li>Evolving South Korea-US Alliance (한미동맹의 진화)</li>
            <li>Indo-Pacific Security Dynamics (인도-태평양 안보 역학)</li>
            <li>Defence Industrial Strategies (방위산업 전략)</li>
          </ul>
        </section>

        <section className="pt-8 border-t border-slate-100">
          <h3 className="text-xl font-bold font-serif mb-4 flex items-center">
            <Mail className="w-5 h-5 mr-2 text-slate-500"/> Contact & Connect
          </h3>
          <p className="text-slate-600 mb-4">
            기고 제안, 학술적 토론, 또는 네트워킹을 위한 연락은 언제나 환영합니다.
          </p>
          <div className="flex flex-col space-y-3">
            <a href="mailto:your.email@example.com" className="text-blue-600 hover:underline font-medium flex items-center">
              your.email@example.com
            </a>
            <a href="#" className="text-blue-600 hover:underline font-medium flex items-center">
              LinkedIn Profile
            </a>
          </div>
        </section>
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // 6. Editor View (글쓰기 폼)
  // ----------------------------------------------------------------------
  const EditorView = () => {
    const [formData, setFormData] = useState(
      editingArticle || {
        title: '', koreanTitle: '', date: new Date().toISOString().split('T')[0].replace(/-/g, '. '), category: 'Security', summary: '', content: ''
      }
    );

    const handleChange = (e) => {
      const { name, value } = e.target;
      setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async (e) => {
      e.preventDefault();
      try {
        if (formData.id) {
          const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'articles', formData.id);
          const { id, ...updateData } = formData;
          await updateDoc(docRef, updateData);
        } else {
          const collRef = collection(db, 'artifacts', appId, 'public', 'data', 'articles');
          await addDoc(collRef, formData);
        }
        setCurrentView('articles');
        setEditingArticle(null);
      } catch (err) {
        console.error("Save error", err);
      }
    };

    return (
      <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 animate-in fade-in duration-300">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-serif font-bold text-slate-900 flex items-center">
            <PenTool className="w-6 h-6 mr-3 text-blue-600" />
            {formData.id ? '아티클 수정' : '새 아티클 작성'}
          </h1>
          <button onClick={() => setCurrentView('articles')} className="text-slate-500 hover:text-slate-900 font-medium px-4 py-2">
            작성 취소
          </button>
        </div>
        
        <form onSubmit={handleSave} className="space-y-6 bg-slate-50 p-6 sm:p-8 rounded-xl border border-slate-200 shadow-inner">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">영문 제목 (English Title)</label>
              <input required type="text" name="title" value={formData.title} onChange={handleChange} placeholder="e.g. The Shifting Sands of..." className="w-full border border-slate-300 rounded-md px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm bg-white" />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">국문 제목 (Korean Title)</label>
              <input required type="text" name="koreanTitle" value={formData.koreanTitle} onChange={handleChange} placeholder="e.g. 다극화 세계 속..." className="w-full border border-slate-300 rounded-md px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm bg-white" />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">카테고리</label>
              <select name="category" value={formData.category} onChange={handleChange} className="w-full border border-slate-300 rounded-md px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm bg-white cursor-pointer">
                {categories.filter(c => c !== 'All').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">게시 날짜</label>
              <input required type="text" name="date" value={formData.date} onChange={handleChange} placeholder="YYYY. MM. DD" className="w-full border border-slate-300 rounded-md px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm bg-white" />
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">요약 (Summary - 목록에 표시됨)</label>
            <textarea required name="summary" value={formData.summary} onChange={handleChange} rows="2" placeholder="아티클의 핵심 내용을 1~2문장으로 요약해주세요." className="w-full border border-slate-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm bg-white"></textarea>
          </div>
          
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">본문 (Content)</label>
            <textarea required name="content" value={formData.content} onChange={handleChange} rows="15" placeholder="전체 내용을 입력해주세요. (줄바꿈이 그대로 반영됩니다.)" className="w-full border border-slate-300 rounded-md px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm bg-white font-serif leading-relaxed text-slate-800"></textarea>
          </div>
          
          <div className="flex justify-end pt-6">
            <button type="submit" className="flex items-center px-8 py-3 bg-blue-600 text-white font-bold rounded-md hover:bg-blue-700 transition-colors shadow-md">
              <Save className="w-5 h-5 mr-2" />
              아티클 저장 및 발행
            </button>
          </div>
        </form>
      </div>
    )
  };

  const Footer = () => (
    <footer className="bg-slate-900 text-slate-400 py-8 mt-auto">
      <div className="max-w-5xl mx-auto px-4 text-center text-sm">
        <p>© 2026 Donggak Heo Archive. All rights reserved.</p>
        <p className="mt-2">Independent analysis on East Asian affairs and foreign policy.</p>
      </div>
    </footer>
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Navigation />
      <main className="flex-grow flex flex-col relative">
        {currentView === 'home' && <HomeView />}
        {currentView === 'articles' && <ArticlesView />}
        {currentView === 'article-detail' && selectedArticle && <ArticleDetailView />}
        {currentView === 'about' && <AboutView />}
        {currentView === 'editor' && <EditorView />}
      </main>
      <Footer />
    </div>
  );
}