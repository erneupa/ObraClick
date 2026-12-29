import Link from "next/link";
import s from "./landing.module.css";

export default function Marca() {
  return (
    <Link href="/" className={s.marca} aria-label="CertiObra, inicio">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <rect width="34" height="34" rx="7" fill="#1747e0" />
        <path d="M7 27V17h7v10M14 27V11h7v16M21 27V6h6v21" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M5 27.5h24" stroke="#ffc91f" strokeWidth="3" />
      </svg>
      CertiObra
    </Link>
  );
}
