// Route: /  (Member 4) — Plan my day
// P3: `videoKey` tells the dish cards whether the server has a YouTube key (the key itself never leaves the server).
// Read at build time: after adding YOUTUBE_API_KEY on Vercel, redeploy.
import PlanScreen from "@/components/meals/PlanScreen";

export default function Home() {
  return <PlanScreen videoKey={Boolean(process.env.YOUTUBE_API_KEY)} />;
}
