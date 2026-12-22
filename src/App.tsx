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
