# Real-user kit

Owner of: how we get a real person using the live link and how we keep the proof. Owner of the job: see "Not tied to a tier" in `docs/plans/2026-12-03-week-plan.md` (unassigned on 5 Dec). Written 5 Dec 2026.

Rule (AGENTS.md): never invent the user, their words, screenshots or numbers. Everything below the "Proof" heading stays a placeholder until it really happens.

## 1. Who to ask

Someone who is **not on the team** and actually cooks or keeps food in a fridge: a housemate, sibling, course mate. Best fit for the story: a student in a rented room or shared house who buys vegetables and forgets them. Ask before Sat 6 Dec, so there are two days of use before the last commit day (Sun 7 Dec).

## 2. Message to send (copy and edit)

**English**
> Hi! My team built a small app for a hackathon: you snap a photo of your fridge and it plans breakfast, lunch and dinner from what you have, using the food that expires first. Could you try it for 2–3 days on your phone? It takes 5 minutes the first time. Link: https://good-idea-ilmu-hackathon.vercel.app
> We'd like 3–4 screenshots and one honest sentence about it at the end. Nothing is uploaded except the photo, which the AI reads once and doesn't keep. Allergy and diet you set stay on your phone.

**中文**
> 嗨！我们团队给比赛做了一个小 app：拍一张冰箱照片，它就用你现有的食材（先用快过期的）安排早午晚三餐。能不能帮忙在手机上试用 2–3 天？第一次大概 5 分钟。链接：https://good-idea-ilmu-hackathon.vercel.app
> 最后想要 3–4 张截图和一句真实的评价。除了照片（AI 识别一次，不保存）以外什么都不上传，过敏和饮食设置只存在你手机里。

## 3. What they do (day 1, about 5 minutes)

1. Open the link on their phone. Pick a language (EN / BM / 中文).
2. **Profile**: allergies, diet (e.g. halal), goal.
3. **Pantry → 📸**: take a photo of their **own** open fridge → fix anything wrong → add.
4. **Meals → Plan my day** → open a dish's steps and 📊 nutrition.
5. Cook or eat something from it → **✓ I ate this**.
6. Days 2–3: open the app before cooking, plan again, tap "I ate this", "✓ Bought" on the shopping list.

Tip for them: use the same phone and browser every day (the data stays in that browser; cloud sync is not set up on the live link).

## 4. Proof to collect

| # | Screenshot | Shows |
|---|---|---|
| 1 | The scan review list from **their** fridge | Real use of P1 |
| 2 | Their plan for the day | The core loop |
| 3 | 📈 Week tab after 2–3 days | Real habit data (P2) |
| 4 | Optional: a photo of the dish they cooked | The outcome |

Plus, at the end, ask these and write down the answers **in their words**:
1. What did you cook or eat because of the app?
2. Did it use something that would have gone bad?
3. What confused you or was wrong?
4. One sentence you'd tell a friend about it.

Ask whether we may show their first name and quote in the demo and README. If not, use "a Monash student" and no face.

## 5. Where it goes

- Screenshots: `docs/evidence/2026-12-0X-real-user/` (date of the day they were taken). Crop out notifications, names of other people and anything private.
- Their answers: `docs/evidence/2026-12-0X-real-user/README.md`, with the date and who asked.
- Then fill the real-user section in `docs/product/product-plan.md` and the demo's last scene (`docs/plans/submission-and-demo.md`).
- Problems they hit: write them in `docs/progress/`; the tier owner fixes the top ones (P0 owner Isaac for the core loop).

## Proof

Filled 7 Dec 2026 by Isaac. Both users came from a mall user test on 4 Dec 2026.

- Who: Wei Kian, 21, a university student in Subang; Encik Shah, 48, a father of 4
- Quotes: "I didn't know how to cook with leftovers. Now, with the AI's suggestions, it's never a problem." (Wei Kian); "I didn't know fried chicken was so unhealthy." (Encik Shah)
- Written up: `docs/evidence/2026-12-07-real-user/README.md`
- Still missing: photos from the mall test, or a message from either user.
