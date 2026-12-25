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
    const raw = new URLSearchParams(hash).get('tgWebAppData');
    if (raw) {
      const userJson = new URLSearchParams(raw).get('user');
      if (userJson) return JSON.parse(userJson);
    }
  } catch {}
  return null;
}

function CardImageCarousel({ images }: { images: string[] }) {
  const [idx, setIdx] = useState(0);
  if (!images || images.length === 0) {
    return <div className="w-full h-full flex items-center justify-center text-[#6B6760]"><ImageIcon size={26} /></div>;
  }
  if (images.length === 1) {
    return <img src={images[0]} alt="" className="w-full h-full object-cover" />;
  }
  return (
    <div className="relative w-full h-full">
      <div
        onScroll={(e) => {
          const el = e.currentTarget;
          const next = Math.round(el.scrollLeft / el.clientWidth);
          if (next !== idx && next >= 0 && next < images.length) setIdx(next);
        }}
        className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((src, i) => (
          <img key={i} src={src} alt="" className="w-full h-full object-cover shrink-0 snap-start select-none" draggable={false} />
        ))}
      </div>
      <span className="absolute top-2.5 left-2.5 bg-[#EFECE6]/85 backdrop-blur-md text-[#141414] text-[10px] px-2 py-0.5 rounded-full font-medium pointer-events-none">
        {idx + 1}/{images.length}
      </span>
    </div>
  );
}

function ModalImageCarousel({ images }: { images: string[] }) {
  const [idx, setIdx] = useState(0);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  if (!images || images.length === 0) {
    return <div className="w-full h-full flex items-center justify-center text-[#6B6760]"><ImageIcon size={40} /></div>;
  }
  const goTo = (next: number) => {
    const wrapped = (next + images.length) % images.length;
    setIdx(wrapped);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: wrapped * scrollRef.current.clientWidth, behavior: "smooth" });
    }
  };
  return (
    <div className="relative w-full h-full">
      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          const next = Math.round(el.scrollLeft / el.clientWidth);
          if (next !== idx && next >= 0 && next < images.length) setIdx(next);
        }}
        className="flex w-full h-full overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {images.map((src, i) => (
          <img key={i} src={src} alt="" className="w-full h-full object-cover shrink-0 snap-start select-none" draggable={false} />
        ))}
      </div>
      {images.length > 1 && (
        <>
          <button onClick={() => goTo(idx - 1)} className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[#141414]/85 text-[#EFECE6]"><ChevronLeft size={18} /></button>
          <button onClick={() => goTo(idx + 1)} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-[#141414]/85 text-[#EFECE6]"><ChevronRight size={18} /></button>
          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-[#141414]/80 backdrop-blur-md text-[#EFECE6] text-[11px] px-2.5 py-0.5 rounded-full pointer-events-none">
            {idx + 1} / {images.length}
          </span>
        </>
      )}
    </div>
  );
}

export default function App() {
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [shareOwnerId, setShareOwnerId] = useState<string | null>(null);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'private' | 'public' | 'fulfilled' | 'profile'>('private');
  const [budget, setBudget] = useState('');
  const [showBudget, setShowBudget] = useState(false);
  const [tempName, setTempName] = useState('');
  const [tempSyncId, setTempSyncId] = useState('');
  const [selectedWish, setSelectedWish] = useState<Wish | null>(null);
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
  const [adminUsers, setAdminUsers] = useState<{ user_id: string; name: string | null; username: string | null; last_seen: string }[]>([]);
  const ADMIN_ID = "5808278241";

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
      tg.setHeaderColor?.('#141414');
      tg.setBackgroundColor?.('#141414');
    }
    const resolveUser = () => {
      const savedName = localStorage.getItem('wishlist_user_name');
      const customSync = localStorage.getItem('wishlist_custom_sync');
      if (customSync) {
        setUserId(customSync);
        setUserName(savedName || '');
        setTempName(savedName || '');
        setTempSyncId(customSync);
        return true;
      }
      const tgUser = getTelegramUser();
      if (tgUser?.id) {
        const tgId = String(tgUser.id);
        localStorage.setItem('wishlist_local_uid', tgId);
        setUserId(tgId);
        const name = savedName || tgUser.first_name || '';
        setUserName(name);
        setTempName(name);
        setTempSyncId(tgId);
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
      const name = localStorage.getItem('wishlist_user_name') || '';
      setUserId(localId);
      setUserName(name);
      setTempName(name);
      setTempSyncId(localId);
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

  useEffect(() => {
    if (!userId || shareOwnerId || userId.startsWith("user_")) return;
    const tgUser = getTelegramUser();
    const displayName = userName || tgUser?.first_name || null;
    const tgUsername = tgUser?.username || null;
    supabase.from("app_users").upsert({
      user_id: userId,
      name: displayName,
      username: tgUsername
    }, { onConflict: "user_id", ignoreDuplicates: true }).then(() => {
      if (userId === ADMIN_ID) loadAdminUsers();
    });
  }, [userId, userName, shareOwnerId]);

  async function loadAdminUsers() {
    const { data } = await supabase.from("app_users").select("*").order("last_seen", { ascending: false });
    if (data) setAdminUsers(data);
  }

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
      localStorage.setItem('wishlist_custom_sync', cleanSync);
      setUserId(cleanSync);
      activeId = cleanSync;
    }
    if (activeId) await supabase.from('wishes').update({ owner_name: cleanName || null }).eq('owner_id', activeId);
    showToast('Профиль сохранён');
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
    setFTitle(w.title || ''); setFDesc(w.description || '');
    setFWhere(w.where_to_buy || ''); setFPrice(w.price ? String(w.price) : '');
    setExistingImgs(w.images || []); setNewFiles([]);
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
    const sender = userName.trim() || getTelegramUser()?.first_name || "Друг";
    const link = `${window.location.origin}${window.location.pathname}?share=${userId}`;
    const inviteText = `${sender} делится своим вишлистом в NOIVÉ. 🖤\nИдеи подарков с анонимной бронью в один клик ✨\n${link}`;
    navigator.clipboard?.writeText(inviteText);
    showToast("Приглашение со ссылкой скопировано");
  };

  const copyAppLink = () => {
    navigator.clipboard?.writeText(`${window.location.origin}${window.location.pathname}`);
    showToast('Ссылка для друзей скопирована');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#141414] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#EFECE6] border-t-transparent animate-spin" />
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
    <div className="min-h-screen bg-[#141414] text-[#EFECE6] pb-28 max-w-md mx-auto relative">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-[#EFECE6] text-[#141414] text-xs font-medium px-4 py-2.5 rounded-full shadow-lg">
          {toast}
        </div>
      )}

      <div className="px-5 pt-6 pb-3">
        {shareOwnerId ? (
          <div className="bg-[#1E1E1E] border border-[#2C2C2C] rounded-3xl p-5 mb-2">
            <span className="text-[10px] uppercase tracking-[0.18em] text-[#EFECE6] font-bold">Curated Wishlist</span>
            <h1 className="font-editorial text-[44px] font-normal tracking-[-0.04em] leading-[0.82] text-[#EFECE6]">
    {tab === "profile" ? <span className="italic">профиль</span> : <><span className="block not-italic">мои</span><span className="block italic">желания</span></>}
  </h1>
            <p className="text-xs text-[#8E8A82] mt-1.5">Нажми «Я подарю», чтобы другие гости знали, что подарок выбран</p>
          </div>
        ) : (
          <div className="flex items-start justify-between mb-3">
            <div>
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#8E8A82] font-semibold block mb-0.5">{tab === 'profile' ? 'Account' : 'Wishlist'}</span>
              <h1 className="font-editorial text-[44px] font-normal tracking-[-0.04em] leading-[0.82] text-[#EFECE6]">
    {tab === "profile" ? <span className="italic">профиль</span> : <><span className="block not-italic">мои</span><span className="block italic">желания</span></>}
  </h1>
              <p className="text-xs text-[#8E8A82] mt-1.5">
                {tab === 'private' ? 'Личный список только для тебя' : tab === 'public' ? 'Общий список для подарков' : tab === 'fulfilled' ? 'История купленных желаний' : 'Настройки имени и синхронизации'}
              </p>
            </div>
            {tab !== 'profile' && (
              <div className="flex items-center gap-2 pt-1">
                {tab !== 'fulfilled' && (
                  <button onClick={() => { setShowBudget(!showBudget); if (showBudget) setBudget(''); }} className={`p-2.5 rounded-2xl border transition ${showBudget ? 'bg-[#EFECE6] text-[#141414] border-[#EFECE6]' : 'bg-[#1E1E1E] text-[#EFECE6] border-[#2C2C2C]'}`}>
                    <Wallet size={18} />
                  </button>
                )}
                <button onClick={copyAppLink} className="p-2.5 rounded-2xl bg-[#1E1E1E] text-[#EFECE6] border border-[#2C2C2C]">
                  <UserPlus size={18} />
                </button>
              </div>
            )}
          </div>
        )}

        {!shareOwnerId && tab === 'public' && (
          <button onClick={copyShareLink} className="w-full mb-3 py-3.5 px-4 rounded-2xl bg-[#EFECE6] text-[#141414] font-semibold text-xs tracking-wide flex items-center justify-center gap-2">
            <Share2 size={15} /> Поделиться общим вишлистом
          </button>
        )}

        {!shareOwnerId && showBudget && tab !== 'fulfilled' && tab !== 'profile' && (
          <div className="mb-3 bg-[#1E1E1E] border border-[#EFECE6]/50 rounded-2xl p-3.5 flex items-center gap-2">
            <span className="text-xs text-[#8E8A82] shrink-0">Бюджет до:</span>
            <input type="number" value={budget} onChange={e => setBudget(e.target.value)} placeholder="Например, 150" className="bg-transparent text-sm font-bold text-[#EFECE6] focus:outline-none w-full" />
            <span className="text-xs font-bold text-[#EFECE6]">BYN</span>
            {budget && <button onClick={() => setBudget('')} className="text-[#8E8A82]"><X size={16} /></button>}
          </div>
        )}
      </div>

      <div className="px-5">
        {!shareOwnerId && tab === 'profile' ? (
          <><form onSubmit={saveProfile} className="bg-[#1E1E1E] border border-[#2C2C2C] rounded-3xl p-5 space-y-4 mt-1">
            <div>
              <label className="text-xs font-semibold text-[#EFECE6] block mb-1.5">Твоё имя</label>
              <input value={tempName} onChange={e => setTempName(e.target.value)} placeholder="Введи своё имя" className="w-full bg-[#141414] border border-[#2C2C2C] rounded-2xl p-3.5 text-sm text-[#EFECE6] focus:outline-none focus:border-[#EFECE6]" />
              <p className="text-[11px] text-[#8E8A82] mt-1">Это имя увидят друзья при открытии твоей ссылки.</p>
            </div>
            <div className="pt-2 border-t border-[#2C2C2C]">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-[#EFECE6]">Код синхронизации устройств</label>
                <button type="button" onClick={() => { navigator.clipboard?.writeText(userId); showToast('Код скопирован'); }} className="text-[11px] text-[#EFECE6] font-bold flex items-center gap-1">
                  <Copy size={12} /> Копировать
                </button>
              </div>
              <input value={tempSyncId} onChange={e => setTempSyncId(e.target.value)} className="w-full bg-[#141414] border border-[#2C2C2C] rounded-2xl p-3 text-xs text-[#EFECE6] font-mono focus:outline-none focus:border-[#EFECE6]" />
              <p className="text-[11px] text-[#8E8A82] mt-1.5 leading-relaxed">Чтобы объединить списки с телефона и MacBook, вставь сюда одинаковый код на обоих устройствах и нажми «Сохранить».</p>
            </div>
            <button type="submit" className="w-full py-3.5 rounded-2xl bg-[#EFECE6] text-[#141414] font-bold text-sm">Сохранить изменения</button>
          </form>

          {userId === ADMIN_ID && (
            <div className="bg-[#1E1E1E] border border-[#2C2C2C] rounded-3xl p-5 space-y-3 mt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#EFECE6]">Пользователи NOIVÉ.</span>
                <span className="text-xs font-semibold text-[#EFECE6] bg-[#262626] px-2.5 py-1 rounded-full">{adminUsers.length}</span>
              </div>
              <div className="space-y-2 max-h-60 overflow-y-auto pt-1">
                {adminUsers.map((u) => (
                  <div key={u.user_id} className="flex items-center justify-between text-xs py-2 border-b border-[#2C2C2C] last:border-0">
                    <div>
                      <span className="text-[#EFECE6] block">{u.name || "Без имени"}</span>
                      {u.username && <span className="text-[11px] text-[#8E8A82]">@{u.username}</span>}
                    </div>
                    <span className="text-[10px] text-[#6B6760]">{new Date(u.last_seen).toLocaleDateString("ru-RU")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}</>
        ) : visibleWishes.length === 0 ? (
          <div className="bg-[#1E1E1E] rounded-3xl p-10 text-center border border-[#2C2C2C] mt-3">
            <Sparkles className="mx-auto text-[#EFECE6] mb-3" size={28} />
            <p className="text-sm font-semibold text-[#EFECE6]">{shareOwnerId ? 'В этом списке пока нет желаний' : budget ? 'Нет желаний в пределах этого бюджета' : 'Здесь пока пусто'}</p>
            {!shareOwnerId && !budget && tab !== 'fulfilled' && (
              <button onClick={openCreate} className="mt-4 px-6 py-3 rounded-full bg-[#EFECE6] text-[#141414] text-xs font-bold tracking-wide">+ Добавить желание</button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5">
            {visibleWishes.map(w => {
              const bookedForGuest = Boolean(shareOwnerId && w.is_booked);
              return (
                <div key={w.id} onClick={() => { setSelectedWish(w); }} className={`bg-[#1E1E1E] rounded-3xl overflow-hidden border border-[#2C2C2C] flex flex-col justify-between cursor-pointer transition relative ${bookedForGuest ? 'opacity-50' : 'hover:border-[#EFECE6]/50'}`}>
                  <div className="relative aspect-[4/5] bg-[#262626] w-full overflow-hidden">
                    <CardImageCarousel images={w.images} />
                    {bookedForGuest && (
                      <div className="absolute inset-0 bg-[#EFECE6]/50 flex items-center justify-center p-2">
                        <span className="bg-[#EFECE6] text-[#141414] text-xs font-bold px-3 py-1.5 rounded-full">Забронировано</span>
                      </div>
                    )}
                    {!shareOwnerId && (
                      <div className="absolute top-2 right-2 flex flex-col gap-1.5">
                        <button onClick={(e) => toggleFulfilled(w, e)} className={`p-2 rounded-full transition ${w.is_fulfilled ? 'bg-[#EFECE6] text-[#141414]' : 'bg-[#141414]/85 text-[#EFECE6] hover:bg-[#EFECE6] hover:text-[#141414]'}`}><Check size={13} strokeWidth={2.5} /></button>
                        <button onClick={(e) => openEdit(w, e)} className="p-2 rounded-full bg-[#141414]/85 text-[#EFECE6] hover:bg-[#EFECE6] hover:text-[#141414] transition"><Edit3 size={13} /></button>
                        <button onClick={(e) => deleteWish(w.id, e)} className="p-2 rounded-full bg-[#141414]/85 text-[#EFECE6] hover:bg-[#EFECE6] hover:text-[#141414] transition"><Trash2 size={13} /></button>
                      </div>
                    )}
                  </div>
                  <div className="p-3 flex flex-col gap-1">
                    <p className="text-xs font-normal text-[#EFECE6] line-clamp-2 leading-snug">{w.title || 'Без названия'}</p>
                    <div className="flex items-center justify-between pt-0.5">
                      {w.price ? <span className="text-xs font-normal text-[#EFECE6]">{w.price} BYN</span> : <span className="text-[11px] text-[#8E8A82]">Цена не указана</span>}
                      {w.is_fulfilled && !shareOwnerId && <span className="text-[10px] bg-[#EFECE6]/15 text-[#EFECE6] px-2 py-0.5 rounded-full font-semibold">Исполнено</span>}
                    </div>
                    {shareOwnerId && (
                      <button onClick={(e) => toggleBook(w, e)} className={`mt-1.5 w-full py-2 rounded-xl text-xs font-bold transition ${w.is_booked ? 'bg-[#262626] text-[#8E8A82]' : 'bg-[#EFECE6] text-[#141414]'}`}>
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
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-[390px]">
          <div className="bg-[#1C1C1C]/95 backdrop-blur-xl border border-[#2C2C2C] rounded-full px-2 py-2 shadow-lg grid grid-cols-5 items-center">
            <button onClick={() => setTab('private')} className={`flex flex-col items-center justify-center py-1 transition ${tab === 'private' ? 'text-[#EFECE6]' : 'text-[#8E8A82] hover:text-[#EFECE6]'}`}>
              <Heart size={19} strokeWidth={tab === 'private' ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold mt-1">Для себя</span>
            </button>
            <button onClick={() => setTab('public')} className={`flex flex-col items-center justify-center py-1 transition ${tab === 'public' ? 'text-[#EFECE6]' : 'text-[#8E8A82] hover:text-[#EFECE6]'}`}>
              <Gift size={19} strokeWidth={tab === 'public' ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold mt-1">Общий</span>
            </button>
            <div className="flex justify-center">
              <button onClick={openCreate} className="w-12 h-12 rounded-full bg-[#EFECE6] text-[#141414] flex items-center justify-center shadow-md shadow-[#EFECE6]/30 active:scale-95 transition">
                <Plus size={22} strokeWidth={2.4} />
              </button>
            </div>
            <button onClick={() => setTab('fulfilled')} className={`flex flex-col items-center justify-center py-1 transition ${tab === 'fulfilled' ? 'text-[#EFECE6]' : 'text-[#8E8A82] hover:text-[#EFECE6]'}`}>
              <CheckCircle2 size={19} strokeWidth={tab === 'fulfilled' ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold mt-1">История</span>
            </button>
            <button onClick={() => { setTempName(userName); setTempSyncId(userId); setTab('profile'); }} className={`flex flex-col items-center justify-center py-1 transition ${tab === 'profile' ? 'text-[#EFECE6]' : 'text-[#8E8A82] hover:text-[#EFECE6]'}`}>
              <User size={19} strokeWidth={tab === 'profile' ? 2.4 : 1.9} />
              <span className="text-[10px] font-semibold mt-1">Профиль</span>
            </button>
          </div>
        </div>
      )}

      {selectedWish && (
        <div onClick={() => setSelectedWish(null)} className="fixed inset-0 z-40 bg-[#0B0B0B]/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
          <div onClick={e => e.stopPropagation()} className="bg-[#1E1E1E] border border-[#2C2C2C] rounded-3xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
            <div className="relative aspect-square bg-[#262626] w-full shrink-0">
              <ModalImageCarousel images={selectedWish.images} />
              <button onClick={() => setSelectedWish(null)} className="absolute top-3 right-3 p-2 rounded-full bg-[#141414]/85 text-[#EFECE6]"><X size={18} /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-normal leading-snug text-[#EFECE6]">{selectedWish.title || 'Без названия'}</h2>
                {selectedWish.price && <span className="text-xs font-normal text-[#EFECE6] bg-[#EFECE6]/10 px-3 py-1 rounded-full shrink-0">{selectedWish.price} BYN</span>}
              </div>
              {selectedWish.description && <p className="text-sm text-[#B8B3A8] leading-relaxed whitespace-pre-line">{selectedWish.description}</p>}
              {selectedWish.where_to_buy && (
                isUrl(selectedWish.where_to_buy) ? (
                  <a href={selectedWish.where_to_buy} target="_blank" rel="noreferrer" className="w-full py-3 rounded-2xl bg-[#EFECE6] text-[#141414] font-semibold text-xs flex items-center justify-center gap-2"><ExternalLink size={15} /> Перейти в магазин</a>
                ) : (
                  <div className="bg-[#141414] rounded-2xl p-3 border border-[#2C2C2C]"><span className="text-[11px] text-[#8E8A82] block">Где купить:</span><span className="text-xs text-[#EFECE6] font-medium">{selectedWish.where_to_buy}</span></div>
                )
              )}
              {shareOwnerId ? (
                <button onClick={(e) => toggleBook(selectedWish, e)} className={`w-full py-3.5 rounded-2xl text-sm font-bold ${selectedWish.is_booked ? 'bg-[#262626] text-[#8E8A82]' : 'bg-[#EFECE6] text-[#141414]'}`}>
                  {selectedWish.is_booked ? 'Забронировано (отменить)' : 'Я подарю этот подарок'}
                </button>
              ) : (
                <div className="grid grid-cols-3 gap-2 pt-2">
                  <button onClick={(e) => toggleFulfilled(selectedWish, e)} className="py-2.5 rounded-xl bg-[#EFECE6]/15 text-[#EFECE6] text-xs font-semibold flex items-center justify-center gap-1"><Check size={14} /> {selectedWish.is_fulfilled ? 'Вернуть' : 'Куплено'}</button>
                  <button onClick={(e) => openEdit(selectedWish, e)} className="py-2.5 rounded-xl bg-[#141414] text-[#EFECE6] text-xs font-semibold flex items-center justify-center gap-1"><Edit3 size={14} /> Изменить</button>
                  <button onClick={(e) => deleteWish(selectedWish.id, e)} className="py-2.5 rounded-xl bg-[#141414] text-[#EFECE6] text-xs font-semibold flex items-center justify-center gap-1"><Trash2 size={14} /> Удалить</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-[#141414] overflow-y-auto p-5 pb-10">
          <div className="max-w-md mx-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-medium text-[#EFECE6]">{editingWish ? 'Редактировать' : 'Новое желание'}</h2>
              <button onClick={() => setShowForm(false)} className="p-2 rounded-full bg-[#1E1E1E] border border-[#2C2C2C] text-[#EFECE6]"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <span className="text-xs text-[#8E8A82] block mb-2">В какие списки добавить (можно выбрать оба):</span>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setInPrivate(!inPrivate)} className={`py-3 px-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${inPrivate ? 'bg-[#EFECE6] text-[#141414] border-[#EFECE6]' : 'bg-[#1E1E1E] text-[#8E8A82] border-[#2C2C2C]'}`}>
                    {inPrivate && <Check size={14} strokeWidth={3} />} Для себя
                  </button>
                  <button type="button" onClick={() => setInPublic(!inPublic)} className={`py-3 px-3 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 transition ${inPublic ? 'bg-[#EFECE6] text-[#141414] border-[#EFECE6]' : 'bg-[#1E1E1E] text-[#8E8A82] border-[#2C2C2C]'}`}>
                    {inPublic && <Check size={14} strokeWidth={3} />} Общий
                  </button>
                </div>
              </div>
              <div>
                <span className="text-xs text-[#8E8A82] block mb-2">Фотографии (до 3 штук, необязательно)</span>
                <div className="grid grid-cols-3 gap-2">
                  {existingImgs.map((url, i) => (
                    <div key={i} className="relative aspect-square rounded-2xl overflow-hidden bg-[#1E1E1E] border border-[#2C2C2C]">
                      <img src={url} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => setExistingImgs(existingImgs.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 p-1 rounded-full bg-[#EFECE6]/80 text-white"><X size={12} /></button>
                    </div>
                  ))}
                  {newFiles.map((f, i) => (
                    <div key={i} className="relative aspect-square rounded-2xl overflow-hidden bg-[#1E1E1E] border border-[#2C2C2C]">
                      <img src={URL.createObjectURL(f)} className="w-full h-full object-cover" />
                      <button type="button" onClick={() => setNewFiles(newFiles.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 p-1 rounded-full bg-[#EFECE6]/80 text-white"><X size={12} /></button>
                    </div>
                  ))}
                  {existingImgs.length + newFiles.length < 3 && (
                    <label className="aspect-square rounded-2xl border-2 border-dashed border-[#3A3A3A] bg-[#1E1E1E]/50 flex flex-col items-center justify-center text-[#8E8A82] cursor-pointer hover:border-[#EFECE6]">
                      <Plus size={22} />
                      <span className="text-[10px] mt-1">Фото</span>
                      <input type="file" accept="image/*" multiple onChange={handleFileSelect} className="hidden" />
                    </label>
                  )}
                </div>
              </div>
              <input value={fTitle} onChange={e => setFTitle(e.target.value)} placeholder="Название товара (необязательно)" className="w-full bg-[#1E1E1E] border border-[#2C2C2C] rounded-2xl p-3.5 text-sm text-[#EFECE6] placeholder:text-[#6B6760] focus:outline-none focus:border-[#EFECE6]" />
              <div className="relative">
                <input type="number" value={fPrice} onChange={e => setFPrice(e.target.value)} placeholder="Стоимость в BYN (необязательно)" className="w-full bg-[#1E1E1E] border border-[#2C2C2C] rounded-2xl p-3.5 pr-14 text-sm text-[#EFECE6] placeholder:text-[#6B6760] focus:outline-none focus:border-[#EFECE6]" />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#EFECE6]">BYN</span>
              </div>
              <input value={fWhere} onChange={e => setFWhere(e.target.value)} placeholder="Где купить: ссылка или название магазина" className="w-full bg-[#1E1E1E] border border-[#2C2C2C] rounded-2xl p-3.5 text-sm text-[#EFECE6] placeholder:text-[#6B6760] focus:outline-none focus:border-[#EFECE6]" />
              <textarea value={fDesc} onChange={e => setFDesc(e.target.value)} placeholder="Заметки, размер, цвет, артикул..." rows={3} className="w-full bg-[#1E1E1E] border border-[#2C2C2C] rounded-2xl p-3.5 text-sm text-[#EFECE6] placeholder:text-[#6B6760] focus:outline-none focus:border-[#EFECE6]" />
              <button type="submit" disabled={saving} className="w-full py-4 rounded-2xl bg-[#EFECE6] text-[#141414] font-bold text-sm shadow-xs">
                {saving ? 'Сохранение...' : editingWish ? 'Сохранить изменения' : 'Добавить в вишлист'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
