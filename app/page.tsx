import { redirect } from "next/navigation";

// Главная страница сайта сразу открывает афишу.
export default function Home() {
  redirect("/afisha");
}
