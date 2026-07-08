import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styled from "styled-components";

const Wrap = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 16px;

  svg {
    width: min(92vw, 840px);
    height: auto;
    border-radius: 16px;
    box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4);
  }
`;

// Tela de título animada (SVG). Toca uma musiquinha e, depois de alguns segundos
// (ou ao clicar/apertar espaço), entra na cena do jogo.
export function IntroPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const audio = new Audio("/audio/intro.wav");
    audio.loop = true;
    audio.volume = 0.5;
    audio.play().catch(() => {}); // navegador pode bloquear autoplay; tudo bem

    const go = () => navigate("/game");
    const timer = window.setTimeout(go, 7000);
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "Enter" || e.code === "Escape") go();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
      audio.pause();
    };
  }, [navigate]);

  return (
    <Wrap onClick={() => navigate("/game")}>
      <svg viewBox="0 0 800 460" xmlns="http://www.w3.org/2000/svg">
        <style>{`
          .cat { animation: bob 1.2s ease-in-out infinite; }
          .brother { animation: bob 1.5s ease-in-out infinite; }
          @keyframes bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-9px); } }
          .cloud { animation: drift 18s ease-in-out infinite alternate; }
          @keyframes drift { from { transform: translateX(0); } to { transform: translateX(34px); } }
          .sword { transform-box: fill-box; transform-origin: center; animation: sway 1.6s ease-in-out infinite; }
          @keyframes sway { 0%,100% { transform: rotate(-16deg); } 50% { transform: rotate(-6deg) translateY(-3px); } }
          .title { transform-box: fill-box; transform-origin: center; animation: pop .7s ease-out both; }
          @keyframes pop { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: scale(1); } }
          .sub { animation: fade 1s ease-out .3s both; }
          @keyframes fade { from { opacity: 0; } to { opacity: 1; } }
          .hint { animation: blink 1.2s step-start infinite; }
          @keyframes blink { 50% { opacity: .25; } }
        `}</style>

        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5bb8ef" />
            <stop offset="1" stopColor="#bfe8ff" />
          </linearGradient>
        </defs>

        {/* céu */}
        <rect width="800" height="460" fill="url(#sky)" />
        {/* sol */}
        <circle cx="690" cy="90" r="46" fill="#ffe08a" />
        <circle cx="690" cy="90" r="60" fill="#ffe08a" opacity="0.35" />
        {/* nuvens */}
        <g className="cloud" fill="#ffffff">
          <ellipse cx="170" cy="90" rx="46" ry="24" />
          <ellipse cx="210" cy="80" rx="34" ry="22" />
        </g>
        <g className="cloud" fill="#ffffff" opacity="0.9" style={{ animationDelay: "-6s" }}>
          <ellipse cx="520" cy="150" rx="38" ry="20" />
          <ellipse cx="556" cy="142" rx="28" ry="18" />
        </g>

        {/* chão / mato */}
        <rect y="300" width="800" height="160" fill="#4f9e43" />
        <rect y="300" width="800" height="16" fill="#6bbf59" />
        {/* moitas */}
        <g fill="#3f8a36">
          <ellipse cx="90" cy="305" rx="70" ry="26" />
          <ellipse cx="330" cy="308" rx="60" ry="22" />
          <ellipse cx="600" cy="306" rx="80" ry="26" />
          <ellipse cx="760" cy="309" rx="55" ry="22" />
        </g>
        {/* tufos de grama */}
        <g stroke="#6bbf59" strokeWidth="3" strokeLinecap="round">
          <path d="M150 360 v-14 M156 360 v-20 M162 360 v-12" />
          <path d="M470 372 v-14 M476 372 v-20 M482 372 v-12" />
          <path d="M660 366 v-14 M666 366 v-20 M672 366 v-12" />
        </g>

        {/* irmão (atrás, do lado) */}
        <image className="brother" href="/sprites/cat-brother.svg" x="262" y="244" width="108" height="108" />
        {/* Totoca (frente, maior) */}
        <image className="cat" href="/sprites/cat.svg" x="372" y="212" width="158" height="158" />
        {/* espadinha na boca da Totoca (desenhada) */}
        <g transform="translate(458, 292) scale(1.3)">
          <g className="sword">
            <rect x="-18" y="-2.5" width="10" height="5" rx="2" fill="#7a4a22" />
            <rect x="-9" y="-6" width="3" height="12" rx="1" fill="#9aa3ad" />
            <polygon points="-6,-3 32,0 -6,3" fill="#d8d8e0" stroke="#9a9aa8" strokeWidth="1" />
            <line x1="-4" y1="0" x2="26" y2="0" stroke="#ffffff" strokeWidth="1" />
          </g>
        </g>

        {/* título */}
        <text className="sub" x="400" y="66" textAnchor="middle" fontFamily="monospace" fontSize="24" fill="#20304a">
          As aventuras de
        </text>
        <text
          className="title"
          x="400"
          y="130"
          textAnchor="middle"
          fontFamily="monospace"
          fontSize="46"
          fontWeight="bold"
          fill="#ffffff"
          stroke="#1a1a2e"
          strokeWidth="4"
          paintOrder="stroke"
        >
          TOTOCA &amp; TOTOCO
        </text>
        <text
          className="sub"
          x="400"
          y="176"
          textAnchor="middle"
          fontFamily="monospace"
          fontSize="28"
          fill="#ffd479"
          stroke="#1a1a2e"
          strokeWidth="3"
          paintOrder="stroke"
        >
          · CATCROSS ·
        </text>

        {/* dica */}
        <text className="hint" x="400" y="440" textAnchor="middle" fontFamily="monospace" fontSize="16" fill="#20304a">
          clique ou tecle ESPAÇO para começar
        </text>
      </svg>
    </Wrap>
  );
}
