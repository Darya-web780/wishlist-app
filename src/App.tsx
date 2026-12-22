import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Plus, Heart, Gift, CheckCircle2, Share2, UserPlus, Wallet,
  Edit3, Trash2, Check, X, ExternalLink, Image as ImageIcon,
  ChevronLeft, ChevronRight, Sparkles, User, Copy
} from 'lucide-react';

const supabase = createClient(
  'https://' + 'ewrsjlbenpnzdpvjfmlg' + '.supabase.co',
  'sb_publishable_ixGSTsVV8U-IqMd1ZM3NqA_5hndtDIZ'
);

type Wish = {
  id: string;
  owner_id: string;
  owner_name: string | null;
  list_type: 'private' | 'public' | 'both';
  title: string | null;
  description: string | null;
  where_to_buy: string | null;
  price: number | null;
  images: string[];
  is_fulfilled: boolean;
  is_booked: boolean;
};

function getTelegramUser() {
  const tg = (window as any).Telegram?.WebApp;
  if (tg?.initDataUnsafe?.user?.id) return tg.initDataUnsafe.user;
  try {
    const hash = window.location.hash.slice(1);
    const params = new URLSearchParams(hash);
    const raw = params.get('tgWebAppData');
    if (raw) {
      const userJson = new URLSearchParams(raw).get('user');
      if (userJson) return JSON.parse(userJson);
    }
  } catch {}
  return null;
}

export default function App() {
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [shareOwnerId, setShareOwnerId] = useState<string | null>(null);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'private' | 'public' | 'fulfilled'>('private');
  const [budget, setBudget] = useState('');
  const [showBudget, setShowBudget] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [tempName, setTempName] = useState('');
  const [tempSyncId, setTempSyncId] = useState('');
  const [selectedWish, setSelectedWish] = useState<Wish | null>(null);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editingWish, setEditingWish] = useState<Wish | null>(null);
  const [inPrivate, setInPrivate] = useState(true);
  const [inPublic, setInPublic] = useState(false);
  const [fTitle, setFTitle] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [fWhere, setFWhere] = useState('');
  const [fPrice, setFPrice] = useState('');
  const [existingImgs, setExistingImgs] = useState<string[]>([]);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    const sharedId = new URLSearchParams(window.location.search).get('share');
    if (sharedId) setShareOwnerId(sharedId);
    const tg = (window as any).Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      tg.setHeaderColor?.('#111114');
      tg.setBackgroundColor?.('#111114');
    }

    const resolveUser = () => {
      const savedName = localStorage.getItem('wishlist_user_name');
      const tgUser = getTelegramUser();
      if (tgUser?.id) {
        const tgId = String(tgUser.id);
        localStorage.setItem('wishlist_local_uid', tgId);
        setUserId(tgId);
        setUserName(savedName || tgUser.first_name || '');
        return true;
      }
      return false;
    };

    if (!resolveUser()) {
      let localId = localStorage.getItem('wishlist_local_uid');
      if (!localId) {
        localId = 'user_' + Math.random().toString(36).substring(2, 10);
        localStorage.setItem('wishlist_local_uid', localId);
      }
      setUserId(localId);
      setUserName(localStorage.getItem('wishlist_user_name') || '');
      const timer = setTimeout(resolveUser, 400);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (!userId && !shareOwnerId) return;
    loadWishes();
    const targetOwner = shareOwnerId || userId;
    const channel = supabase
      .channel('wishes_realtime_' + targetOwner)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wishes', filter: `owner_id=eq.${targetOwner}` }, loadWishes)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [userId, shareOwnerId]);

  async function loadWishes() {
    const targetOwner = shareOwnerId || userId;
    if (!targetOwner) return;
    let query = supabase.from('wishes').select('*').eq('owner_id', targetOwner).order('created_at', { ascending: false });
    if (shareOwnerId) query = query.in('list_type', ['public', 'both']).eq('is_fulfilled', false);
    const { data } = await query;
    if (data) setWishes(data);
    setLoading(false);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = tempName.trim();
    const cleanSync = tempSyncId.trim();
    setUserName(cleanName);
    localStorage.setItem('wishlist_user_name', cleanName);
    let activeId = userId;
    if (cleanSync && cleanSync !== userId) {
      localStorage.setItem('wishlist_local_uid', cleanSync);
      setUserId(cleanSync);
      activeId = cleanSync;
    }
    if (activeId) {
      await supabase.from('wishes').update({ owner_name: cleanName || null }).eq('owner_id', activeId);
    }
    setShowProfile(false);
    showToast('Профиль обновлён');
    loadWishes();
  }

  function openCreate() {
    setEditingWish(null);
    setInPrivate(tab !== 'public');
    setInPublic(tab === 'public');
    setFTitle(''); setFDesc(''); setFWhere(''); setFPrice('');
    setExistingImgs([]); setNewFiles([]);
    setShowForm(true);
  }

  function openEdit(w: Wish, e?: React.MouseEvent) {
    e?.stopPropagation();
    setEditingWish(w);
    setInPrivate(w.list_type === 'private' || w.list_type === 'both');
    setInPublic(w.list_type === 'public' || w.list_type === 'both');
    setFTitle(w.title || '');
    setFDesc(w.description || '');
    setFWhere(w.where_to_buy || '');
    setFPrice(w.price ? String(w.price) : '');
    setExistingImgs(w.images || []);
    setNewFiles([]);
    setSelectedWish(null);
    setShowForm(true);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    setNewFiles(prev => [...prev, ...files].slice(0, Math.max(0, 3 - existingImgs.length)));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!inPrivate && !inPublic) return showToast('Выбери хотя бы один список');
    setSaving(true);
    const uploadedUrls = [...existingImgs];
    for (const file of newFiles) {
      const ext = file.name.split('.').pop();
      const fileName = `${userId}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}.${ext}`;
      const { error } = await supabase.storage.from('wishes').upload(fileName, file);
      if (!error) uploadedUrls.push(supabase.storage.from('wishes').getPublicUrl(fileName).data.publicUrl);
    }
    const payload = {
      owner_id: userId,
      owner_name: userName || null,
      list_type: inPrivate && inPublic ? 'both' : inPublic ? 'public' : 'private',
      title: fTitle.trim() || null,
      description: fDesc.trim() || null,
      where_to_buy: fWhere.trim() || null,
      price: fPrice ? Number(fPrice) : null,
      images: uploadedUrls.slice(0, 3),
    };
    if (editingWish) {
      await supabase.from('wishes').update(payload).eq('id', editingWish.id);
      showToast('Желание обновлено');
    } else {
      await supabase.from('wishes').insert([payload]);
      showToast('Добавлено в вишлист');
    }
    setSaving(false);
    setShowForm(false);
    loadWishes();
  }

  async function toggleFulfilled(w: Wish, e?: React.MouseEvent) {
    e?.stopPropagation();
    await supabase.from('wishes').update({ is_fulfilled: !w.is_fulfilled }).eq('id', w.id);
    if (selectedWish?.id === w.id) setSelectedWish(null);
    showToast(!w.is_fulfilled ? 'Перенесено в Историю' : 'Возвращено в список');
    loadWishes();
  }

  async function deleteWish(id: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    if (!confirm('Удалить это желание?')) return;
    await supabase.from('wishes').delete().eq('id', id);
    if (selectedWish?.id === id) setSelectedWish(null);
    showToast('Удалено');
    loadWishes();
  }

  async function toggleBook(w: Wish, e?: React.MouseEvent) {
    e?.stopPropagation();
    const nextBooked = !w.is_booked;
    await supabase.from('wishes').update({ is_booked: nextBooked }).eq('id', w.id);
    setWishes(prev => prev.map(item => item.id === w.id ? { ...item, is_booked: nextBooked } : item));
    if (selectedWish?.id === w.id) setSelectedWish({ ...w, is_booked: nextBooked });
    showToast(nextBooked ? 'Подарок забронирован' : 'Бронь снята');
  }

  const copyShareLink = () => {
    navigator.clipboard?.writeText(`${window.location.origin}${window.location.pathname}?share=${userId}`);
    showToast('Ссылка на «Общий» вишлист скопирована');
  };

  const copyAppLink = () => {
    navigator.clipboard?.writeText(`${window.location.origin}${window.location.pathname}`);
    showToast('Ссылка для друзей скопирована');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111114] flex items-center justify-center">
        <div className="w-9 h-9 rounded-full border-2 border-[#FF4D00] border-t-transparent animate-spin" />
      </div>
    );
  }

  const visibleWishes = wishes.filter(w => {
    if (shareOwnerId) return true;
    if (tab === 'fulfilled') return w.is_fulfilled;
    if (w.is_fulfilled) return false;
    const inTab = tab === 'private' ? (w.list_type === 'private' || w.list_type === 'both') : (w.list_type === 'public' || w.list_type === 'both');
    if (!inTab) return false;
    if (budget && Number(budget) > 0) return w.price !== null && w.price <= Number(budget);
    return true;
  });

  const isUrl = (str: string) => /^https?:\/\//i.test(str.trim());

  return (
    <div className="min-h-screen bg-[#111114] text-white pb-28 max-w-md mx-auto relative">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#23232A] border border-[#FF4D00]/40 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-xl">
          {toast}
        </div>
      )}

      <div className="px-4 pt-5 pb-3">
        {shareOwnerId ? (
          <div className="bg-gradient-to-r from-[#FF4D00]/20 to-[#FF7A00]/10 border border-[#FF4D00]/30 rounded-3xl p-4 mb-2">
            <span className="text-[11px] uppercase tracking-wider text-[#FF4D00] font-bold">Публичный вишлист</span>
            <h1 className="text-xl font-bold mt-0.5">Подарки: {wishes[0]?.owner_name || 'Вишлист друга'}</h1>
            <p className="text-xs text-zinc-400 mt-1">Нажми «Я подарю», чтобы другие гости знали, что подарок выбран</p>
          </div>
        ) : (
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Мои желания</h1>
              <p className="text-xs text-zinc-400">
                {tab === 'private' ? 'Личный список только для тебя' : tab === 'public' ? 'Общий список для подарков' : 'История купленных желаний'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {tab !== 'fulfilled' && (
                <button onClick={() => { setShowBudget(!showBudget); if (showBudget) setBudget(''); }} className={`p-2.5 rounded-2xl border transition ${showBudget ? 'bg-[#FF4D00] text-white border-[#FF4D00]' : 'bg-[#1C1C22] text-white border-white/5'}`}>
                  <Wallet size={18} className="text-white" />
                </button>
              )}
              <button onClick={copyAppLink} className="p-2.5 rounded-2xl bg-[#1C1C22] text-white border border-white/5">
                <UserPlus size={18} className="text-white" />
              </button>
              <button onClick={() => { setTempName(userName); setTempSyncId(userId); setShowProfile(true); }} className="p-2.5 rounded-2xl bg-[#1C1C22] text-white border border-white/5 flex items-center gap-1.5">
                <User size={18} className="text-white" />
                {userName && <span className="text-xs font-semibold text-[#FF4D00] max-w-[68px] truncate">{userName}</span>}
              </button>
            </div>
          </div>
        )}
        {!shareOwnerId && tab === 'public' && (
          <button onClick={copyShareLink} className="w-full mb-3 py-3 px-4 rounded-2xl bg-gradient-to-r from-[#FF4D00] to-[#FF6E1A] text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#FF4D00]/20">
            <Share2 size={15} className="text-white" /> Скопировать ссылку для друзей
          </button>
        )}

        {!shareOwnerId && showBudget && tab !== 'fulfilled' && (
          <div className="mb-3 bg-[#1C1C22] border border-[#FF4D00]/50 rounded-2xl p-3 flex items-center gap-2">
            <span className="text-xs text-zinc-400 shrink-0">Бюджет до:</span>
            <input type="number" value={budget} onChange={e => setBudget(e.target.value)} placeholder="Например, 150" className="bg-transparent text-sm font-bold text-white focus:outline-none w-full" />
            <span className="text-xs font-bold text-[#FF4D00]">BYN</span>
            {budget && <button onClick={() => setBudget('')} className="text-white"><X size={16} /></button>}
          </div>
        )}
      </div>

      <div className="px-4">
        {visibleWishes.length === 0 ? (
          <div className="bg-[#1C1C22] rounded-3xl p-8 text-center border border-white/5 mt-4">
            <Sparkles className="mx-auto text-white mb-3 opacity-90" size={32} />
            <p className="text-sm font-medium text-zinc-300">
              {shareOwnerId ? 'В этом списке пока нет желаний' : budget ? 'Нет желаний в пределах этого бюджета' : 'Здесь пока пусто'}
            </p>
            {!shareOwnerId && !budget && tab !== 'fulfilled' && (
              <button onClick={openCreate} className="mt-4 px-5 py-2.5 rounded-2xl bg-[#FF4D00] text-white text-xs font-bold shadow-lg shadow-[#FF4D00]/20">
                + Добавить желание
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {visibleWishes.map(w => {
              const bookedForGuest = Boolean(shareOwnerId && w.is_booked);
              return (
                <div key={w.id} onClick={() => { setSelectedWish(w); setPhotoIdx(0); }} className={`bg-[#1C1C22] rounded-3xl overflow-hidden border border-white/5 flex flex-col justify-between cursor-pointer transition relative ${bookedForGuest ? 'opacity-45' : 'hover:border-[#FF4D00]/40'}`}>
                  <div className="relative aspect-[4/5] bg-[#24242C] w-full overflow-hidden">
                    {w.images?.length > 0 ? <img src={w.images[0]} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-white/30"><ImageIcon size={28} /></div>}
                    {w.images?.length > 1 && <span className="absolute top-2.5 left-2.5 bg-black/65 backdrop-blur-md text-white text-[10px] px-2 py-0.5 rounded-full font-medium">1/{w.images.length}</span>}
                    {bookedForGuest && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center p-2">
                        <span className="bg-[#FF4D00] text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg">Забронировано</span>
                      </div>
                    )}
                    {!shareOwnerId && (
                      <div className="absolute top-2 right-2 flex flex-col gap-1.5">
                        <button onClick={(e) => toggleFulfilled(w, e)} className={`p-2 rounded-full backdrop-blur-md text-white transition ${w.is_fulfilled ? 'bg-[#FF4D00]' : 'bg-black/60 hover:bg-[#FF4D00]'}`}><Check size={13} strokeWidth={3} className="text-white" /></button>
                        <button onClick={(e) => openEdit(w, e)} className="p-2 rounded-full bg-black/60 backdrop-blur-md text-white hover:bg-[#FF4D00] transition"><Edit3 size={13} className="text-white" /></button>
                        <button onClick={(e) => deleteWish(w.id, e)} className="p-2 rounded-full bg-black/60 backdrop-blur-md text-white hover:bg-[#FF4D00] transition"><Trash2 size={13} className="text-white" /></button>
                      </div>
                    )}
                  </div>
                  <div className="p-3 flex flex-col gap-1.5">
                    <p className="text-xs font-semibold text-white line-clamp-2 leading-snug">{w.title || 'Без названия'}</p>
                    <div className="flex items-center justify-between pt-0.5">
                      {w.price ? <span className="text-xs font-bold text-[#FF4D00]">{w.price} BYN</span> : <span className="text-[11px] text-zinc-500">Цена не указана</span>}
                      {w.is_fulfilled && !shareOwnerId && <span className="text-[10px] bg-[#FF4D00]/20 text-[#FF4D00] px-2 py-0.5 rounded-full font-semibold">Исполнено</span>}
                    </div>
                    {shareOwnerId && (
                      <button onClick={(e) => toggleBook(w, e)} className={`mt-1 w-full py-2 rounded-xl text-xs font-bold transition ${w.is_booked ? 'bg-white/10 text-zinc-300' : 'bg-[#FF4D00] text-white'}`}>
                        {w.is_booked ? 'Отменить бронь' : 'Я подарю'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!shareOwnerId && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 w-[92%] max-w-[360px]">
          <div className="bg-[#1C1C22]/95 backdrop-blur-xl border border-white/10 rounded-full px-3 py-2 shadow-2xl grid grid-cols-4 items-center relative">
            <button onClick={() => setTab('private')} className={`flex flex-col items-center justify-center py-1.5 rounded-full transition ${tab === 'private' ? 'text-[#FF4D00]' : 'text-zinc-400 hover:text-white'}`}>
              <Heart size={18} className="text-white" />
              <span className="text-[10px] font-semibold mt-1">Для себя</span>
            </button>
            <button onClick={() => setTab('public')} className={`flex flex-col items-center justify-center py-1.5 rounded-full transition ${tab === 'public' ? 'text-[#FF4D00]' : 'text-zinc-400 hover:text-white'}`}>
              <Gift size={18} className="text-white" />
              <span className="text-[10px] font-semibold mt-1">Общий</span>
            </button>
            <div className="flex justify-center">
              <button onClick={openCreate} className="w-12 h-12 -mt-6 rounded-full bg-[#FF4D00] text-white flex items-center justify-center shadow-lg shadow-[#FF4D00]/40 active:scale-95 transition border-4 border-[#111114]">
                <Plus size={22} strokeWidth={2.5} className="text-white" />
              </button>
            </div>
            <button onClick={() => setTab('fulfilled')} className={`flex flex-col items-center justify-center py-1.5 rounded-full transition ${tab === 'fulfilled' ? 'text-[#FF4D00]' : 'text-zinc-400 hover:text-white'}`}>
              <CheckCircle2 size={18} className="text-white" />
              <span className="text-[10px] font-semibold mt-1">История</span>
            </button>
          </div>
        </div>
      )}

      {showProfile && (
        <div onClick={() => setShowProfile(false)} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={saveProfile} onClick={e => e.stopPropagation()} className="bg-[#1C1C22] border border-white/10 rounded-3xl p-5 w-full max-w-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Мой профиль</h3>
              <button type="button" onClick={() => setShowProfile(false)} className="text-white"><X size={18} /></button>
            </div>
            <div>
              <span className="text-xs text-zinc-400 block mb-1.5">Твоё имя (для друзей по ссылке)</span>
              <input value={tempName} onChange={e => setTempName(e.target.value)} placeholder="Введи своё имя" className="w-full bg-[#111114] border border-white/10 rounded-2xl p-3.5 text-sm text-white focus:outline-none focus:border-[#FF4D00]" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs text-zinc-400">Код синхронизации устройств</span>
                <button type="button" onClick={() => { navigator.clipboard?.writeText(userId); showToast('Код скопирован'); }} className="text-[11px] text-[#FF4D00] font-semibold flex items-center gap-1">
                  <Copy size={12} /> Копировать
                </button>
              </div>
              <input value={tempSyncId} onChange={e => setTempSyncId(e.target.value)} className="w-full bg-[#111114] border border-white/10 rounded-2xl p-3 text-xs text-zinc-300 font-mono focus:outline-none focus:border-[#FF4D00]" />
              <p className="text-[11px] text-zinc-500 mt-1.5">В Telegram синхронизация работает автоматически. Если открываешь сайт в браузере — вставь сюда код с телефона.</p>
            </div>
            <button type="submit" className="w-full py-3.5 rounded-2xl bg-[#FF4D00] text-white font-bold text-sm">Сохранить</button>
          </form>
        </div>
      )}

      {selectedWish && (
        <div onClick={() => setSelectedWish(null)} className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <div onClick={e => e.stopPropagation()} className="bg-[#1C1C22] border border-white/10 rounded-3xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
            <div className="relative aspect-square bg-[#24242C] w-full shrink-0">
              {selectedWish.images?.length > 0 ? (
                <>
                  <img src={selectedWish.images[photoIdx]} alt="" className="w-full h-full object-cover" />
                  {selectedWish.images.length > 1 && (
                    <>
                      <button onClick={() => setPhotoIdx((photoIdx - 1 + selectedWish.images.length) % selectedWish.images.length)} className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white"><ChevronLeft size={18} /></button>
                      <button onClick={() => setPhotoIdx((photoIdx + 1) % selectedWish.images.length)} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white"><ChevronRight size={18} /></button>
                    </>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/30"><ImageIcon size={40} /></div>
              )}
              <button onClick={() => setSelectedWish(null)} className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white"><X size={18} /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-lg font-bold leading-snug">{selectedWish.title || 'Без названия'}</h2>
                {selectedWish.price && <span className="text-sm font-bold text-[#FF4D00] bg-[#FF4D00]/15 px-3 py-1 rounded-full shrink-0">{selectedWish.price} BYN</span>}
              </div>
              {selectedWish.description && <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">{selectedWish.description}</p>}
              {selectedWish.where_to_buy && (
                isUrl(selectedWish.where_to_buy) ? (
                  <a href={selectedWish.where_to_buy} target="_blank" rel="noreferrer" className="w-full py-3 rounded-2xl bg-[#FF4D00] text-white font-semibold text-xs flex items-center justify-center gap-2"><ExternalLink size={15} /> Перейти в магазин</a>
                ) : (
                  <div className="bg-[#111114] rounded-2xl p-3 border border-white/5"><span className="text-[11px] text-zinc-500 block">Где купить:</span><span className="text-xs text-zinc-200 font-medium">{selectedWish.where_to_buy}</span></div>
                )
              )}
              {shareOwnerId ? (
                <button onClick={(e) => toggleBook(selectedWish, e)} className={`w-full py-3.5 rounded-2xl text-sm font-bold ${selectedWish.is_booked ? 'bg-white/10 text-zinc-300' : 'bg-[#FF4D00] text-white'}`}>
                  {selectedWish.is_booked ? 'Забронировано (отменить)' : 'Я подарю этот подарок'}
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <button onClick={(e) => toggleFulfilled(selectedWish, e)} className="py-2.5 rounded-xl bg-[#FF4D00]/20 text-[#FF4D00] text-xs font-semibold flex items-center justify-center gap-1"><Check size={14} /> {selectedWish.is_fulfilled ? 'Вернуть' : 'Куплено'}</button>
                  <button onClick={(e) => openEdit(selectedWish, e)} className="py-2.5 rounded-xl bg-white/10 text-white text-xs font-semibold flex items-center justify-center gap-1"><Edit3 size={14} /> Изменить</button>
                  <button onClick={(e) => deleteWish(selectedWish.id, e)} className="py-2.5 rounded-xl bg-white/10 text-white text-xs font-semibold flex items-center justify-center gap-1"><Trash2 size={14} /> Удалить</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-[#111114] overflow-y-auto p-4 pb-10">
          <div className="max-w-md mx-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-bold">{editingWish ? 'Редактировать' : 'Новое желание'}</h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-full bg-[#1C1C22] text-white"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <span className="text-xs text-zinc-400 block mb-2">В какие списки добавить (можно выбрать оба):</span>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setInPrivate(!inPrivate)} className={`py-3 px-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${inPrivate ? 'bg-[#FF4D00] text-white border-[#FF4D00]' : 'bg-[#1C1C22] text-zinc-400 border-white/5'}`}>
                    {inPrivate && <Check size={14} strokeWidth={3} className="text-white" />} Для себя
                  </button>
                  <button type="button" onClick={() => setInPublic(!inPublic)} className={`py-3 px-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${inPublic ? 'bg-[#FF4D00] text-white border-[#FF4D00]' : 'bg-[#1C1C22] text-zinc-400 border-white/5'}`}>
                    {inPublic && <Check size={14} strokeWidth={3} className="text-white" />} Общий
                  </button>
                </div>
              </div>
              <div>
                <span className="text-xs text-zinc-400 block mb-2">Фотографии (до 3 штук, необязательно)</span>
                <div className="grid grid-cols-3 gap-2">
                  {existingImgs.map((url, i) => (
                    <div key={i} className="relative aspect-square rounded-2xl overflow-hidden bg-[#1C1C22]">
                      <img src={url} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => setExistingImgs(existingImgs.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white"><X size={12} /></button>
                    </div>
                  ))}
                  {newFiles.map((f, i) => (
                    <div key={i} className="relative aspect-square rounded-2xl overflow-hidden bg-[#1C1C22]">
                      <img src={URL.createObjectURL(f)} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => setNewFiles(newFiles.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white"><X size={12} /></button>
                    </div>
                  ))}
                  {existingImgs.length + newFiles.length < 3 && (
                    <label className="aspect-square rounded-2xl border-2 border-dashed border-white/15 flex flex-col items-center justify-center text-zinc-400 cursor-pointer hover:border-[#FF4D00]">
                      <Plus size={22} className="text-white" />
                      <span className="text-[10px] mt-1">Фото</span>
                      <input type="file" accept="image/*" multiple onChange={handleFileSelect} className="hidden" />
                    </label>
                  )}
                </div>
              </div>
              <input value={fTitle} onChange={e => setFTitle(e.target.value)} placeholder="Название товара (необязательно)" className="w-full bg-[#1C1C22] border border-white/5 rounded-2xl p-3.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF4D00]" />
              <div className="relative">
                <input type="number" value={fPrice} onChange={e => setFPrice(e.target.value)} placeholder="Стоимость в BYN (необязательно)" className="w-full bg-[#1C1C22] border border-white/5 rounded-2xl p-3.5 pr-14 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF4D00]" />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#FF4D00]">BYN</span>
              </div>
              <input value={fWhere} onChange={e => setFWhere(e.target.value)} placeholder="Где купить: ссылка или название магазина" className="w-full bg-[#1C1C22] border border-white/5 rounded-2xl p-3.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF4D00]" />
              <textarea value={fDesc} onChange={e => setFDesc(e.target.value)} placeholder="Заметки, размер, цвет, артикул..." rows={3} className="w-full bg-[#1C1C22] border border-white/5 rounded-2xl p-3.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF4D00]" />
              <button type="submit" disabled={saving} className="w-full py-4 rounded-2xl bg-[#FF4D00] text-white font-bold text-sm shadow-lg shadow-[#FF4D00]/25">
                {saving ? 'Сохранение...' : editingWish ? 'Сохранить изменения' : 'Добавить в вишлист'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
