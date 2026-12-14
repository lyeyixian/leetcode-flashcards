import { PracticeView } from "@/components/PracticeView";
import { getClientContent } from "@/lib/content";

export const metadata = { title: "Practice" };

export default function PracticePage() {
  return <PracticeView content={getClientContent()} />;
}
