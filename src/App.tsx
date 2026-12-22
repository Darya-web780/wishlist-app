node -e '
let s = require("fs").readFileSync("src/App.tsx", "utf8");
s = s.replaceAll("font-editorial text-[16px] font-semibold text-[#EFECE6] line-clamp-2", "text-xs font-normal text-[#EFECE6] line-clamp-2")
     .replaceAll("font-editorial italic text-[15px] font-bold text-[#EFECE6]", "text-xs font-normal text-[#8E8A82]")
     .replaceAll("font-editorial italic text-2xl font-bold leading-snug", "text-base font-normal leading-snug")
     .replaceAll("font-editorial italic text-lg font-bold text-[#EFECE6] bg-[#EFECE6]/10", "text-xs font-normal text-[#EFECE6] bg-[#EFECE6]/10")
     .replaceAll("text-xs text-[#EFECE6] font-semibold">{selectedWish.where_to_buy}", "text-xs text-[#EFECE6] font-normal">{selectedWish.where_to_buy}");
require("fs").writeFileSync("src/App.tsx", s);
' && npm run build && pbcopy < src/App.tsx
