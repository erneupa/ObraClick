import Link from "next/link";
import Marca from "./Marca";
import { contenido } from "@/lib/calculadoras/contenido";
import s from "./landing.module.css";

const web = [["/#funciones", "Qué hace"], ["/#precios", "Precio"], ["/#preguntas", "Preguntas"], ["/login", "Entrar"]];
const legal = [["/aviso-legal", "Aviso legal"], ["/terminos", "Términos"], ["/privacidad", "Privacidad"], ["/cookies", "Cookies"]];

export default function Pie() {
  return (
    <footer className={s.pie}>
      <div className={s.ancho}>
        <div className={s.pieCols}>
          <div><Marca /><p>Control de obras y reformas. En beta abierta.</p></div>
          <nav aria-label="CertiObra">{web.map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}</nav>
          <nav aria-label="Calculadoras">{contenido.map((c) => <Link key={c.id} href={`/calculadoras/${c.id}`}>{c.nombre}</Link>)}</nav>
          <nav aria-label="Legal">{legal.map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}</nav>
        </div>
      </div>
    </footer>
  );
}
