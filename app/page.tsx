import { redirect } from "next/navigation";

// A raiz do site não expõe nada por padrão — encaminha para a tela de
// lançamento, que é o link que a equipe de tráfego deve usar.
export default function RootPage() {
  redirect("/lancamento");
}
