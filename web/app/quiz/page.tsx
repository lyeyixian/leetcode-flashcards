import { QuizView } from "@/components/QuizView";
import { getClientContent } from "@/lib/content";

export const metadata = { title: "Pattern quiz" };

export default function QuizPage() {
  return <QuizView content={getClientContent()} />;
}
