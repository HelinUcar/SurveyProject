import { Link } from "react-router-dom";

import Logo from "../components/Logo";
import { button } from "../lib/styles";

export default function NotFound() {
  return (
    <main className="flex min-h-full items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm">
        <Logo />
        <h1 className="mt-10 text-[26px] leading-tight font-semibold tracking-tight">Bu sayfa yok</h1>
        <p className="mt-1.5 mb-6 text-sm text-muted">Adres değişmiş ya da yanlış yazılmış olabilir.</p>
        <Link to="/" className={button.primary}>
          Genel bakışa dön
        </Link>
      </div>
    </main>
  );
}
