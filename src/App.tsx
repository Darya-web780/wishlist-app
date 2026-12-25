ADMIN_ID="5808278241" node -e '
const adminId = process.env.ADMIN_ID;
let s = require("fs").readFileSync("src/App.tsx", "utf8");

s = s.replace(
  "const [toast, setToast] = useState<string | null>(null);",
  `const [toast, setToast] = useState<string | null>(null);
  const [adminUsers, setAdminUsers] = useState<{ user_id: string; name: string | null; username: string | null; last_seen: string }[]>([]);
  const ADMIN_ID = "${adminId}";`
);

s = s.replace(
  "async function loadWishes() {",
  `useEffect(() => {
    if (!userId || shareOwnerId) return;
    const tgUser = getTelegramUser();
    const displayName = userName || tgUser?.first_name || null;
    const tgUsername = tgUser?.username || null;
    supabase.from("app_users").upsert({
      user_id: userId,
      name: displayName,
      username: tgUsername,
      last_seen: new Date().toISOString()
    }).then(() => {
      if (userId === ADMIN_ID) loadAdminUsers();
    });
  }, [userId, userName, shareOwnerId]);

  async function loadAdminUsers() {
    const { data } = await supabase.from("app_users").select("*").order("last_seen", { ascending: false });
    if (data) setAdminUsers(data);
  }

  async function loadWishes() {`
);

const adminBlock = `</form>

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
          )}
        ) : visibleWishes.length === 0 ? (`;

s = s.replace("</form>\n        ) : visibleWishes.length === 0 ? (", adminBlock);
require("fs").writeFileSync("src/App.tsx", s);
' && npm run build && pbcopy < src/App.tsx
